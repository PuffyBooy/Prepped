#!/usr/bin/env bash
# =====================================================================
# zweite-installation.sh – das neue Prepped als zweite Installation neben Sacré Coeur, mit gemeinsamem Eingang.
#
#   sudo bash scripts/zweite-installation.sh            einrichten bzw. auf den neuesten Stand bringen
#   sudo bash scripts/zweite-installation.sh --zurueck  Eingang aus, die Caddy von Sacré Coeur wieder an
#   sudo bash scripts/zweite-installation.sh --vorbereiten     Etappe 0c, Schritt a: gemeinsamer Login vorbereiten
#   sudo bash scripts/zweite-installation.sh --umschalten      Etappe 0c, Schritt b: prepped.at → neues Prepped
#   sudo bash scripts/zweite-installation.sh --zurueckschalten Schritt b rückgängig
#   sudo bash scripts/zweite-installation.sh --hilfe    alle Möglichkeiten
#
# Lässt sich gefahrlos mehrmals ausführen: Was schon da ist, bleibt, wie es ist (keine neuen Passwörter,
# keine neue Datenbank). Gefragt wird nur, wenn etwas wirklich zu entscheiden ist.
#
# Was es tut (Anleitung und Hintergrund: docs/server-zwei-installationen.md):
#   1. prüft den Server (Docker, Ports, Speicher) und Sacré Coeur (~/SacreLernen, muss die neuen Namen schon haben)
#   2. holt das neue Prepped nach ~/Prepped (Zweig main) – mit eigener .env: eigene Geheimnisse, eigene Datenbank,
#      COMPOSE_PROJECT_NAME=prepped, APP_PORT=3020, DOMAIN=test.<basis-domain>. Aus Sacré Coeur wird nichts übernommen.
#   3. baut und startet es (scripts/deploy.sh), legt auf Wunsch den Admin an (scripts/create-admin.sh)
#   4. Auto-Update für beide, jede mit ihrem Zweig (prepped-update@sacrelernen, prepped-update@prepped);
#      gebaut wird nie gleichzeitig (gemeinsame Sperre). Backups laufen pro Installation (server-pflege.sh).
#   5. richtet den gemeinsamen Eingang ein (~/eingang: Caddy auf 80/443) – und fragt, bevor die bisherige Caddy von
#      Sacré Coeur gestoppt wird. Deren Zertifikate werden übernommen (kopiert, das Original bleibt für „zurück“).
# =====================================================================
set -euo pipefail

hilfe() {
  cat <<'HILFE'
Benutzung:  sudo bash scripts/zweite-installation.sh [Optionen]

  (ohne)               einrichten bzw. auf den neuesten Stand bringen (mehrfach ausführbar)
  --zurueck            alter Zustand: gemeinsamer Eingang aus, Caddy von Sacré Coeur wieder an
                       (fragt, ob auch das neue Prepped angehalten werden soll – die Daten bleiben)
  --umsteigen          die Caddy von Sacré Coeur ohne Rückfrage durch den Eingang ersetzen

  Umzug von Sacré Coeur nach sacrecoeur.<basis> (Etappe 0c, zwei getrennte Schritte):
  --vorbereiten        a) Netz „prepped-intern“, gemeinsames Geheimnis in beide .env, Login-Cookie von
                          Sacré Coeur für die ganze Basis-Domain (COOKIE_DOMAIN). Danach ein paar Tage laufen
                          lassen, damit sich alle einmal neu anmelden bzw. die Seite öffnen.
  --umschalten         b) Sacré Coeur auf sacrecoeur.<basis>, das neue Prepped auf <basis>, Eingang HAUPT_ZIEL=prepped
                          (vorher Sicherung beider Datenbanken und Kopie aller .env-Dateien)
  --zurueckschalten    b) rückgängig: Adressen und HAUPT_ZIEL wie vor dem Umschalten (a bleibt)
  --ohne-eingang       nur das neue Prepped einrichten, den Eingang (noch) nicht
  --ja                 keine Rückfragen, jeweils die Vorgabe nehmen (der Umstieg selbst nur mit --umsteigen)
  --basis-domain D     Basis-Domain (Standard: DOMAIN von Sacré Coeur, z. B. prepped.at)
  --sc ORDNER          Ordner von Sacré Coeur        (Standard: ~/SacreLernen)
  --prepped ORDNER     Ordner des neuen Prepped      (Standard: ~/Prepped)
  --eingang ORDNER     Ordner des Eingangs           (Standard: ~/eingang)
  --hilfe              diese Hilfe

Ausführliche Anleitung: docs/server-zwei-installationen.md
HILFE
}

# ---------------------------------------------------------------------
ZURUECK=0; UMSTEIGEN=0; OHNE_EINGANG=0; JA=0; UMZUG=""
BASIS=""; SC=""; NEU=""; EINGANG=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --hilfe | -h | --help) hilfe; exit 0 ;;
    --zurueck) ZURUECK=1 ;;
    --umsteigen) UMSTEIGEN=1 ;;
    --vorbereiten) UMZUG=vorbereiten ;;
    --umschalten) UMZUG=umschalten ;;
    --zurueckschalten) UMZUG=zurueckschalten ;;
    --ohne-eingang) OHNE_EINGANG=1 ;;
    --ja) JA=1 ;;
    --basis-domain) BASIS="${2:-}"; shift ;;
    --sc) SC="${2:-}"; shift ;;
    --prepped) NEU="${2:-}"; shift ;;
    --eingang) EINGANG="${2:-}"; shift ;;
    *) echo "Unbekannte Option: $1"; echo; hilfe; exit 1 ;;
  esac
  shift
done

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten:  sudo bash scripts/zweite-installation.sh"
  exit 1
fi

schritt() { echo; echo "==> $*"; }
ok() { echo "  ✓ $*"; }
hinweis() { echo "  ! $*"; }
abbruch() { echo; echo "✗ $*"; exit 1; }
# frage "Text" j|n → ja? (ohne Terminal oder mit --ja: die Vorgabe)
frage() {
  local a vorgabe="$2"
  if [[ $JA == 1 || ! -t 0 ]]; then [[ $vorgabe == j ]]; return; fi
  if [[ $vorgabe == j ]]; then read -r -p "  ? $1 [J/n] " a || a=""; else read -r -p "  ? $1 [j/N] " a || a=""; fi
  a="${a:-$vorgabe}"
  [[ $a =~ ^[jJyY] ]]
}
port_belegt() { ss -tlnH "( sport = :$1 )" 2>/dev/null | grep -q .; }
wert() { grep -E "^$2=" "$1/.env" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r"'"'" || true; }
# Wert in einer .env setzen (ersetzen oder anhängen), Rechte bleiben
setze_wert() { # datei schluessel wert
  local d="$1" k="$2" v="$3"
  if grep -qE "^$k=" "$d"; then
    sed -i "s|^$k=.*|$k=$v|" "$d"
  else
    printf '%s=%s\n' "$k" "$v" >>"$d"
  fi
}

# Wer ist „der Benutzer“? Der, der sudo aufgerufen hat (sonst der Besitzer von ~/SacreLernen)
BENUTZER="${SUDO_USER:-}"
if [[ -z $BENUTZER || $BENUTZER == root ]]; then
  for d in /home/*/SacreLernen; do [[ -d $d ]] && BENUTZER="$(stat -c %U "$d")" && break; done
fi
[[ -n $BENUTZER && $BENUTZER != root ]] || abbruch "Bitte als normaler Benutzer mit sudo starten (z. B. als ubuntu:  sudo bash scripts/zweite-installation.sh)."
HEIM="$(getent passwd "$BENUTZER" | cut -d: -f6)"
SC="${SC:-$HEIM/SacreLernen}"
NEU="${NEU:-$HEIM/Prepped}"
EINGANG="${EINGANG:-$HEIM/eingang}"
SC="${SC%/}"; NEU="${NEU%/}"; EINGANG="${EINGANG%/}"
# Befehle als dieser Benutzer (Deploy-Key für GitHub, Dateien gehören ihm), im aktuellen Ordner
als() { sudo -u "$BENUTZER" -H "$@"; }
# docker compose eines Projekts (als Benutzer, im Ordner des Projekts)
dc() { local o="$1"; shift; (cd "$o" && als docker compose "$@"); }

[[ -f $SC/.env && -f $SC/docker-compose.yml ]] || abbruch "Sacré Coeur nicht gefunden in $SC (mit --sc ORDNER angeben)."
if [[ -z $BASIS ]]; then
  BASIS="$(wert "$EINGANG" BASIS_DOMAIN)"
  [[ -n $BASIS ]] || BASIS="$(wert "$SC" DOMAIN | sed -E 's/^(www|sacrecoeur|test|test-sc)\.//')"
fi
BASIS="$(printf '%s' "$BASIS" | tr '[:upper:]' '[:lower:]')"
[[ $BASIS =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || abbruch "Basis-Domain „$BASIS“ sieht nicht richtig aus (mit --basis-domain prepped.at angeben)."
SC_PORT="$(wert "$SC" APP_PORT)"; SC_PORT="${SC_PORT:-3010}"
NEU_PORT=3020

# Merkzettel im Eingang: was vor dem Umstieg war (für --zurueck)
VORHER="$EINGANG/.vorher"

# =====================================================================
# Zurück zum alten Zustand
# =====================================================================
zurueck() { # [exit-code]
  schritt "Zurück: gemeinsamer Eingang aus, Caddy von Sacré Coeur wieder an"
  if [[ -f $EINGANG/docker-compose.yml ]]; then
    dc "$EINGANG" down >/dev/null 2>&1 || true
    ok "Eingang angehalten (Zertifikate bleiben im Volume eingang_daten)."
  fi
  local profil
  profil="$(grep -E '^SC_PROFILE_VORHER=' "$VORHER" 2>/dev/null | cut -d= -f2- || true)"
  [[ -n $profil ]] || profil=caddy
  setze_wert "$SC/.env" COMPOSE_PROFILES "$profil"
  ok "Sacré Coeur: COMPOSE_PROFILES=$profil"
  if [[ $profil == *caddy* ]]; then
    if dc "$SC" up -d caddy >/dev/null 2>&1; then ok "Caddy von Sacré Coeur läuft wieder auf 80/443."; else hinweis "Caddy von Sacré Coeur startet nicht – nachsehen:  cd $SC && docker compose logs --tail 30 caddy"; fi
  fi
  rm -f "$VORHER"
  if [[ -f $NEU/.env ]] && frage "Auch das neue Prepped ($NEU) anhalten und sein Auto-Update ausschalten? Die Daten bleiben." n; then
    bash "$NEU/scripts/auto-update-einrichten.sh" aus || true
    dc "$NEU" stop >/dev/null 2>&1 || true
    ok "Neues Prepped angehalten. Wieder an:  sudo bash $NEU/scripts/zweite-installation.sh"
  fi
  echo
  echo "Prüfen:  curl -sI https://$(wert "$SC" DOMAIN) | head -1"
  exit "${1:-0}"
}
[[ $ZURUECK == 1 ]] && zurueck

# =====================================================================
# Etappe 0c: Umzug von Sacré Coeur nach sacrecoeur.<basis> (docs/server-zwei-installationen.md → Etappe 0c)
#   a) --vorbereiten     ein paar Tage vor dem Umschalten
#   b) --umschalten      prepped.at → neues Prepped        (--zurueckschalten = b rückgängig)
# =====================================================================
INTERN_NETZ=prepped-intern
INTERN_DATEI="docker-compose.yml:docker-compose.intern.yml"
# Merkzettel: was vor dem Umschalten war (für --zurueckschalten)
VOR_UMSCHALTEN="$EINGANG/.vor-umschalten"

# .env-Dateien sichern, bevor etwas geändert wird: <ordner>/.env.vor-<schritt>-<zeit>
env_sichern() { # schritt ordner…
  local s="$1" o z; z="$(date +%Y%m%d-%H%M%S)"; shift
  for o in "$@"; do
    [[ -f $o/.env ]] || continue
    cp -p "$o/.env" "$o/.env.vor-$s-$z"
    ok "Sicherungskopie: $o/.env.vor-$s-$z"
  done
}
# COMPOSE_FILE so setzen, dass docker-compose.intern.yml dabei ist (eine eigene Angabe bleibt erhalten)
intern_einschalten() { # ordner
  local alt; alt="$(wert "$1" COMPOSE_FILE)"
  if [[ -z $alt ]]; then setze_wert "$1/.env" COMPOSE_FILE "$INTERN_DATEI"
  elif [[ $alt != *docker-compose.intern.yml* ]]; then setze_wert "$1/.env" COMPOSE_FILE "$alt:docker-compose.intern.yml"; fi
}
# App und Worker mit der neuen .env neu starten (kurz, bis die App wieder antwortet, ist die Seite weg)
neu_starten() { # ordner name
  echo "  … $2 startet neu"
  dc "$1" up -d --wait app worker >/dev/null 2>&1 || dc "$1" up -d app worker >/dev/null
  local port; port="$(wert "$1" APP_PORT)"; port="${port:-3010}"
  for _ in $(seq 1 60); do
    if curl -fsS -m 5 -o /dev/null "http://127.0.0.1:$port/api/gesund"; then ok "$2 läuft wieder (127.0.0.1:$port)"; return 0; fi
    sleep 2
  done
  hinweis "$2 antwortet nicht – nachsehen:  cd $1 && docker compose logs --tail 50 app"
  return 1
}
# Container-Name der App eines Projekts (z. B. sacrelernen-app-1) – so heißt sie im Netz prepped-intern
app_name() { docker inspect -f '{{.Name}}' "$(dc "$1" ps -q app | head -1)" 2>/dev/null | sed 's|^/||'; }
# Fragt Sacré Coeur aus dem neuen Prepped heraus (wie beim Anmelden): gibt es den Namen? → {"da":…} oder Fehler
konto_da_probe() { # name
  dc "$NEU" exec -T app node -e '
    fetch(new URL("/api/intern/konto-da", process.env.SC_INTERN_URL), { method: "POST", signal: AbortSignal.timeout(5000),
      headers: { "content-type": "application/json", "x-prepped-geheimnis": process.env.INTERN_GEHEIMNIS }, body: JSON.stringify({ name: process.argv[1] }) })
      .then(async (r) => console.log(r.status, await r.text()), (e) => console.log("Fehler", e.cause?.code || e.message))' "$1" 2>&1 | tail -1
}
pruef_code() { # url [erwartet] → Status über den Eingang (am Server selbst aufgelöst)
  local host; host="$(printf '%s' "$1" | sed -E 's|^https://([^/]+).*|\1|')"
  curl -s -o /dev/null -m 10 -w '%{http_code}' --resolve "$host:443:127.0.0.1" "$1" || true
}

umzug_pruefen_code() {
  [[ -f $NEU/.env && -f $NEU/docker-compose.intern.yml ]] && grep -q SC_INTERN_URL "$NEU/docker-compose.yml" ||
    abbruch "Das neue Prepped ($NEU) hat Etappe 0c noch nicht – zuerst den Pull Request auf main einspielen und holen (Auto-Update oder  cd $NEU && git pull)."
  [[ -f $SC/docker-compose.intern.yml ]] && grep -q COOKIE_DOMAIN "$SC/docker-compose.yml" ||
    abbruch "Sacré Coeur ($SC) hat Etappe 0c noch nicht – zuerst den Pull Request auf sacre-coeur einspielen und holen (Auto-Update oder  cd $SC && git pull)."
  [[ -f $EINGANG/.env ]] || abbruch "Kein gemeinsamer Eingang in $EINGANG – zuerst  sudo bash $NEU/scripts/zweite-installation.sh"
}

vorbereiten() {
  umzug_pruefen_code
  schritt "Etappe 0c, Schritt a: gemeinsamer Login vorbereiten"
  echo "  - Docker-Netz „$INTERN_NETZ“ für beide Apps (nur zwischen den Containern, nicht nach außen)"
  echo "  - ein neues gemeinsames Geheimnis (INTERN_GEHEIMNIS) in beide .env – nur dafür erzeugt, sonst wird nichts übertragen"
  echo "  - Sacré Coeur: Login-Cookie ab jetzt für $BASIS samt Unteradressen (COOKIE_DOMAIN=$BASIS, Präfix „sc“);"
  echo "    wer die Seite in den nächsten Tagen öffnet, bleibt nach dem Umschalten auf sacrecoeur.$BASIS angemeldet"
  echo "  - Neues Prepped: weiß, wo es Sacré Coeur im Netz erreicht (SC_INTERN_URL) – eingeschaltet wird erst beim Umschalten"
  echo "  Beide Apps starten dafür neu (je ein paar Sekunden nicht erreichbar). An den Adressen ändert sich nichts."
  frage "Jetzt vorbereiten?" n || abbruch "Abgebrochen – nichts geändert."
  env_sichern vorbereiten "$SC" "$NEU"

  if docker network inspect "$INTERN_NETZ" >/dev/null 2>&1; then ok "Netz $INTERN_NETZ gibt es schon"
  else docker network create "$INTERN_NETZ" >/dev/null && ok "Netz $INTERN_NETZ angelegt"; fi

  local geheim; geheim="$(wert "$SC" INTERN_GEHEIMNIS)"
  [[ ${#geheim} -ge 32 ]] || geheim="$(wert "$NEU" INTERN_GEHEIMNIS)"
  if [[ ${#geheim} -ge 32 ]]; then ok "gemeinsames Geheimnis gibt es schon – bleibt"
  else geheim="$(openssl rand -hex 32)"; ok "gemeinsames Geheimnis neu erzeugt"; fi
  setze_wert "$SC/.env" INTERN_GEHEIMNIS "$geheim"
  setze_wert "$NEU/.env" INTERN_GEHEIMNIS "$geheim"

  setze_wert "$SC/.env" COOKIE_DOMAIN "$BASIS"
  intern_einschalten "$SC"
  intern_einschalten "$NEU"
  neu_starten "$SC" "Sacré Coeur" || true
  local sc_app; sc_app="$(app_name "$SC")"
  [[ -n $sc_app ]] || sc_app="$(cd "$SC" && PROJEKT="$SC" bash -c '. scripts/installation.sh && echo "$INSTALLATION"')-app-1"
  setze_wert "$NEU/.env" SC_INTERN_URL "http://$sc_app:3000"
  ok "Sacré Coeur: COOKIE_DOMAIN=$BASIS; neues Prepped: SC_INTERN_URL=http://$sc_app:3000"
  neu_starten "$NEU" "Neues Prepped" || true

  schritt "Prüfen"
  local a; a="$(konto_da_probe "gibt-es-sicher-nicht-$RANDOM")"
  if [[ $a == '200 {"da":false}' ]]; then ok "Neues Prepped erreicht Sacré Coeur über $INTERN_NETZ (Probe: $a)"
  else hinweis "Konto-Abfrage antwortet „$a“ statt 200 {\"da\":false} – siehe docs/server-zwei-installationen.md → Etappe 0c → Prüfen"; fi
  local von_aussen; von_aussen="$(curl -s -o /dev/null -m 10 -w '%{http_code}' --resolve "sacrecoeur.$BASIS:443:127.0.0.1" -X POST "https://sacrecoeur.$BASIS/api/intern/konto-da" || true)"
  [[ $von_aussen == 404 ]] && ok "von außen nicht erreichbar (404)" || hinweis "von außen: $von_aussen statt 404"
  echo
  echo "Jetzt ein paar Tage (ca. eine Woche) so laufen lassen. Neue Logins bekommen das Cookie für $BASIS, alte"
  echo "werden beim nächsten Seitenaufruf übernommen. Danach:  sudo bash $NEU/scripts/zweite-installation.sh --umschalten"
  echo "Rückgängig (selten nötig): die Sicherungskopien .env.vor-vorbereiten-… zurückkopieren und beide Apps neu starten."
  exit 0
}

umschalten() {
  umzug_pruefen_code
  [[ -n $(wert "$SC" COOKIE_DOMAIN) && -n $(wert "$NEU" SC_INTERN_URL) ]] || abbruch "Noch nicht vorbereitet – zuerst  sudo bash $NEU/scripts/zweite-installation.sh --vorbereiten  (und ein paar Tage warten)."
  [[ "$(wert "$EINGANG" HAUPT_ZIEL)" != prepped ]] || abbruch "Schon umgeschaltet (HAUPT_ZIEL=prepped in $EINGANG/.env). Zurück:  --zurueckschalten"
  schritt "Etappe 0c, Schritt b: $BASIS → neues Prepped, Sacré Coeur → sacrecoeur.$BASIS"
  local c; c="$(pruef_code "https://sacrecoeur.$BASIS/api/gesund")"
  [[ $c == 200 ]] || abbruch "https://sacrecoeur.$BASIS antwortet mit $c statt 200 (DNS *.$BASIS, Eingang?) – nichts geändert."
  ok "https://sacrecoeur.$BASIS antwortet"
  echo "  - Sicherung beider Datenbanken (scripts/backup.sh) und Kopie aller .env-Dateien"
  echo "  - Sacré Coeur: DOMAIN=sacrecoeur.$BASIS (Login-Adresse, Links in Mails)"
  echo "  - Neues Prepped: DOMAIN=$BASIS, SC_DOMAIN=sacrecoeur.$BASIS (Weiterleitungen, gemeinsamer Login an)"
  echo "  - Eingang: HAUPT_ZIEL=prepped – $BASIS zeigt dann aufs neue Prepped"
  echo "  Beide Apps und der Eingang starten neu: etwa eine Minute lang ist die Seite kurz weg."
  echo "  Zurück:  sudo bash $NEU/scripts/zweite-installation.sh --zurueckschalten"
  frage "Jetzt umschalten?" n || abbruch "Abgebrochen – nichts geändert."

  schritt "Sichern"
  (cd "$SC" && als bash scripts/backup.sh) >/dev/null 2>&1 && ok "Sacré Coeur: Datenbank gesichert ($SC/backups)" || abbruch "Sicherung von Sacré Coeur fehlgeschlagen – nichts geändert. Nachsehen:  cd $SC && bash scripts/backup.sh"
  (cd "$NEU" && als bash scripts/backup.sh) >/dev/null 2>&1 && ok "Neues Prepped: Datenbank gesichert ($NEU/backups)" || hinweis "Sicherung des neuen Prepped fehlgeschlagen – weiter (dort ist noch wenig)."
  env_sichern umschalten "$SC" "$NEU" "$EINGANG"
  printf 'SC_DOMAIN_VORHER=%s\nNEU_DOMAIN_VORHER=%s\nNEU_SC_DOMAIN_VORHER=%s\nHAUPT_ZIEL_VORHER=%s\nZEIT=%s\n' \
    "$(wert "$SC" DOMAIN)" "$(wert "$NEU" DOMAIN)" "$(wert "$NEU" SC_DOMAIN)" "$(wert "$EINGANG" HAUPT_ZIEL)" "$(date -Is)" | als tee "$VOR_UMSCHALTEN" >/dev/null

  schritt "Umschalten"
  setze_wert "$SC/.env" DOMAIN "sacrecoeur.$BASIS"
  setze_wert "$NEU/.env" DOMAIN "$BASIS"
  setze_wert "$NEU/.env" SC_DOMAIN "sacrecoeur.$BASIS"
  setze_wert "$NEU/.env" BASIS_DOMAIN "$BASIS"
  neu_starten "$SC" "Sacré Coeur" || true
  neu_starten "$NEU" "Neues Prepped" || true
  setze_wert "$EINGANG/.env" HAUPT_ZIEL prepped
  dc "$EINGANG" up -d >/dev/null
  ok "Eingang: HAUPT_ZIEL=prepped"

  schritt "Prüfen"
  local gut=0 login
  for _ in $(seq 1 30); do
    login="$(curl -s -m 10 --resolve "$BASIS:443:127.0.0.1" "https://$BASIS/login" || true)"
    if [[ $login == *"sacrecoeur.$BASIS/login"* ]]; then gut=1; break; fi
    sleep 2
  done
  if [[ $gut == 1 ]]; then ok "https://$BASIS/login ist das neue Prepped (mit „Sacré Coeur? Hier anmelden“)"
  else
    hinweis "https://$BASIS/login zeigt nicht das neue Prepped – gehe zurück."
    JA=1 zurueckschalten 1
  fi
  [[ "$(pruef_code "https://sacrecoeur.$BASIS/login")" == 200 ]] && ok "https://sacrecoeur.$BASIS/login antwortet" || hinweis "https://sacrecoeur.$BASIS/login antwortet nicht mit 200"
  local a; a="$(konto_da_probe "gibt-es-sicher-nicht-$RANDOM")"
  [[ $a == '200 {"da":false}' ]] && ok "Konto-Abfrage bei Sacré Coeur klappt" || hinweis "Konto-Abfrage antwortet „$a“ – Anmelden mit Sacré-Coeur-Namen auf $BASIS leitet dann nicht weiter."
  echo
  echo "Fertig. Weitere Prüfungen: docs/server-zwei-installationen.md → Etappe 0c → Prüfen"
  echo "Zurück:  sudo bash $NEU/scripts/zweite-installation.sh --zurueckschalten"
  exit 0
}

zurueckschalten() { # [exit-code]
  [[ -f $VOR_UMSCHALTEN ]] || abbruch "Kein Merkzettel $VOR_UMSCHALTEN – es wurde (mit diesem Skript) nicht umgeschaltet. Von Hand: siehe docs/server-zwei-installationen.md → Etappe 0c → Zurück."
  schritt "Zurück: $BASIS wieder → Sacré Coeur"
  frage "Adressen und Eingang wie vor dem Umschalten?" j || abbruch "Abgebrochen – nichts geändert."
  local m; m="$VOR_UMSCHALTEN"
  local sc_d neu_d neu_sc ziel
  sc_d="$(grep -E '^SC_DOMAIN_VORHER=' "$m" | cut -d= -f2-)"; neu_d="$(grep -E '^NEU_DOMAIN_VORHER=' "$m" | cut -d= -f2-)"
  neu_sc="$(grep -E '^NEU_SC_DOMAIN_VORHER=' "$m" | cut -d= -f2-)"; ziel="$(grep -E '^HAUPT_ZIEL_VORHER=' "$m" | cut -d= -f2-)"
  env_sichern zurueckschalten "$SC" "$NEU" "$EINGANG"
  setze_wert "$EINGANG/.env" HAUPT_ZIEL "${ziel:-sc}"
  dc "$EINGANG" up -d >/dev/null
  ok "Eingang: HAUPT_ZIEL=${ziel:-sc}"
  setze_wert "$SC/.env" DOMAIN "${sc_d:-$BASIS}"
  setze_wert "$NEU/.env" DOMAIN "${neu_d:-test.$BASIS}"
  setze_wert "$NEU/.env" SC_DOMAIN "$neu_sc"
  neu_starten "$SC" "Sacré Coeur" || true
  neu_starten "$NEU" "Neues Prepped" || true
  rm -f "$m"
  ok "Sacré Coeur: DOMAIN=${sc_d:-$BASIS}; neues Prepped: DOMAIN=${neu_d:-test.$BASIS}, SC_DOMAIN=${neu_sc:-(leer)}"
  echo
  echo "Prüfen:  curl -sI https://$BASIS/login | head -1   und im Browser anmelden."
  echo "(Schritt a – Cookie für $BASIS, Netz, Geheimnis – bleibt; das schadet nicht.)"
  exit "${1:-0}"
}
case "$UMZUG" in
  vorbereiten) vorbereiten ;;
  umschalten) umschalten ;;
  zurueckschalten) zurueckschalten ;;
esac

# =====================================================================
schritt "1/6 Server und Sacré Coeur prüfen"
for p in docker git flock openssl curl ss sed; do command -v "$p" >/dev/null || abbruch "Programm „$p“ fehlt."; done
docker compose version >/dev/null 2>&1 || abbruch "docker compose fehlt (Paket docker-compose-plugin)."
ok "Docker $(docker --version | sed 's/^Docker version //; s/,.*//'), $(docker compose version --short 2>/dev/null)"

# Sacré Coeur muss die Namen pro Installation schon haben (sonst teilen sich beide Image-, Container- und Testsystem-Namen)
if [[ ! -f $SC/scripts/installation.sh ]] || ! grep -q -- '--zweig' "$SC/scripts/auto-update-einrichten.sh"; then
  abbruch "Sacré Coeur ($SC) hat noch die festen Namen von früher. Zuerst den Pull Request „Zwei Installationen“
  auf den Zweig sacre-coeur einspielen und dort holen:  cd $SC && git pull   – dann dieses Skript nochmal."
fi
SC_NAME="$(cd "$SC" && PROJEKT="$SC" bash -c '. scripts/installation.sh && echo "$INSTALLATION"')"
[[ $SC_NAME != prepped ]] || abbruch "Sacré Coeur heißt als Installation schon „prepped“ – dann passt der Name des neuen Prepped nicht."
SC_ZWEIG="$(cd "$SC" && als git rev-parse --abbrev-ref HEAD)"
ok "Sacré Coeur: $SC (Installation „$SC_NAME“, Zweig $SC_ZWEIG, Port $SC_PORT)"
if [[ $SC_ZWEIG != sacre-coeur ]]; then
  hinweis "Sacré Coeur steht auf Zweig „$SC_ZWEIG“, nicht „sacre-coeur“. Dann bekäme Sacré Coeur alles von diesem Zweig."
  frage "Trotzdem weiter (Auto-Update für Sacré Coeur bleibt auf „$SC_ZWEIG“)?" n || abbruch "Abgebrochen. Erst in $SC auf den Zweig sacre-coeur wechseln."
fi

# Wer belegt 80/443? Die Caddy von Sacré Coeur oder schon der Eingang ist in Ordnung – ein anderer Webserver nicht.
WEB="$(ss -tlnpH '( sport = :80 or sport = :443 )' 2>/dev/null | grep -oE '"[^"]+"' | tr -d '"' | sort -u | tr '\n' ' ' || true)"
if [[ -n $WEB && ! $WEB =~ ^((docker-proxy|caddy|docker)[[:space:]]*)+$ ]]; then
  abbruch "Port 80/443 belegt „$WEB“ (kein Docker/Caddy). Mit nginx o. Ä. davor passt der Eingang so nicht –
  siehe docs/plan-mega.md Abschnitt 5.2 (Caddy vorne und nginx dahinter, oder nginx mit Wildcard-Zertifikat)."
fi
ok "Port 80/443: ${WEB:-frei}"

# Speicher: 2 × (Datenbank + Seite + Worker) – beim Bauen kurz mehr
RAM_MB="$(free -m | awk '/^Mem:/ {print $2}')"; SWAP_MB="$(free -m | awk '/^Swap:/ {print $2}')"
ok "Arbeitsspeicher: ${RAM_MB} MB, Swap: ${SWAP_MB} MB"
hinweis "Zwei Installationen brauchen ohne Last etwa 2,5–3,5 GB, beim Bauen kurz +1,5 GB (gebaut wird nacheinander)."
if (( SWAP_MB < 512 )); then
  hinweis "Kein Swap: Wird der Speicher beim Bauen knapp, beendet Linux einen Container."
  if [[ ! -e /swapfile ]] && frage "2 GB Swap-Datei (/swapfile) anlegen? (empfohlen)" j; then
    fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
    grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >>/etc/fstab
    ok "Swap-Datei angelegt (2 GB, bleibt nach Neustart)."
  fi
fi

# Testsystem von Sacré Coeur: Port 3020 gehört künftig dem neuen Prepped → Sacré Coeurs Testsystem auf 3011, test-sc.
SC_TEST_PORT="$(wert "$SC" TEST_PORT)"
if [[ -z $SC_TEST_PORT ]]; then
  SC_TEST_LAEUFT="$(cd "$SC" && als bash scripts/testsystem.sh status 2>/dev/null | grep -o '"laeuft":true' || true)"
  if [[ -n $SC_TEST_LAEUFT ]]; then
    hinweis "Das Testsystem von Sacré Coeur läuft gerade auf Port $((SC_PORT + 10)) – den braucht künftig das neue Prepped."
    frage "Testsystem von Sacré Coeur jetzt löschen? (lässt sich im Admin jederzeit neu starten)" j || abbruch "Abgebrochen."
    (cd "$SC" && als bash scripts/testsystem.sh stopp) || true
  fi
  cp -p "$SC/.env" "$SC/.env.vor-zweiter-installation"
  {
    echo
    echo "# Zwei Installationen (scripts/zweite-installation.sh): Testsystem auf eigenem Port und eigener Adresse"
    echo "TEST_PORT=$((SC_PORT + 1))"
    echo "TEST_DOMAIN=test-sc.$BASIS"
  } >>"$SC/.env"
  SC_TEST_PORT=$((SC_PORT + 1))
  ok "Sacré Coeur: Testsystem künftig auf 127.0.0.1:$SC_TEST_PORT unter test-sc.$BASIS (.env ergänzt, vorher: .env.vor-zweiter-installation)"
fi
(( SC_TEST_PORT != NEU_PORT )) || abbruch "TEST_PORT von Sacré Coeur ist $NEU_PORT – den braucht das neue Prepped. Bitte in $SC/.env ändern."
# ein Testsystem unter dem früheren festen Namen „prepped-test“ würde mit dem des neuen Prepped zusammenstoßen
if [[ -n "$(docker ps -aq --filter label=com.docker.compose.project=prepped-test 2>/dev/null)" ]] &&
  [[ "$(docker ps -a --filter label=com.docker.compose.project=prepped-test --format '{{.Label "com.docker.compose.project.working_dir"}}' | head -1)" != "$NEU" ]]; then
  hinweis "Es läuft noch ein Testsystem unter dem alten Namen „prepped-test“ (von Sacré Coeur)."
  frage "Jetzt löschen?" j || abbruch "Abgebrochen. Löschen geht auch im Admin von Sacré Coeur (Updates → Testsystem)."
  (cd "$SC" && als bash scripts/testsystem.sh stopp) || true
fi

# =====================================================================
schritt "2/6 Neues Prepped holen ($NEU, Zweig main)"
URL="$(cd "$SC" && als git remote get-url origin)"
if [[ ! -d $NEU/.git ]]; then
  [[ ! -e $NEU ]] || abbruch "$NEU gibt es schon, ist aber kein Git-Ordner. Bitte umbenennen oder mit --prepped ORDNER einen anderen nehmen."
  als git clone -q -b main "$URL" "$NEU"
  ok "geholt von $URL"
else
  [[ "$(cd "$NEU" && als git remote get-url origin)" == "$URL" ]] || hinweis "$NEU kommt von einem anderen Repository als Sacré Coeur ($URL)."
  (cd "$NEU" && als git fetch -q origin main)
  NEU_ZWEIG="$(cd "$NEU" && als git rev-parse --abbrev-ref HEAD)"
  [[ $NEU_ZWEIG == main ]] || (cd "$NEU" && als git checkout -q main) || abbruch "In $NEU lässt sich nicht auf main wechseln (geänderte Dateien?)."
  if (cd "$NEU" && als git merge -q --ff-only origin/main 2>/dev/null); then ok "auf dem neuesten Stand ($(cd "$NEU" && als git log -1 --format='%h %s' | cut -c1-70))"
  else hinweis "$NEU lässt sich nicht einfach vorspulen (am Server geändert?) – bleibt auf dem jetzigen Stand."; fi
fi
[[ -f $NEU/scripts/installation.sh && -f $NEU/eingang/Caddyfile ]] || abbruch "$NEU (main) hat noch keinen Eingang – ist der Pull Request schon auf main?"

# =====================================================================
schritt "3/6 Einstellungen des neuen Prepped ($NEU/.env)"
if [[ ! -f $NEU/.env ]]; then
  if port_belegt "$NEU_PORT"; then abbruch "Port $NEU_PORT ist schon belegt – den braucht das neue Prepped."; fi
  (
    umask 077
    cat >"$NEU/.env" <<ENV
# Erzeugt von scripts/zweite-installation.sh am $(date '+%Y-%m-%d %H:%M'). Erklärungen: siehe .env.example
# Eigene Installation neben Sacré Coeur: eigene Container, Datenbank, Geheimnisse, Backups (scripts/installation.sh)
COMPOSE_PROJECT_NAME=prepped
# Bis zum Umschalten (Etappe 0c) unter test.$BASIS, danach $BASIS
DOMAIN=test.$BASIS
BASIS_DOMAIN=$BASIS
# kein eigener Webserver: der gemeinsame Eingang (~/eingang) leitet auf 127.0.0.1:APP_PORT
COMPOSE_PROFILES=
APP_PORT=$NEU_PORT
TEST_PORT=$((NEU_PORT + 10))
POSTGRES_USER=prepped
POSTGRES_DB=prepped
POSTGRES_PASSWORD=$(openssl rand -hex 24)
BETTER_AUTH_SECRET=$(openssl rand -hex 32)
AUTO_UPDATE_ZWEIG=main
# Grenzen: zwei Installationen auf einem Server (5,8 GB RAM, 1 CPU) – das neue Prepped bekommt anfangs weniger.
# Mehr Last? Hier erhöhen und  bash scripts/deploy.sh  (siehe .env.example)
APP_MEM=768m
WORKER_MEM=1g
WORKER_CPUS=0.5
ENV
  )
  chown "$BENUTZER": "$NEU/.env"
  chmod 600 "$NEU/.env"
  ok ".env angelegt (neue Passwörter, eigene Datenbank „prepped“, Port $NEU_PORT, Domain test.$BASIS)"
else
  [[ "$(wert "$NEU" COMPOSE_PROJECT_NAME)" == prepped ]] || abbruch "$NEU/.env hat nicht COMPOSE_PROJECT_NAME=prepped – bitte prüfen (sonst teilt es Namen mit Sacré Coeur)."
  [[ "$(wert "$NEU" APP_PORT)" == "$NEU_PORT" ]] || hinweis "$NEU/.env hat APP_PORT=$(wert "$NEU" APP_PORT), der Eingang erwartet $NEU_PORT."
  grep -qE '^BASIS_DOMAIN=' "$NEU/.env" || setze_wert "$NEU/.env" BASIS_DOMAIN "$BASIS"
  ok ".env gibt es schon – bleibt (Passwörter und Datenbank unverändert)"
fi
NEU_PORT="$(wert "$NEU" APP_PORT)"

# =====================================================================
schritt "4/6 Neues Prepped bauen und starten (das erste Mal dauert es einige Minuten)"
if curl -fsS -m 5 "http://127.0.0.1:$NEU_PORT/api/gesund" >/dev/null 2>&1 && [[ "$(cd "$NEU" && cut -d' ' -f1 backups/.update-version 2>/dev/null)" == "$(cd "$NEU" && als git rev-parse --short HEAD)" ]]; then
  ok "läuft schon mit dem neuesten Stand"
else
  (cd "$NEU" && als env SKIP_PULL=1 bash scripts/deploy.sh) || abbruch "Das neue Prepped startet nicht. Nachsehen:  cd $NEU && docker compose logs --tail 50 app"
fi
# beim ersten Start braucht die App etwas (Migrationen, Startinhalte)
GESUND=0
for _ in $(seq 1 60); do
  if curl -fsS -m 5 "http://127.0.0.1:$NEU_PORT/api/gesund" >/dev/null 2>&1; then GESUND=1; break; fi
  sleep 2
done
[[ $GESUND == 1 ]] || abbruch "Das neue Prepped antwortet nicht auf 127.0.0.1:$NEU_PORT. Nachsehen:  cd $NEU && docker compose logs --tail 50 app"
ok "antwortet auf 127.0.0.1:$NEU_PORT"
ERLAUBT="$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://127.0.0.1:$NEU_PORT/api/intern/tls-erlaubt?domain=sacrecoeur.$BASIS" || true)"
[[ $ERLAUBT == 200 ]] && ok "Zertifikats-Prüfung (ask) antwortet" || hinweis "Zertifikats-Prüfung antwortet mit $ERLAUBT statt 200 – stimmt BASIS_DOMAIN in $NEU/.env?"

ADMINS="$(dc "$NEU" exec -T db psql -U "$(wert "$NEU" POSTGRES_USER)" -d "$(wert "$NEU" POSTGRES_DB)" -Atc "select count(*) from \"user\" where role = 'admin'" 2>/dev/null || echo "?")"
if [[ $ADMINS == 0 ]]; then
  hinweis "Im neuen Prepped gibt es noch keinen Admin."
  if [[ -t 0 && $JA == 0 ]] && frage "Jetzt anlegen?" j; then
    (cd "$NEU" && als bash scripts/create-admin.sh) || hinweis "Hat nicht geklappt – später:  cd $NEU && bash scripts/create-admin.sh"
  else
    hinweis "Später:  cd $NEU && bash scripts/create-admin.sh"
  fi
else
  ok "Admin vorhanden ($ADMINS)"
fi

# =====================================================================
schritt "5/6 Auto-Update und Backups für beide"
bash "$SC/scripts/auto-update-einrichten.sh" --zweig "$SC_ZWEIG" | sed 's/^/  /'
bash "$NEU/scripts/auto-update-einrichten.sh" --zweig main | sed 's/^/  /'
ok "Gebaut wird nie gleichzeitig: gemeinsame Sperre $(dirname "$NEU")/.prepped-bauen.lock"
ok "Backups: jede Installation in ihrem Ordner backups/ (nachts, server-pflege.sh); das erste des neuen Prepped gleich beim nächsten Lauf."
hinweis "Backup auf einen zweiten Server: im Admin des neuen Prepped eigens einschalten (derselbe Zielordner geht – die Dateien heißen prepped-…)."

# =====================================================================
if [[ $OHNE_EINGANG == 1 ]]; then
  schritt "6/6 Eingang: übersprungen (--ohne-eingang)"
else
  schritt "6/6 Gemeinsamer Eingang ($EINGANG)"
  als mkdir -p "$EINGANG"
  # Dateien immer frisch aus dem neuen Prepped (so kommen Änderungen am Eingang mit)
  NEUE_DATEIEN=0
  for f in docker-compose.yml Caddyfile; do
    if ! cmp -s "$NEU/eingang/$f" "$EINGANG/$f"; then als cp "$NEU/eingang/$f" "$EINGANG/$f"; NEUE_DATEIEN=1; fi
  done
  if [[ ! -f $EINGANG/.env ]]; then
    als sh -c "umask 077; cat >'$EINGANG/.env'" <<ENV
# Gemeinsamer Eingang (scripts/zweite-installation.sh, docs/server-zwei-installationen.md)
BASIS_DOMAIN=$BASIS
# Wohin geht $BASIS selbst? sc = Sacré Coeur (bis zum Umschalten in Etappe 0c), prepped = neues Prepped
HAUPT_ZIEL=sc
SC_PORT=$SC_PORT
SC_TEST_PORT=$SC_TEST_PORT
PREPPED_PORT=$NEU_PORT
ENV
    ok ".env angelegt (HAUPT_ZIEL=sc: $BASIS zeigt weiter auf Sacré Coeur)"
  else
    ok ".env gibt es schon (HAUPT_ZIEL=$(wert "$EINGANG" HAUPT_ZIEL))"
  fi

  # Konfiguration prüfen, bevor irgendetwas umgestellt wird
  dc "$EINGANG" pull -q >/dev/null 2>&1 || true
  PRUEFUNG="$(mktemp)"
  if ! dc "$EINGANG" run --rm --no-deps -T --entrypoint sh caddy -c \
    'case "$HAUPT_ZIEL" in prepped) HAUPT_PORT=$PREPPED_PORT NEU_TEST_PORT=$PREPPED_TEST_PORT ;; *) HAUPT_PORT=$SC_PORT NEU_TEST_PORT=$PREPPED_PORT ;; esac; export HAUPT_PORT NEU_TEST_PORT; caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile' >"$PRUEFUNG" 2>&1; then
    tail -5 "$PRUEFUNG"
    abbruch "Die Konfiguration des Eingangs ist fehlerhaft – nichts umgestellt."
  fi
  rm -f "$PRUEFUNG"
  ok "Konfiguration geprüft"

  # DNS: zeigen sacrecoeur.<basis> und ein beliebiger Name (*.<basis>) auf denselben Server wie <basis>?
  IP_BASIS="$(getent ahostsv4 "$BASIS" | awk 'NR==1 {print $1}' || true)"
  for h in "sacrecoeur.$BASIS" "test.$BASIS" "test-sc.$BASIS" "dns-probe-$RANDOM.$BASIS"; do
    ip="$(getent ahostsv4 "$h" | awk 'NR==1 {print $1}' || true)"
    if [[ -n $ip && $ip == "$IP_BASIS" ]]; then ok "DNS $h → $ip"; else hinweis "DNS $h → ${ip:-(nichts)} – fehlt noch der Eintrag *.$BASIS (A-Record auf ${IP_BASIS:-die Server-IP})?"; fi
  done

  LAEUFT_EINGANG="$(dc "$EINGANG" ps -q --status running caddy 2>/dev/null || true)"
  SC_CADDY="$(dc "$SC" ps -q caddy 2>/dev/null || true)"
  if [[ -n $LAEUFT_EINGANG ]]; then
    # neue Dateien: neu erstellen – ein geänderter Caddyfile allein startet den Container sonst nicht neu
    if [[ $NEUE_DATEIEN == 1 ]]; then dc "$EINGANG" up -d --force-recreate >/dev/null; else dc "$EINGANG" up -d >/dev/null; fi
    [[ $NEUE_DATEIEN == 1 ]] && ok "Eingang mit neuer Konfiguration neu gestartet" || ok "Eingang läuft schon"
  else
    echo
    echo "  Jetzt kommt der Umstieg: Die Caddy von Sacré Coeur wird gestoppt, ihre Zertifikate werden kopiert und"
    echo "  der Eingang übernimmt Port 80/443. Die Seite ist dabei etwa 10 Sekunden nicht erreichbar."
    echo "  Zurück geht jederzeit:  sudo bash $NEU/scripts/zweite-installation.sh --zurueck"
    if [[ $UMSTEIGEN == 1 ]] || frage "Jetzt umsteigen?" n; then
      # 1. Zertifikate der bisherigen Caddy finden (Volume an /data)
      ALT_VOLUME=""
      [[ -n $SC_CADDY ]] && ALT_VOLUME="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}' "$SC_CADDY" 2>/dev/null || true)"
      [[ -n $ALT_VOLUME ]] || ALT_VOLUME="$(docker volume ls -q --filter "name=^${SC_NAME}_caddy-daten$" | head -1)"
      # 2. Eingang anlegen (noch nicht starten), damit sein Volume existiert
      dc "$EINGANG" create >/dev/null 2>&1
      NEU_VOLUME="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}' "$(dc "$EINGANG" ps -aq caddy | head -1)")"
      # 3. alte Caddy aus – und dauerhaft (sonst startet deploy.sh sie wieder)
      printf 'SC_PROFILE_VORHER=%s\nZEIT=%s\n' "$(wert "$SC" COMPOSE_PROFILES)" "$(date -Is)" | als tee "$VORHER" >/dev/null
      setze_wert "$SC/.env" COMPOSE_PROFILES ""
      if [[ -n $SC_CADDY ]]; then docker stop "$SC_CADDY" >/dev/null && docker rm "$SC_CADDY" >/dev/null; fi
      ok "Caddy von Sacré Coeur gestoppt (COMPOSE_PROFILES in $SC/.env geleert)"
      # 4. Zertifikate kopieren (nur, wenn der Eingang noch keine hat) – spart neue Let's-Encrypt-Anfragen
      if [[ -n $ALT_VOLUME && -n $NEU_VOLUME ]]; then
        if docker run --rm -v "$NEU_VOLUME":/nach caddy:2.10-alpine sh -c 'test -z "$(ls -A /nach/caddy/certificates 2>/dev/null)"'; then
          docker run --rm -v "$ALT_VOLUME":/von:ro -v "$NEU_VOLUME":/nach caddy:2.10-alpine sh -c 'cp -a /von/. /nach/'
          ok "Zertifikate übernommen ($ALT_VOLUME → $NEU_VOLUME; das Original bleibt)"
        else
          ok "Der Eingang hat schon Zertifikate – nichts kopiert"
        fi
      else
        hinweis "Keine Zertifikate der bisherigen Caddy gefunden – der Eingang holt sie neu (beim ersten Aufruf)."
      fi
      # 5. Eingang starten und prüfen
      for _ in $(seq 1 10); do port_belegt 443 || break; sleep 1; done
      dc "$EINGANG" up -d >/dev/null
      GUT=0
      for _ in $(seq 1 30); do
        if curl -fsS -m 5 -o /dev/null --resolve "$BASIS:443:127.0.0.1" "https://$BASIS/api/gesund" 2>/dev/null; then GUT=1; break; fi
        sleep 2
      done
      if [[ $GUT == 1 ]]; then
        ok "Eingang läuft: https://$BASIS antwortet (Sacré Coeur)"
      else
        dc "$EINGANG" logs --tail 20 caddy 2>&1 | sed 's/^/    /'
        hinweis "https://$BASIS antwortet über den Eingang nicht – gehe zurück zum alten Zustand."
        JA=1 zurueck 1
      fi
    else
      hinweis "Nicht umgestiegen. Später:  sudo bash $NEU/scripts/zweite-installation.sh --umsteigen"
    fi
  fi
fi

# =====================================================================
echo
echo "================ Zusammenfassung ================"
printf '  %-14s %-24s %-8s %s\n' "Installation" "Ordner" "Port" "Adresse"
printf '  %-14s %-24s %-8s %s\n' "$SC_NAME" "$SC" "$SC_PORT" "https://sacrecoeur.$BASIS (und $BASIS bis zum Umschalten)"
printf '  %-14s %-24s %-8s %s\n' "prepped" "$NEU" "$NEU_PORT" "https://test.$BASIS"
printf '  %-14s %-24s %-8s %s\n' "Testsystem SC" "" "$SC_TEST_PORT" "https://test-sc.$BASIS (nur wenn gestartet)"
echo
echo "Prüfen:"
echo "  curl -sI https://$BASIS | head -1                  # Sacré Coeur (bis Etappe 0c)"
echo "  curl -sI https://sacrecoeur.$BASIS | head -1       # Sacré Coeur"
echo "  curl -sI https://test.$BASIS | head -1             # neues Prepped"
echo "  curl -sI https://www.$BASIS | grep -i location     # → https://$BASIS/"
echo "  curl -s http://127.0.0.1:$NEU_PORT/api/intern/tls-erlaubt?domain=fremd.example.com -o /dev/null -w '%{http_code}\\n'   # 404"
echo "  cd $SC && docker compose ps"
echo "  cd $NEU && docker compose ps"
echo "  cd $EINGANG && docker compose ps && docker compose logs --tail 30"
echo "  systemctl list-timers 'prepped-update@*'"
echo "  journalctl -u prepped-update@prepped -n 30    bzw.  -u prepped-update@$SC_NAME"
echo
echo "Zurück zum alten Zustand:  sudo bash $NEU/scripts/zweite-installation.sh --zurueck"
