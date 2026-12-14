#!/usr/bin/env bash
# Browser-Tests (Playwright) gegen die gebaute App, mit Test-Servern statt echter Dienste:
#   mock.js   = KI (Anthropic), Port 4010
#   eleven.js = ElevenLabs (Stimme, Transkription), Port 4011
#   smtp.js   = Mail-Server, Port 2525 (schreibt mails.log)
#
#   tests/e2e/lauf.sh                 alle Tests (p7, p8, … der Reihe nach)
#   tests/e2e/lauf.sh 11 17 50        nur diese
#   tests/e2e/lauf.sh --ohne-build …  ohne vorher „npm run build“
#   tests/e2e/lauf.sh --frisch …      Testdatenbank und uploads/ auf die Grunddaten zurücksetzen
#                                     (LÖSCHT alles in der Testdatenbank und im Ordner uploads/ – so läuft es in der CI)
#   tests/e2e/lauf.sh --teil 2/4 …    nur Teil 2 von 4 der (gewählten oder aller) Tests – die CI lässt die Teile
#                                     nebeneinander laufen; verteilt nach Laufzeit (tests/e2e/dauer.json)
#
#   BILDER_NEU=1 tests/e2e/lauf.sh 114  Referenzbilder der Layout-Prüfung neu machen (tests/e2e/p114.js, tests/e2e/bilder/p114/)
#
# Datenbank: TEST_DATABASE_URL (Standard postgres://sl:sl@localhost:5432/sl). Nie gegen eine echte Datenbank laufen lassen.
set -uo pipefail
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
cd "$REPO"

BAUEN=1
FRISCH=0
TEIL=
NUMMERN=()
while [ $# -gt 0 ]; do
  case "$1" in
    --ohne-build) BAUEN=0 ;;
    --frisch) FRISCH=1 ;;
    --teil) TEIL=${2:-}; shift ;;
    --teil=*) TEIL=${1#--teil=} ;;
    *) NUMMERN+=("$1") ;;
  esac
  shift
done
# ohne Nummern: alle Tests p<n>.js im Ordner, der Reihe nach
[ ${#NUMMERN[@]} -eq 0 ] && NUMMERN=($(ls "$HIER" | sed -nE 's/^p([0-9]+)\.js$/\1/p' | sort -n))
# --teil K/N: davon nur Teil K (aufsteigend; die Verteilung macht tests/e2e/auswahl.mjs)
if [ -n "$TEIL" ]; then
  [[ $TEIL =~ ^[0-9]+/[0-9]+$ ]] || { echo "--teil erwartet K/N, z. B. --teil 2/4"; exit 2; }
  TEIL_NUMMERN=$(node "$HIER/auswahl.mjs" --teil "$TEIL" "${NUMMERN[@]}") || exit 2
  NUMMERN=($TEIL_NUMMERN)
  echo "Teil $TEIL: ${NUMMERN[*]:-(keine Tests)}"
  [ ${#NUMMERN[@]} -eq 0 ] && exit 0
fi

export TEST_DATABASE_URL=${TEST_DATABASE_URL:-postgres://sl:sl@localhost:5432/sl}
export DATABASE_URL=$TEST_DATABASE_URL
# nur für Tests: mit diesem Schlüssel sind die Geheimnisse in den Grunddaten verschlüsselt
export BETTER_AUTH_SECRET=prepped-nur-fuer-tests-kein-echter-server-7c1f
export BETTER_AUTH_URL=http://localhost:3000
# Basis-Domain für die Zertifikats-Prüfung des gemeinsamen Eingangs (p67, app/api/intern/tls-erlaubt)
export BASIS_DOMAIN=prepped.at
export ANTHROPIC_BASE_URL=http://127.0.0.1:4010
export ELEVENLABS_BASE_URL=http://127.0.0.1:4011
# Freie Bilder (Schalter freie_bilder, lib/freie-bilder.ts): Commons, NASA und Openverse antwortet mock.js (p151)
export FREIE_BILDER_COMMONS_API=http://127.0.0.1:4010/commons/w/api.php
export FREIE_BILDER_NASA_API=http://127.0.0.1:4010/nasa
export FREIE_BILDER_OPENVERSE_API=http://127.0.0.1:4010/openverse
# Bezahlen für Plus (lib/zahlung-stripe.ts): Stripe antwortet mock.js unter /stripe/v1 (p168). STRIPE_API_BASIS wirkt nur
# mit einem Testschlüssel (sk_test_…). Der Schalter „bezahlen“ bleibt per Vorgabe aus – sichtbar wird nichts (p150).
export STRIPE_SECRET_KEY=sk_test_nur_e2e
export STRIPE_PREIS_PLUS=price_test_plus
export STRIPE_WEBHOOK_SECRET=whsec_nur_e2e
export STRIPE_API_BASIS=http://127.0.0.1:4010/stripe/v1
export UPLOAD_ORDNER=$REPO/uploads
# eigene kleine Test-Inhalte statt des Ordners inhalte/ (tests/e2e/basis/inhalte/README.md)
export INHALTE_ORDNER=$HIER/basis/inhalte
export NEXT_TELEMETRY_DISABLED=1
# Pflicht-2FA für große Admin-Aktionen (lib/grosse-aktion.ts): im Test nur für Admins, die schon Zwei-Faktor haben –
# die Test-Admins der Grunddaten haben keinen, p166 richtet einen ein und prüft die Bestätigung
export ADMIN_2FA_PFLICHT=nur-mit-faktor
# KI-Stapel (Batch) im Test nach 3 Sekunden statt 2 Minuten nachsehen
export KI_STAPEL_PAUSE_MS=3000

mkdir -p "$HIER/logs" "$HIER/shots"
LOGS=$HIER/logs

if [ $FRISCH = 1 ]; then
  echo "Testdatenbank und uploads/ auf die Grunddaten zurücksetzen …"
  psql "$TEST_DATABASE_URL" -qc "drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;" >/dev/null || exit 1
  npm run -s db:migrate || exit 1
  psql "$TEST_DATABASE_URL" -q -v ON_ERROR_STOP=1 -f "$HIER/basis/daten.sql" >/dev/null || exit 1
  # Die Grunddaten stammen vom 23.11.2026. Prüfungstermine mit dem heutigen Tag mitschieben (Wiener Zeit, wie die App),
  # sonst liegen „kommende“ Prüfungen irgendwann in der Vergangenheit und Tests wie p39/p50 werden mit dem Kalender rot.
  psql "$TEST_DATABASE_URL" -q -v ON_ERROR_STOP=1 -c \
    "update pruefung set datum = datum + ((now() at time zone 'Europe/Vienna')::date - date '2026-11-23')" >/dev/null || exit 1
  # das Sprachmodell der Bedeutungssuche (uploads/.modelle, ~130 MB) bleibt – sonst jedes Mal neu herunterladen
  find "$REPO/uploads" -mindepth 1 -maxdepth 1 ! -name .modelle -exec rm -rf {} + 2>/dev/null || true
  mkdir -p "$REPO/uploads"
  cp -r "$HIER/basis/uploads/." "$REPO/uploads/"
fi

# neue Migrationen auch ohne --frisch einspielen (ohne Änderungen sofort fertig)
npm run -s db:migrate > "$LOGS/migrate.log" 2>&1 || { echo "MIGRATION-FEHLER (tests/e2e/logs/migrate.log)"; tail -20 "$LOGS/migrate.log"; exit 1; }

# Test-Server starten (alte vorher beenden)
for d in mock eleven smtp; do pkill -f "node .*$d\.js" 2>/dev/null; done
for port in 4010 4011 2525 3000; do fuser -k -n tcp $port >/dev/null 2>&1; done
sleep 1
node "$HIER/mock.js" > "$LOGS/mock.log" 2>&1 &
node "$HIER/eleven.js" > "$LOGS/eleven-server.log" 2>&1 &
node "$HIER/smtp.js" > "$LOGS/smtp-server.log" 2>&1 &

if [ $BAUEN = 1 ]; then
  echo "App bauen …"
  npm run -s build > "$LOGS/build.log" 2>&1 || { echo "BUILD-FEHLER (tests/e2e/logs/build.log)"; tail -30 "$LOGS/build.log"; exit 1; }
fi

starten() {
  pkill -f "next start -p 3000" 2>/dev/null; pkill -f next-server 2>/dev/null; sleep 2
  npx next start -p 3000 > "$HIER/server.log" 2>&1 &
  for _ in $(seq 1 60); do curl -s -o /dev/null http://localhost:3000/login && return 0; sleep 1; done
  echo "Server startet nicht:"; tail -30 "$HIER/server.log"; exit 1
}
starten

FEHLER=()
lauf() {
  local n=$1
  psql "$TEST_DATABASE_URL" -qc "delete from rate_limit; delete from login_fehlversuch" >/dev/null 2>&1
  local start=$SECONDS
  timeout 900 node "$HIER/p$n.js" > "$LOGS/p$n.log" 2>&1
  local code=$?
  local zeile
  zeile=$(tail -1 "$LOGS/p$n.log")
  printf 'p%-3s %-36s %4ss\n' "$n" "$zeile" "$((SECONDS - start))"
  # rot, wenn der Test abbricht, mit Fehler endet ODER in der letzten Zeile „… N fehlgeschlagen“ (N > 0) steht
  if ! [[ $zeile =~ ^[0-9]+\ ok,\ 0\ fehlgeschlagen$ ]]; then code=1; fi
  if [ $code != 0 ]; then
    FEHLER+=("p$n")
    grep "✗\|ABBRUCH" "$LOGS/p$n.log" | head -8 | sed 's/^/      /'
    # in der CI sind die Log-Dateien nur als Artefakt da – die wichtigsten Zeilen gleich hier zeigen
    if [ -n "${CI:-}" ]; then
      echo "      --- letzte Zeilen p$n.log ---"; tail -25 "$LOGS/p$n.log" | sed 's/^/      /'
      echo "      --- Fehler im Server-Log ---"; grep -iE "error|fehler|unhandled" "$HIER/server.log" | tail -15 | cut -c1-300 | sed 's/^/      /'
    fi
  fi
}

# p27 (Server-Neustart-Verhalten) läuft am Ende auf frisch gestartetem Server
SPAETER=0
for n in "${NUMMERN[@]}"; do
  if [ "$n" = 27 ] && [ ${#NUMMERN[@]} -gt 1 ]; then SPAETER=1; continue; fi
  lauf "$n"
done
if [ $SPAETER = 1 ]; then starten; lauf 27; fi

pkill -f "next start -p 3000" 2>/dev/null; pkill -f next-server 2>/dev/null
pkill -f "$HIER/mock.js" 2>/dev/null; pkill -f "$HIER/eleven.js" 2>/dev/null; pkill -f "$HIER/smtp.js" 2>/dev/null

if [ ${#FEHLER[@]} -gt 0 ]; then
  echo "FEHLGESCHLAGEN: ${FEHLER[*]} (Logs in tests/e2e/logs/)"
  exit 1
fi
echo "Alle Tests grün."
