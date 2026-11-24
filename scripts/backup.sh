#!/usr/bin/env bash
# =====================================================================
# backup.sh – sichert die Datenbank in den Ordner backups/.
#
#   bash scripts/backup.sh
#
# - Erstellt eine Datei wie backups/sacrelernen-2026-11-05_030000.dump (pg_dump, komprimiert)
# - und dazu backups/mitschriften-2026-11-05_030000.tar.gz (hochgeladene Mitschriften)
# - Löscht Backups, die älter als 14 Tage sind
#
# Gesichert werden die Datenbank (Accounts, Einstellungen, Statistik, Wünsche, Chats …)
# und die hochgeladenen Mitschriften. Die Lerninhalte liegen ja im Git.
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

STEMPEL="$(date '+%Y-%m-%d_%H%M%S')"
DATEI="$ORDNER/sacrelernen-$STEMPEL.dump"
TEMP="$DATEI.unfertig"

echo "[$(date '+%F %T')] Backup startet → $DATEI"
# --format=custom: komprimiert, und restore.sh kann es wieder einspielen
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom > "$TEMP"
mv "$TEMP" "$DATEI"
chmod 600 "$DATEI"
echo "[$(date '+%F %T')] Fertig ($(du -h "$DATEI" | cut -f1))"

# Hochgeladene Mitschriften (Ordner /app/uploads im App-Container)
UPLOADS="$ORDNER/mitschriften-$STEMPEL.tar.gz"
if docker compose exec -T app sh -c 'test -d /app/uploads' 2>/dev/null; then
  docker compose exec -T app tar -C /app/uploads --exclude=./.backup-download --exclude=./.modelle -czf - . > "$UPLOADS.unfertig"
  mv "$UPLOADS.unfertig" "$UPLOADS"
  chmod 600 "$UPLOADS"
  echo "[$(date '+%F %T')] Mitschriften gesichert → $UPLOADS ($(du -h "$UPLOADS" | cut -f1))"
fi

# Alte Backups löschen
find "$ORDNER" \( -name 'sacrelernen-*.dump' -o -name 'mitschriften-*.tar.gz' \) -type f -mtime +"$AUFBEWAHRUNG_TAGE" -print -delete | sed 's/^/Gelöscht (älter als 14 Tage): /'
