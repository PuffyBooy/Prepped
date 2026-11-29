#!/usr/bin/env bash
# =====================================================================
# schluessel-wechseln.sh – neuer Hauptschlüssel (BETTER_AUTH_SECRET in der .env).
#
# Wann? Wenn der Verdacht besteht, dass jemand die .env oder ein Server-Backup samt .env gesehen hat –
# oder einfach einmal im Jahr. Angestoßen im Admin-Panel (Einstellungen → Sicherheit), server-pflege.sh startet es.
# Von Hand geht auch:  bash scripts/schluessel-wechseln.sh
#
# Was passiert:
#   1. Datenbank sichern (scripts/backup.sh)
#   2. App kurz anhalten (die Seite ist etwa eine halbe Minute weg) – so schreibt niemand mit dem alten Schlüssel weiter
#   3. alles Verschlüsselte in der Datenbank umschlüsseln (eine Transaktion: klappt es nicht, bleibt alles beim Alten)
#   4. neuen Schlüssel in die .env, App mit dem neuen Schlüssel starten
#   5. Alle sind danach abgemeldet und melden sich einfach neu an. Passwörter bleiben gleich, Zwei-Faktor auch.
#
# Der alte Schlüssel bleibt in backups/.schluessel-alt-<Zeit> (nur root lesbar): Den braucht nur, wer später ein
# Backup von VOR dem Wechsel einspielt – sonst sind darin die Einstellungen (KI-Key, Mail-Passwort) nicht lesbar.
# Ergebnis für das Admin-Panel: backups/.schluessel-status
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT" || exit 1
[[ -f .env ]] || { echo "Keine .env – erst scripts/install.sh"; exit 1; }
# NEU_NAME: Zwischen-Container von deploy.sh dieser Installation (scripts/installation.sh)
. scripts/installation.sh
mkdir -p backups
STATUS=backups/.schluessel-status
START=$(date +%s)

merken() { # ok text
  printf 'ZEIT=%s\nOK=%s\nDAUER=%s\nTEXT=%s\n' "$(date -Is)" "$1" "$(( $(date +%s) - START ))" "$(printf '%s' "$2" | tr -d '\n\r' | cut -c1-300)" >"$STATUS"
  echo "$2"
}

exec 8>backups/.schluessel.lock
flock -n 8 || { echo "Ein Schlüsselwechsel läuft schon."; exit 0; }

ALT="$(grep -E '^BETTER_AUTH_SECRET=' .env | head -1 | cut -d= -f2-)"
[[ -n $ALT ]] || { merken 0 "In der .env steht kein BETTER_AUTH_SECRET."; exit 1; }
NEU="$(openssl rand -hex 32)"

echo "==> 1/4 Datenbank sichern"
if ! bash scripts/backup.sh >>backups/backup.log 2>&1; then
  merken 0 "Die Sicherung vorher ist fehlgeschlagen – nichts geändert (siehe backups/backup.log)."
  exit 1
fi

echo "==> 2/4 App anhalten"
docker compose stop app worker >/dev/null 2>&1
docker rm -f "$NEU_NAME" >/dev/null 2>&1 || true

echo "==> 3/4 Umschlüsseln"
# Schlüssel über stdin, nicht als Argument oder Umgebungsvariable (sonst stünden sie in Prozesslisten)
if ! ERGEBNIS="$(printf '%s\n%s\n' "$ALT" "$NEU" | docker compose run --rm -T --no-deps app npx tsx scripts/schluessel-wechseln.ts 2>&1)"; then
  docker compose up -d --no-deps app worker >/dev/null 2>&1
  merken 0 "Umschlüsseln fehlgeschlagen – alles beim Alten, die App läuft mit dem bisherigen Schlüssel. $(printf '%s' "$ERGEBNIS" | grep -E 'FEHLER|Error' | head -2 | tr '\n' ' ')"
  exit 1
fi
echo "$ERGEBNIS"

echo "==> 4/4 Neuen Schlüssel eintragen und App starten"
ALT_DATEI="backups/.schluessel-alt-$(date '+%Y-%m-%d_%H%M%S')"
( umask 077; printf 'BETTER_AUTH_SECRET=%s\n' "$ALT" >"$ALT_DATEI" )
# .env ersetzen, Rechte behalten
cp -p .env .env.schluessel-neu
sed -i "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=${NEU}|" .env.schluessel-neu
mv .env.schluessel-neu .env
docker compose up -d --no-deps app worker >/dev/null 2>&1
for _ in $(seq 1 60); do
  docker compose exec -T app node -e "fetch('http://127.0.0.1:3000/api/gesund').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))" >/dev/null 2>&1 && break
  sleep 2
done
ANZAHL="$(printf '%s' "$ERGEBNIS" | sed -n 's/^UMGESCHLUESSELT=//p')"
NICHT="$(printf '%s' "$ERGEBNIS" | sed -n 's/^NICHT_LESBAR=//p')"
TEXT="Neuer Schlüssel aktiv: ${ANZAHL:-0} Werte umgeschlüsselt, alle abgemeldet."
[[ ${NICHT:-0} != 0 ]] && TEXT+=" ${NICHT} Werte waren schon vorher nicht lesbar und blieben, wie sie waren."
merken 1 "$TEXT"
