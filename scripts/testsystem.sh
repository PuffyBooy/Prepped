#!/usr/bin/env bash
# =====================================================================
# testsystem.sh – eine zweite, abgeschottete Prepped-Kopie zum Ausprobieren (Admin → Einstellungen → Updates).
#
#   bash scripts/testsystem.sh start        mit der jetzigen Version und einer frischen Kopie der Daten
#   bash scripts/testsystem.sh start-neu    mit der neuen Version von GitHub (noch nicht eingespielt) – so lässt
#                                           sich ein Update ausprobieren, bevor es auf die echte Seite kommt
#   bash scripts/testsystem.sh stopp        anhalten und alles vom Testsystem löschen
#   bash scripts/testsystem.sh status       Zustand als JSON (für das Admin-Panel)
#
# Die Kopie ist entschärft:
#   - Schülerinnen und Schüler heißen „Person 1042“, haben keine E-Mail und kein Passwort
#     (ansehen geht im Testsystem mit „Als Nutzer ansehen“); Admin und Lehrkräfte melden sich wie gewohnt an
#   - keine Chats, Abgaben, Mitschriften, Texte, Anfragen, Protokolle, Sitzungen
#   - keine Schlüssel für KI, ElevenLabs und Mail: es geht nichts nach außen und nichts kostet
#   - eigene Datenbank und eigener Upload-Ordner (Projekt „<installation>-test“, z. B. sacrelernen-test) – die echte
#     Seite bleibt unberührt
#
# Erreichbar unter https://test.DOMAIN (Port APP_PORT + 10; beides lässt sich mit TEST_DOMAIN / TEST_PORT in der .env
# ändern, z. B. Sacré Coeur neben dem neuen Prepped: test-sc.prepped.at auf 3011). Mit nginx einmalig:
#   sudo bash scripts/nginx-einrichten.sh --test
# Mit dem mitgelieferten Caddy geht es von selbst (DNS-Eintrag für test.DOMAIN nötig), mit dem gemeinsamen Eingang
# (eingang/) auch: der leitet test-sc.<basis-domain> fest auf den Port von Sacré Coeurs Testsystem.
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT" || exit 1
mkdir -p backups
STATUS=backups/.testsystem-status
CODE="$PROJEKT/.testsystem-code"
# Namen und Ports dieser Installation: TEST_PROJEKT, TEST_NETZ, TEST_PORT, TEST_DOMAIN, BILD, BAU_SPERRE
. scripts/installation.sh

wert() { grep -E "^$1=" .env 2>/dev/null | cut -d= -f2- | tr -d '\r'; }
DOMAIN="$(wert DOMAIN)"
PG_USER="$(wert POSTGRES_USER)"; PG_USER="${PG_USER:-sacrelernen}"
PG_DB="$(wert POSTGRES_DB)"; PG_DB="${PG_DB:-sacrelernen}"

# Zu welchem Ordner gehört ein Compose-Projekt? (leer: gibt es nicht)
projekt_ordner() { docker ps -a --filter "label=com.docker.compose.project=$1" --format '{{.Label "com.docker.compose.project.working_dir"}}' 2>/dev/null | head -1; }
# Ein Testsystem, das noch unter dem früheren festen Namen „prepped-test“ von diesem Ordner gestartet wurde, gehört
# weiter dazu (lässt sich ansehen und löschen) – bis es gelöscht ist.
if [[ $TEST_PROJEKT != prepped-test && "$(projekt_ordner prepped-test)" == "$PROJEKT" ]]; then
  TEST_PROJEKT=prepped-test
  TEST_NETZ=prepped-test-netz
fi
# Gehört ein Testsystem mit diesem Namen einer anderen Installation, wird es nicht angefasst
FREMD="$(projekt_ordner "$TEST_PROJEKT")"
[[ -n $FREMD && $FREMD != "$PROJEKT" ]] || FREMD=""

# docker compose für das Testsystem: eigener Projektname, eigener Port, keine Schlüssel, kein öffentlicher Caddy.
# Auch kein gemeinsamer Login (Etappe 0c): eigenes Cookie nur für die Test-Adresse, keine Konto-Abfrage.
# Ohne eigenen Worker: APP_ROLLE leer = die App arbeitet Jobs und Zeitplan selbst ab (spart Speicher).
tc() {
  # APP_BILD (scripts/installation.sh): dasselbe Image wie die echte Seite, obwohl das Projekt anders heißt
  APP_ROLLE="" APP_PORT=$TEST_PORT DOMAIN="$TEST_DOMAIN" COMPOSE_PROFILES="" APP_TAG="${APP_TAG:-latest}" \
    ANTHROPIC_API_KEY="" SMTP_HOST="" SMTP_USER="" SMTP_PASS="" MAIL_ABSENDER="" MAIL_ADMIN="" MAIL_ANTWORT_AN="" \
    COOKIE_DOMAIN="" COOKIE_PRAEFIX="" INTERN_GEHEIMNIS="" SC_INTERN_URL="" SC_DOMAIN="" \
    docker compose -p "$TEST_PROJEKT" "$@"
}
merken() { # zustand text [version]
  printf 'ZUSTAND=%s\nZEIT=%s\nTEXT=%s\nVERSION=%s\nPORT=%s\n' "$1" "$(date -Is)" "$(printf '%s' "$2" | tr -d '\n\r' | cut -c1-300)" "${3:-}" "$TEST_PORT" >"$STATUS"
}

# Caddy (falls benutzt): test.DOMAIN auf die Weiche des Testsystems zeigen lassen
caddy_test() { # an|aus
  mkdir -p weiche/test
  if [[ $1 == an ]]; then
    printf '%s {\n\treverse_proxy %s-weiche-1:3000 {\n\t\tflush_interval -1\n\t}\n}\n' "$TEST_DOMAIN" "$TEST_PROJEKT" >weiche/test/test.caddy
    docker network create "$TEST_NETZ" >/dev/null 2>&1 || true
    for c in "$(docker compose ps -q caddy 2>/dev/null)" "$TEST_PROJEKT-weiche-1"; do
      [[ -n $c ]] && docker network connect "$TEST_NETZ" "$c" >/dev/null 2>&1 || true
    done
  else
    rm -f weiche/test/test.caddy
  fi
  docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || true
}

anonymisieren() {
  tc exec -T db psql -U "$PG_USER" -d "$PG_DB" -v ON_ERROR_STOP=1 -q <<'SQL'
begin;
-- Sitzungen und Anmeldedaten: nur Admin und Lehrkräfte behalten ihr Passwort
delete from session;
delete from verification;
delete from account where user_id in (select id from "user" where role not in ('admin', 'lehrkraft'));
-- Zwei-Faktor der Schülerinnen und Schüler (gibt es erst ab dieser Version – darum nur, wenn die Tabelle da ist)
do $$ begin
  if to_regclass('public.two_factor') is not null then
    delete from two_factor where user_id in (select id from "user" where role not in ('admin', 'lehrkraft'));
    update "user" set two_factor_enabled = false where role not in ('admin', 'lehrkraft');
  end if;
end $$;
-- Schülerinnen und Schüler: ohne Namen und E-Mail
update "user" set name = 'Person ' || nummer, vorname = 'Person', nachname = nummer::text, email = 'person' || nummer || '@test.invalid',
  username = 'person' || nummer, display_username = 'person' || nummer, image = null, email_verified = false
  where role not in ('admin', 'lehrkraft');
-- persönliche Inhalte
delete from tutor_nachricht; delete from tutor_chat; delete from tutor_frage;
delete from abgabe_kommentar; delete from abgabe_datei; delete from abgabe_frage;
delete from schreibversuch; delete from mitschrift; delete from wunsch_stimme; delete from wunsch;
delete from schul_anfrage; delete from mail_ausgang; delete from mail_abmeldung; delete from protokoll;
delete from login_fehlversuch; delete from rate_limit; delete from kalender_token; delete from einladung;
delete from besuch; delete from seitenaufruf; delete from job;
-- keine Schlüssel: nichts geht nach außen, nichts kostet (im Testsystem bei Bedarf selbst eintragen)
delete from einstellung where schluessel in ('ki_api_key', 'tts_api_key', 'mail_passwort', 'mail_konfig', 'mail_admin_empfaenger', 'monatsbericht_aktiv');
commit;
SQL
}

start() { # "" oder neu
  [[ -n $DOMAIN ]] || { merken fehler "In der .env fehlt DOMAIN."; return 1; }
  [[ -z $FREMD ]] || { merken fehler "Ein Testsystem „$TEST_PROJEKT“ gehört schon zu $FREMD – dort zuerst löschen."; return 1; }
  merken startet "Wird vorbereitet …"
  local version tag=latest
  version="$(cut -d' ' -f1 backups/.update-version 2>/dev/null)"
  if [[ ${1:-} == neu ]]; then
    merken startet "Baue die neue Version von GitHub …"
    # derselbe Zweig wie am Server ausgecheckt (Sacré Coeur: sacre-coeur, sonst main)
    local zweig; zweig="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"; [[ -z $zweig || $zweig == HEAD ]] && zweig=main
    git fetch --quiet origin "$zweig" || { merken fehler "GitHub nicht erreichbar."; return 1; }
    git worktree remove --force "$CODE" >/dev/null 2>&1 || rm -rf "$CODE"
    git worktree prune
    git worktree add --detach "$CODE" "origin/$zweig" >/dev/null 2>&1 || { merken fehler "Neue Version ließ sich nicht holen."; return 1; }
    # nie gleichzeitig mit einem Update (auch nicht dem einer anderen Installation): gemeinsame Sperre wie deploy.sh
    if ! flock -w 3600 "$BAU_SPERRE" docker build -q -t "$BILD:test" "$CODE" >backups/.testsystem-build.log 2>&1; then
      merken fehler "Die neue Version lässt sich nicht bauen: $(tail -n 3 backups/.testsystem-build.log | tr '\n' ' ')"
      return 1
    fi
    tag=test
    version="$(git -C "$CODE" rev-parse --short HEAD) (neu)"
  fi
  export APP_TAG=$tag
  # frisch: altes Testsystem weg
  tc down -v --remove-orphans >/dev/null 2>&1
  merken startet "Kopiere die Datenbank …"
  tc up -d --wait db >/dev/null 2>&1 || { merken fehler "Die Datenbank des Testsystems startet nicht."; return 1; }
  # die Rolle für die Zeilen-Regeln (Row-Level-Security) gibt es in der frischen Datenbank noch nicht
  tc exec -T db psql -U "$PG_USER" -d "$PG_DB" -v ON_ERROR_STOP=1 -q -c \
    "DO \$\$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'prepped_nutzer') THEN CREATE ROLE prepped_nutzer NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT; END IF; END \$\$;" >/dev/null 2>&1
  if ! docker compose exec -T db pg_dump -U "$PG_USER" -d "$PG_DB" --format=custom --no-owner |
    tc exec -T db pg_restore -U "$PG_USER" -d "$PG_DB" --no-owner --exit-on-error >/dev/null 2>backups/.testsystem-fehler.txt; then
    merken fehler "Datenbank-Kopie fehlgeschlagen: $(tail -c 300 backups/.testsystem-fehler.txt)"
    return 1
  fi
  if ! anonymisieren 2>backups/.testsystem-fehler.txt; then
    tc down -v >/dev/null 2>&1
    merken fehler "Entschärfen fehlgeschlagen – Testsystem gelöscht: $(tail -c 300 backups/.testsystem-fehler.txt)"
    return 1
  fi
  # neue Version: deren Migrationen laufen hier zum ersten Mal – gute Probe fürs echte Update
  if [[ $tag == test ]]; then
    merken startet "Migrationen der neuen Version …"
    tc run --rm --no-deps app npm run -s db:migrate >backups/.testsystem-fehler.txt 2>&1 || { merken fehler "Migration der neuen Version fehlgeschlagen: $(tail -c 300 backups/.testsystem-fehler.txt)"; return 1; }
  fi
  merken startet "Kopiere Lernmaterial und Podcasts …"
  local quelle ziel
  quelle="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/app/uploads"}}{{.Name}}{{end}}{{end}}' "$(docker compose ps -q app | head -1)")"
  tc create app >/dev/null 2>&1
  ziel="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/app/uploads"}}{{.Name}}{{end}}{{end}}' "$(tc ps -a -q app | head -1)")"
  # nur Material und Podcasts (keine Abgaben, Mitschriften, Einstellungen); sehr große Videos bleiben weg
  docker run --rm -v "$quelle":/von:ro -v "$ziel":/nach postgres:17-alpine sh -c \
    'cd /von && for d in material podcasts; do [ -d $d ] && find $d -type f -size -200M; done | tar -cf - -T - 2>/dev/null | tar -C /nach -xf -' >/dev/null 2>&1
  merken startet "Starte die App …"
  if ! tc up -d --wait app weiche >/dev/null 2>&1; then
    merken fehler "Die App des Testsystems startet nicht: $(tc logs --tail 5 app 2>&1 | tr '\n' ' ' | cut -c1-250)"
    return 1
  fi
  caddy_test an
  merken laeuft "Läuft seit $(TZ=Europe/Vienna date '+%d.%m. %H:%M'), Daten vom selben Zeitpunkt." "$version"
  echo "Testsystem läuft auf 127.0.0.1:$TEST_PORT (https://$TEST_DOMAIN)"
}

stopp() {
  [[ -z $FREMD ]] || { echo "Das Testsystem „$TEST_PROJEKT“ gehört zu $FREMD – nichts gelöscht."; return 1; }
  caddy_test aus
  tc down -v --remove-orphans >/dev/null 2>&1
  docker image rm "$BILD:test" >/dev/null 2>&1 || true
  git worktree remove --force "$CODE" >/dev/null 2>&1 || true
  git worktree prune >/dev/null 2>&1 || true
  merken aus "Gelöscht."
  echo "Testsystem gelöscht."
}

status() {
  local z t zeit v laeuft=false
  z="$(grep -E '^ZUSTAND=' "$STATUS" 2>/dev/null | cut -d= -f2-)"
  t="$(grep -E '^TEXT=' "$STATUS" 2>/dev/null | cut -d= -f2-)"
  zeit="$(grep -E '^ZEIT=' "$STATUS" 2>/dev/null | cut -d= -f2-)"
  v="$(grep -E '^VERSION=' "$STATUS" 2>/dev/null | cut -d= -f2-)"
  [[ -z $FREMD ]] && tc ps --status running -q app 2>/dev/null | grep -q . && laeuft=true
  printf '{"zustand":"%s","text":"%s","zeit":"%s","version":"%s","port":%s,"laeuft":%s,"adresse":"https://%s"}\n' \
    "${z:-aus}" "$(printf '%s' "$t" | sed 's/\\/\\\\/g; s/"/\\"/g')" "$zeit" "$v" "$TEST_PORT" "$laeuft" "$TEST_DOMAIN"
}

case "${1:-}" in
  start) start ;;
  start-neu) start neu ;;
  stopp) stopp ;;
  status) status ;;
  *) echo "Benutzung: bash scripts/testsystem.sh start|start-neu|stopp|status"; exit 1 ;;
esac
