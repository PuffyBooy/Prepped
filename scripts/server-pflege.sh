#!/usr/bin/env bash
# =====================================================================
# server-pflege.sh – läuft automatisch bei jedem auto-update.sh (alle 2 Minuten).
#
#   1. Backup, wenn eines fällig ist:
#      - jede Nacht zwischen 2 und 5 Uhr (österreichische Zeit), wenn das letzte älter als 20 Stunden ist,
#      - sofort, wenn es seit 48 Stunden keines gab (z. B. gleich nach der Einrichtung),
#      - sofort, wenn du es im Admin-Panel angefordert hast (Admin → System → „Backup jetzt“).
#   2. Schreibt den Zustand des Servers für die Seite Admin → System
#      (Version, Festplatte, Arbeitsspeicher, Backups) in den App-Container.
#
# Von Hand ausführen geht auch:  bash scripts/server-pflege.sh
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT" || exit 0
[[ -f .env ]] || exit 0

# Läuft die App überhaupt? Sonst gibt es nichts zu tun.
docker compose ps --status running -q app 2>/dev/null | grep -q . || exit 0
im_app() { docker compose exec -T app sh -c "$1" 2>/dev/null; }
json() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr -d '\n\r\t'; }

mkdir -p backups

# ---------- 1. Backup ----------
ANGEFORDERT=0
if im_app 'test -f /app/uploads/.backup-auftrag'; then
  ANGEFORDERT=1
  im_app 'rm -f /app/uploads/.backup-auftrag'
fi
LETZTES="$(ls -1t backups/sacrelernen-*.dump 2>/dev/null | head -1 || true)"
ALTER_STD=9999
if [[ -n "$LETZTES" ]]; then ALTER_STD=$(( ($(date +%s) - $(stat -c %Y "$LETZTES")) / 3600 )); fi
STUNDE=$((10#$(TZ=Europe/Vienna date +%H)))
BACKUP_FEHLER=""
if [[ $ANGEFORDERT == 1 ]] || { [[ $ALTER_STD -ge 20 ]] && [[ $STUNDE -ge 2 && $STUNDE -lt 5 ]]; } || [[ $ALTER_STD -ge 48 ]]; then
  if ! bash scripts/backup.sh >>backups/backup.log 2>&1; then
    BACKUP_FEHLER="Backup fehlgeschlagen: $(tail -n 3 backups/backup.log 2>/dev/null | tr '\n' ' ')"
  fi
  LETZTES="$(ls -1t backups/sacrelernen-*.dump 2>/dev/null | head -1 || true)"
fi

# ---------- 2. Zustand melden ----------
ANZAHL="$(ls -1 backups/sacrelernen-*.dump 2>/dev/null | wc -l | tr -d ' ')"
LETZTES_ZEIT=""; DB_GROESSE=0; UPLOADS_GROESSE=0
if [[ -n "$LETZTES" ]]; then
  LETZTES_ZEIT="$(date -Is -r "$LETZTES")"
  DB_GROESSE="$(stat -c %s "$LETZTES")"
  U="${LETZTES/sacrelernen-/mitschriften-}"; U="${U%.dump}.tar.gz"
  [[ -f "$U" ]] && UPLOADS_GROESSE="$(stat -c %s "$U")"
fi
read -r PLATTE_GESAMT PLATTE_FREI < <(df -B1 --output=size,avail "$PROJEKT" | tail -1)
read -r RAM_GESAMT RAM_FREI < <(free -b | awk '/^Mem:/ {print $2, $7}')
SWAP_GESAMT="$(free -b | awk '/^Swap:/ {print $2}')"
UPDATE_FEHLER=""; [[ -f .auto-update-fehlgeschlagen ]] && UPDATE_FEHLER="$(head -c 12 .auto-update-fehlgeschlagen)"

STATUS="{\"zeit\":\"$(date -Is)\",\
\"commit\":\"$(git rev-parse --short HEAD 2>/dev/null)\",\
\"commitZeit\":\"$(git log -1 --format=%cI 2>/dev/null)\",\
\"commitText\":\"$(json "$(git log -1 --format=%s 2>/dev/null)")\",\
\"updateFehler\":\"$(json "$UPDATE_FEHLER")\",\
\"backupAnzahl\":${ANZAHL:-0},\
\"backupLetztes\":\"$LETZTES_ZEIT\",\
\"backupDbGroesse\":${DB_GROESSE:-0},\
\"backupUploadsGroesse\":${UPLOADS_GROESSE:-0},\
\"backupFehler\":\"$(json "$BACKUP_FEHLER")\",\
\"platteGesamt\":${PLATTE_GESAMT:-0},\
\"platteFrei\":${PLATTE_FREI:-0},\
\"ramGesamt\":${RAM_GESAMT:-0},\
\"ramFrei\":${RAM_FREI:-0},\
\"swapGesamt\":${SWAP_GESAMT:-0},\
\"betriebszeit\":\"$(json "$(uptime -p 2>/dev/null)")\"}"

printf '%s' "$STATUS" | docker compose exec -T app sh -c 'cat > /app/uploads/.server-status.json.neu && mv /app/uploads/.server-status.json.neu /app/uploads/.server-status.json' 2>/dev/null || true
exit 0
