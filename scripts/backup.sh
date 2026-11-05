#!/usr/bin/env bash
# =====================================================================
# backup.sh – sichert die Datenbank in den Ordner backups/.
#
#   bash scripts/backup.sh
#
# - Erstellt eine Datei wie backups/sacrelernen-2026-11-05_0300.dump (pg_dump, komprimiert)
# - Löscht Backups, die älter als 14 Tage sind
#
# Gesichert wird nur die Datenbank (Accounts, Einstellungen, Statistik).
# Die Lerninhalte liegen ja im Git und brauchen kein Backup hier.
#
# TÄGLICH AUTOMATISCH (cron), z. B. jede Nacht um 3:00 Uhr:
#   1. crontab -e
#   2. diese Zeile ganz unten einfügen (Pfad anpassen!):
#      0 3 * * * cd /home/DEINNAME/SacreLernen && bash scripts/backup.sh >> backups/backup.log 2>&1
#   3. speichern. Prüfen mit: crontab -l
#
# Tipp: Kopiere ab und zu ein Backup auf einen anderen Computer, z. B. mit
#   scp DEINNAME@server:SacreLernen/backups/<datei>.dump .
# Wenn der Server kaputtgeht, sind sonst auch die Backups weg.
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

AUFBEWAHRUNG_TAGE=14
ORDNER="$PROJEKT/backups"
mkdir -p "$ORDNER"
chmod 700 "$ORDNER"

# Datenbank-Name und -Benutzer aus der .env lesen
POSTGRES_USER="$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || true)"
POSTGRES_DB="$(grep -E '^POSTGRES_DB=' .env | cut -d= -f2- || true)"
POSTGRES_USER="${POSTGRES_USER:-sacrelernen}"
POSTGRES_DB="${POSTGRES_DB:-sacrelernen}"

DATEI="$ORDNER/sacrelernen-$(date '+%Y-%m-%d_%H%M').dump"
TEMP="$DATEI.unfertig"

echo "[$(date '+%F %T')] Backup startet → $DATEI"
# --format=custom: komprimiert, und restore.sh kann es wieder einspielen
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom > "$TEMP"
mv "$TEMP" "$DATEI"
chmod 600 "$DATEI"
echo "[$(date '+%F %T')] Fertig ($(du -h "$DATEI" | cut -f1))"

# Alte Backups löschen
find "$ORDNER" -name 'sacrelernen-*.dump' -type f -mtime +"$AUFBEWAHRUNG_TAGE" -print -delete | sed 's/^/Gelöscht (älter als 14 Tage): /'
