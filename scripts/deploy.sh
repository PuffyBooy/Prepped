#!/usr/bin/env bash
# =====================================================================
# deploy.sh – holt den neuesten Stand aus Git und tauscht die Seite aus, ohne dass sie weg ist.
#
#   bash scripts/deploy.sh            neuesten Stand holen, bauen, einspielen
#   bash scripts/deploy.sh --vorher   zurück zur vorigen Version (die läuft dann wieder; Datenbank bleibt, wie sie ist)
#
# Schritte:
#   1. git pull                      → neuesten Code und neue Inhalte holen
#   2. Sicherung der Datenbank       → backups/ (wie das nächtliche Backup)
#   3. App bauen                     → die bisherige Version bleibt als „vorher“ für den Rückweg
#      (mit APP_BILD_QUELLE in der .env stattdessen das fertige Image von GitHub holen – siehe unten)
#   4. Datenbank starten, Migrationen (nur Ergänzungen – die alte Version kommt damit noch zurecht)
#   5. Austausch ohne Lücke: die neue Version startet zuerst nebenher, die Weiche zeigt auf sie,
#      dann wird „app“ erneuert und die Weiche zeigt wieder auf „app“. Danach wird der Worker erneuert.
#
# Was passiert ist, steht in backups/.update-status (Admin → Einstellungen → Updates).
# Mit SKIP_PULL=1 wird nichts aus Git geholt (praktisch zum lokalen Testen).
# Mit DEPLOY_COMMIT=<commit> genau dieser (schon geholte) Stand statt des neuesten – so spielt auto-update.sh nur ein,
# wofür die Tests auf GitHub grün waren, auch wenn inzwischen schon ein neuerer Push da ist.
#
# Fertiges Image von GitHub (docs/server-image-von-github.md): Steht APP_BILD_QUELLE=ghcr.io/<besitzer>/prepped in der
# .env, wird am Server nicht gebaut. Zuerst wird <quelle>:<commit> geholt – fertig gebaut von .github/workflows/image.yml;
# ist es noch nicht da, wird gewartet (APP_BILD_WARTEN Sekunden, Standard 1200). Kommt es nicht, bleibt alles, wie es
# ist (auch der Code), und die bisherige Version läuft weiter. Ohne APP_BILD_QUELLE: am Server bauen wie bisher.
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

if [[ ! -f .env ]]; then
  echo "Es gibt noch keine .env. Zuerst: sudo bash scripts/install.sh"
  exit 1
fi

# Namen dieser Installation: BILD, NEU_NAME, DIENST, BAU_SPERRE (scripts/installation.sh)
. scripts/installation.sh
mkdir -p backups
# gemeinsames Netz „prepped-intern“, falls diese Installation es nutzt (COMPOSE_FILE in der .env, Etappe 0c)
intern_netz || echo "(Netz $INTERN_NETZ ließ sich nicht anlegen – docker network create $INTERN_NETZ)"
STATUS=backups/.update-status
START=$(date +%s)
VORHER_MODUS=0
[[ ${1:-} == --vorher ]] && VORHER_MODUS=1

schritt() { echo; echo "==> $*"; }
# die Version, die gerade wirklich läuft (nach „Zurück“ ist das nicht der Git-Stand)
laufende_version() { local v; v="$(cut -d' ' -f1 backups/.update-version 2>/dev/null)"; [[ -n $v ]] && echo "$v" || git rev-parse --short HEAD 2>/dev/null; }
# vor dem Holen: was läuft jetzt (für „Zurück“, auch beim ersten Update von einer älteren Fassung ohne Versionsdatei)
ALT_VERSION="$(printf '%s %s' "$(git rev-parse --short HEAD 2>/dev/null)" "$(git log -1 --format=%s 2>/dev/null | tr -d '\n' | cut -c1-120)")"
merken() { # ok text
  docker compose exec -T app rm -f /app/uploads/.update-laeuft >/dev/null 2>&1 || true
  printf 'ZEIT=%s\nOK=%s\nCOMMIT=%s\nDAUER=%s\nTEXT=%s\n' "$(date -Is)" "$1" "$(laufende_version)" "$(( $(date +%s) - START ))" "$(printf '%s' "$2" | tr -d '\n\r' | cut -c1-300)" >"$STATUS"
}
fehler() { merken 0 "$1"; echo "FEHLER: $1"; exit 1; }
trap 'merken 0 "Abgebrochen in Zeile $LINENO (Details: journalctl -u $DIENST)"' ERR

gesund() { # container → wartet, bis /api/gesund antwortet
  local i
  for i in $(seq 1 90); do
    if docker exec "$1" node -e "fetch('http://127.0.0.1:3000/api/gesund').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))" 2>/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}
weiche_auf() { # ziel-name → Weiche umstellen (ohne Unterbrechung)
  docker compose exec -T weiche sh -c "sed 's/ZIEL/$1/' /etc/caddy/ziel-vorlage > /weiche-ziel/ziel && caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile" >/dev/null
}
laeuft() { docker compose ps --status running -q "$1" 2>/dev/null | grep -q .; }
# Admin → Updates zeigt „läuft gerade“
docker compose exec -T app sh -c 'date -Is > /app/uploads/.update-laeuft' >/dev/null 2>&1 || true

if [[ $VORHER_MODUS == 1 ]]; then
  schritt "Zurück zur vorigen Version"
  docker image inspect "$BILD:vorher" >/dev/null 2>&1 || fehler "Es gibt keine vorige Version (erst nach dem nächsten Update)."
  # jetzige als „danach“ aufheben, vorige wird die aktuelle
  docker tag "$BILD:latest" "$BILD:danach" 2>/dev/null || true
  docker tag "$BILD:vorher" "$BILD:latest"
  docker tag "$BILD:danach" "$BILD:vorher" 2>/dev/null || true
else
  ZIEL=""
  if [[ -n $BILD_QUELLE ]]; then
    # Erst das Image, dann der Code dazu: schlägt das Holen fehl, ändert sich nichts. Gewartet wird ohne die Bau-Sperre –
    # Herunterladen braucht kaum CPU, die andere Installation muss darauf nicht warten.
    if [[ -n "${DEPLOY_COMMIT:-}" ]]; then
      ZIEL="$(git rev-parse --verify --quiet "$DEPLOY_COMMIT^{commit}")" || fehler "Commit $DEPLOY_COMMIT gibt es hier nicht."
    elif [[ -z "${SKIP_PULL:-}" ]]; then
      git fetch --quiet
      ZIEL="$(git rev-parse --verify --quiet '@{u}')" || fehler "Der Ordner folgt keinem Zweig auf GitHub (git branch -u origin/<zweig>)."
    else
      ZIEL="$(git rev-parse HEAD)"
    fi
    schritt "Fertiges Image für ${ZIEL:0:7} von GitHub holen ($BILD_QUELLE)"
    WARTEN="${APP_BILD_WARTEN:-$(_inst_wert APP_BILD_WARTEN)}"
    [[ $WARTEN =~ ^[0-9]+$ ]] || WARTEN=1200
    bild_da "$ZIEL" || echo "Noch nicht fertig – warte, bis GitHub es gebaut hat (höchstens $((WARTEN / 60)) Minuten) …"
    bild_holen "$ZIEL" geholt "$WARTEN" || fehler "$BILD_FEHLER Die bisherige Version läuft weiter."
  fi
  # Nie zwei Builds gleichzeitig (1 CPU, wenig Speicher): alle Installationen im selben Ordner teilen sich eine Sperre.
  # Sie gilt, bis dieses Skript fertig ist.
  exec 7>"$BAU_SPERRE"
  if ! flock -n 7; then
    echo "Eine andere Installation baut gerade – warte, bis sie fertig ist (höchstens 40 Minuten) …"
    flock -w 2400 7 || fehler "Die andere Installation baut seit über 40 Minuten – Update abgebrochen, die bisherige Version läuft weiter."
  fi
  # Mit SKIP_PULL=1 wird nichts aus Git geholt (praktisch zum lokalen Testen).
  if [[ -n $ZIEL ]]; then
    # (schon geholt; bei SKIP_PULL ist es der jetzige Stand)
    schritt "1/5 Stand ${ZIEL:0:7} einspielen"
    git merge --ff-only --quiet "$ZIEL"
  elif [[ -n "${DEPLOY_COMMIT:-}" ]]; then
    schritt "1/5 Stand ${DEPLOY_COMMIT:0:7} einspielen"
    git merge --ff-only --quiet "$DEPLOY_COMMIT"
  elif [[ -z "${SKIP_PULL:-}" ]]; then
    schritt "1/5 Neuesten Stand aus Git holen"
    git pull --ff-only
  else
    schritt "1/5 git pull übersprungen (SKIP_PULL=1)"
  fi

  schritt "2/5 Datenbank sichern"
  if laeuft db; then bash scripts/backup.sh >>backups/backup.log 2>&1 || echo "(Sicherung fehlgeschlagen – siehe backups/backup.log; Update läuft trotzdem)"; fi

  if [[ -n $BILD_QUELLE ]]; then
    schritt "3/5 Fertiges Image übernehmen (gebaut auf GitHub, am Server wird nicht gebaut)"
  else
    schritt "3/5 App bauen (kann ein paar Minuten dauern)"
  fi
  # die bisherige Version für den Rückweg aufheben
  if docker image inspect "$BILD:latest" >/dev/null 2>&1; then
    docker tag "$BILD:latest" "$BILD:vorher"
    if [[ -s backups/.update-version ]]; then cp backups/.update-version backups/.update-vorher; else printf '%s\n' "$ALT_VERSION" >backups/.update-vorher; fi
  fi
  if [[ -n $BILD_QUELLE ]]; then
    docker tag "$BILD:geholt" "$BILD:latest"
    docker rmi "$BILD:geholt" >/dev/null 2>&1 || true
  else
    # GIT_COMMIT wie auf GitHub (Sentry-Release); ohne SENTRY_AUTH_TOKEN (.env) baut es ohne Source-Map-Upload.
    # Das Token geht als Build-Secret hinein (docker-compose.yml), nicht ins Image.
    SENTRY_AUTH_TOKEN="${SENTRY_AUTH_TOKEN:-$(sed -n 's/^SENTRY_AUTH_TOKEN=//p' .env 2>/dev/null | tail -n 1 | tr -d "\"'")}" \
      docker compose build --build-arg GIT_COMMIT="$(git rev-parse HEAD)" app
  fi
  printf '%s %s\n' "$(git rev-parse --short HEAD)" "$(git log -1 --format=%s | tr -d '\n' | cut -c1-120)" >backups/.update-version

  schritt "4/5 Datenbank starten und Migrationen ausführen"
  docker compose up -d --wait db
  docker compose run --rm --no-deps app npm run -s db:migrate
fi

schritt "5/5 Austauschen"
if laeuft app && laeuft weiche; then
  # die neue Version startet nebenher (gleiches Netz, gleiche Volumes, kein eigener Port)
  docker rm -f "$NEU_NAME" >/dev/null 2>&1 || true
  docker compose run -d --no-deps --name "$NEU_NAME" app >/dev/null
  if ! gesund "$NEU_NAME"; then
    docker logs --tail 30 "$NEU_NAME" 2>&1 | tail -30
    docker rm -f "$NEU_NAME" >/dev/null 2>&1 || true
    [[ $VORHER_MODUS == 0 ]] && docker tag "$BILD:vorher" "$BILD:latest" 2>/dev/null || true
    fehler "Die neue Version startet nicht – die bisherige läuft weiter."
  fi
  weiche_auf "$NEU_NAME"
  echo "Weiche zeigt auf die neue Version, „app“ wird erneuert …"
  docker compose up -d --no-deps --wait app
  weiche_auf app
  # Worker (Hintergrund-Jobs, Zeitplan) auf die neue Version: ein laufender Job bricht dabei ab; seine Sperre läuft
  # nach höchstens 3 Minuten aus, dann startet ihn der neue Worker nochmal (lib/jobs.ts)
  echo "Worker wird erneuert …"
  docker compose up -d --no-deps worker
  # laufende Anfragen an die Zwischen-Version noch fertig werden lassen
  sleep 15
  docker rm -f "$NEU_NAME" >/dev/null 2>&1 || true
else
  echo "(erstes Mal mit Weiche – kurzer Neustart)"
fi
docker compose up -d --remove-orphans

# Alte, nicht mehr benutzte Container-Images wegräumen (die vorige Version bleibt als „vorher“)
docker image prune -f >/dev/null
# Build-Cache, der seit 3 Tagen nicht mehr gebraucht wurde, wegräumen (sonst wächst er mit jedem Update um GBs).
# Betrifft nur Zwischenstände vom Bauen – keine Volumes, keine Datenbank, keine Uploads. Ein Fehler hier bricht das Update nicht ab.
docker builder prune -f --filter until=72h >/dev/null 2>&1 || echo "(Build-Cache aufräumen hat nicht geklappt – Update ist trotzdem fertig)"

trap - ERR
if [[ $VORHER_MODUS == 1 ]]; then
  cp backups/.update-vorher backups/.update-version.neu 2>/dev/null && cp backups/.update-version backups/.update-vorher.neu 2>/dev/null && mv backups/.update-version.neu backups/.update-version && mv backups/.update-vorher.neu backups/.update-vorher || true
  if [[ -f backups/.update-zurueckgesprungen ]]; then
    rm -f backups/.update-zurueckgesprungen
    merken 1 "Wieder auf der neueren Version: $(cut -d' ' -f1 backups/.update-version 2>/dev/null)"
  else
    touch backups/.update-zurueckgesprungen
    merken 1 "Zurück zur vorigen Version: $(cut -d' ' -f1 backups/.update-version 2>/dev/null)"
  fi
else
  rm -f backups/.update-zurueckgesprungen
  merken 1 "Eingespielt: $(git log -1 --format='%h %s' | cut -c1-200)"
fi

echo
docker compose ps
echo
DOMAIN="$(grep -E '^DOMAIN=' .env | cut -d= -f2-)"
if grep -qE '^COMPOSE_PROFILES=.*caddy' .env; then
  echo "Fertig! Die Seite läuft unter: https://$DOMAIN"
elif [[ -n "$(docker ps -q --filter label=com.docker.compose.project=eingang 2>/dev/null)" ]]; then
  # zwei Installationen auf einem Server: der gemeinsame Eingang (~/eingang) verteilt auf die APP_PORTs
  echo "Fertig! Die App läuft intern auf 127.0.0.1:$APP_PORT, der gemeinsame Eingang leitet https://$DOMAIN dorthin."
else
  echo "Fertig! Die App läuft intern auf 127.0.0.1:$APP_PORT."
  echo "Erreichbar unter https://$DOMAIN, sobald nginx eingerichtet ist (einmalig: sudo bash scripts/nginx-einrichten.sh)."
  # Ältere nginx-Einrichtung ohne Upload-Grenze? Dann scheitern größere Mitschriften.
  for f in /etc/nginx/sites-available/sacrelernen.conf /etc/nginx/conf.d/sacrelernen.conf; do
    if [[ -r "$f" ]] && ! grep -q 'X-Prepped-Upload-Max' "$f"; then
      echo
      echo "Hinweis: Damit Videos bis 500 MB hochgeladen werden können, einmalig ausführen:"
      echo "  sudo bash scripts/nginx-upload-groesse.sh 510"
      echo "(Andere Grenze? Admin → Einstellungen → Material & Videos zeigt den passenden Befehl.)"
    fi
  done
fi
