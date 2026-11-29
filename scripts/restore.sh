#!/usr/bin/env bash
# =====================================================================
# restore.sh – spielt ein Backup aus backups/ wieder ein.
#
#   bash scripts/restore.sh backups/sacrelernen-2026-11-05_030000.dump
#
# ACHTUNG: Der aktuelle Inhalt der Datenbank wird dabei durch das Backup
# ERSETZT (Accounts, Einstellungen, Statistik …), ebenso die hochgeladenen
# Mitschriften, wenn es eine passende mitschriften-*.tar.gz gibt. Vorher wird zur Sicherheit
# automatisch noch ein Backup vom jetzigen Stand gemacht.
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

if [[ $# -ne 1 || ! -f "$1" ]]; then
  echo "Benutzung: bash scripts/restore.sh backups/<datei>.dump"
  echo
  echo "Vorhandene Backups:"
  ls -1t backups/*.dump 2>/dev/null || echo "  (keine)"
  exit 1
fi
BACKUP="$1"

POSTGRES_USER="$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || true)"
POSTGRES_DB="$(grep -E '^POSTGRES_DB=' .env | cut -d= -f2- || true)"
POSTGRES_USER="${POSTGRES_USER:-sacrelernen}"
POSTGRES_DB="${POSTGRES_DB:-sacrelernen}"

echo "Backup einspielen: $BACKUP"
read -r -p "Der jetzige Datenbank-Inhalt wird ersetzt. Wirklich? Tippe JA: " antwort
if [[ "$antwort" != "JA" ]]; then
  echo "Abgebrochen."
  exit 1
fi

echo "==> Sicherheits-Backup vom jetzigen Stand"
bash scripts/backup.sh

echo "==> Webseite und Worker kurz anhalten"
docker compose stop app worker

echo "==> Backup einspielen"
# Die Rolle für Row-Level-Security gibt es auf einem frischen Server noch nicht. Ohne sie fehlen nach dem Einspielen
# die Regeln (CREATE POLICY … TO prepped_nutzer) und die App sähe in den persönlichen Tabellen nichts.
docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -q -c \
  "DO \$\$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'prepped_nutzer') THEN CREATE ROLE prepped_nutzer NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT; END IF; END \$\$;"
# --clean --if-exists: vorhandene Tabellen vorher entfernen; --no-owner: Besitzer nicht ändern
docker compose exec -T db pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner < "$BACKUP"

echo "==> Webseite und Worker wieder starten"
docker compose start app
docker compose up -d --no-deps worker

# Passende Mitschriften dazu (gleicher Zeitstempel), falls vorhanden
UPLOADS="$(dirname "$BACKUP")/$(basename "$BACKUP" .dump | sed 's/^sacrelernen-/mitschriften-/').tar.gz"
if [[ -f "$UPLOADS" ]]; then
  echo "==> Mitschriften einspielen: $UPLOADS"
  docker compose exec -T app sh -c 'find /app/uploads -mindepth 1 -delete && tar -C /app/uploads -xzf -' < "$UPLOADS"
else
  echo "(Keine passende Mitschriften-Sicherung gefunden, die hochgeladenen Dateien bleiben wie sie sind.)"
fi

echo "Fertig. Das Backup $BACKUP ist eingespielt."
