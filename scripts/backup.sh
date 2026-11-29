#!/usr/bin/env bash
# =====================================================================
# backup.sh – sichert die Datenbank in den Ordner backups/.
#
#   bash scripts/backup.sh
#
# - Erstellt eine Datei wie backups/sacrelernen-2026-11-05_030000.dump (pg_dump, komprimiert)
# - und dazu backups/mitschriften-2026-11-05_030000.tar.gz (alle hochgeladenen Dateien)
#   (Installation mit COMPOSE_PROJECT_NAME, z. B. prepped: prepped-….dump und prepped-mitschriften-….tar.gz)
# - Löscht Datenbank-Backups, die älter als 14 Tage sind
#
# Wie lange und wie oft (Admin → System → Backups → „Aufheben“, landet in backups/.backup.conf):
#   DB_TAGE   Datenbank-Backups so viele Tage aufheben (klein, Standard 14)
#   DATEIEN   Kopien der hochgeladenen Dateien hier am Server – die sind groß (Videos!):
#             auto = eine; keine, wenn die verschlüsselte Sicherung auf dem zweiten Server läuft
#                    (die hat schon alle Dateien, nur Änderungen) · 0 · 1 · 3
#   Vor dem Einpacken wird geprüft, ob genug Platz frei ist; sonst wird zuerst die alte Kopie gelöscht.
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
# Präfix der Dateien dieser Installation (scripts/installation.sh): ~/SacreLernen sacrelernen-/mitschriften-,
# eine Installation mit COMPOSE_PROJECT_NAME=prepped prepped-/prepped-mitschriften-
. scripts/installation.sh

ORDNER="$PROJEKT/backups"
mkdir -p "$ORDNER"
chmod 700 "$ORDNER"

# Einstellungen aus dem Admin-Panel (fehlt die Datei: Standard)
conf() { grep -E "^$1=" "$ORDNER/.backup.conf" 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r ' || true; }
AUFBEWAHRUNG_TAGE="$(conf DB_TAGE)"
[[ $AUFBEWAHRUNG_TAGE =~ ^[0-9]{1,3}$ ]] && ((AUFBEWAHRUNG_TAGE >= 1)) || AUFBEWAHRUNG_TAGE=14
DATEIEN="$(conf DATEIEN)"
[[ $DATEIEN =~ ^(auto|0|1|3)$ ]] || DATEIEN=auto

# Datenbank-Name und -Benutzer aus der .env lesen
POSTGRES_USER="$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || true)"
POSTGRES_DB="$(grep -E '^POSTGRES_DB=' .env | cut -d= -f2- || true)"
POSTGRES_USER="${POSTGRES_USER:-sacrelernen}"
POSTGRES_DB="${POSTGRES_DB:-sacrelernen}"

STEMPEL="$(date '+%Y-%m-%d_%H%M%S')"
DATEI="$ORDNER/$BACKUP_PRAEFIX-$STEMPEL.dump"
TEMP="$DATEI.unfertig"

echo "[$(date '+%F %T')] Backup startet → $DATEI"
# --format=custom: komprimiert, und restore.sh kann es wieder einspielen
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom > "$TEMP"
mv "$TEMP" "$DATEI"
chmod 600 "$DATEI"
echo "[$(date '+%F %T')] Fertig ($(du -h "$DATEI" | cut -f1))"

# ---------- Hochgeladene Dateien (Ordner /app/uploads im App-Container) ----------
# Läuft die verschlüsselte Sicherung auf dem zweiten Server (scripts/backup-ziel.sh, restic: stündlich, nur Änderungen)?
zweiter_server_ok() {
  local z="$ORDNER/.ziel-status" c="$ORDNER/.ziel.conf" zeit fehler
  grep -qx 'AKTIV=1' "$c" 2>/dev/null || return 1
  grep -qx 'RESTIC=0' "$c" 2>/dev/null && return 1
  zeit="$(grep -E '^RESTIC_ZEIT=' "$z" 2>/dev/null | head -1 | cut -d= -f2-)"
  fehler="$(grep -E '^RESTIC_FEHLER=' "$z" 2>/dev/null | head -1 | cut -d= -f2-)"
  [[ -n $zeit && -z $fehler ]] || return 1
  # zuletzt erfolgreich vor höchstens 2 Tagen
  (( $(date +%s) - $(date -d "$zeit" +%s 2>/dev/null || echo 0) < 2 * 86400 ))
}
KOPIEN="$DATEIEN"
if [[ $DATEIEN == auto ]]; then
  if zweiter_server_ok; then KOPIEN=0; else KOPIEN=1; fi
fi
FEHLER_DATEIEN=""
alte_kopien() { backups_dateien "$ORDNER"; }

if [[ $KOPIEN == 0 ]]; then
  alte_kopien | xargs -r rm -f --
  if [[ $DATEIEN == auto ]]; then
    echo "[$(date '+%F %T')] Dateien: keine Kopie hier – die verschlüsselte Sicherung auf dem zweiten Server hat sie"
  else
    echo "[$(date '+%F %T')] Dateien: keine Kopie hier (so eingestellt)"
  fi
elif docker compose exec -T app sh -c 'test -d /app/uploads' 2>/dev/null; then
  # Wie viel kommt ins Archiv? Videos lassen sich kaum packen – also etwa so viel wie die Dateien selbst.
  BRAUCHT_KB="$(docker compose exec -T app du -sk --exclude=.backup-download --exclude=.modelle --exclude=.teile /app/uploads 2>/dev/null | awk '{print $1}' | tail -1 || true)"
  [[ $BRAUCHT_KB =~ ^[0-9]+$ ]] || BRAUCHT_KB=0
  frei_kb() { df -Pk "$ORDNER" | awk 'NR==2 {print $4}'; }
  RESERVE_KB=$((1024 * 1024)) # 1 GB bleibt immer frei (Datenbank, Logs, Updates)
  # Reicht der Platz nicht, zuerst die ältesten Kopien weg (lieber kurz keine lokale Kopie als eine volle Platte) –
  # aber nur, wenn es danach auch reicht; sonst bleibt die alte Kopie (besser als gar keine)
  ALT_KB="$(alte_kopien | xargs -r du -ck 2>/dev/null | awk 'END {print $1+0}')"
  ALT_KB="${ALT_KB:-0}"
  while (( $(frei_kb) < BRAUCHT_KB + RESERVE_KB && $(frei_kb) + ALT_KB >= BRAUCHT_KB + RESERVE_KB )) && [[ -n "$(alte_kopien)" ]]; do
    ALT="$(alte_kopien | tail -1)"
    rm -f -- "$ALT"
    echo "[$(date '+%F %T')] Zu wenig Platz – alte Kopie gelöscht: $(basename "$ALT")"
  done
  if (( $(frei_kb) < BRAUCHT_KB + RESERVE_KB )); then
    FEHLER_DATEIEN="Zu wenig Platz für die Kopie der Dateien: braucht etwa $((BRAUCHT_KB / 1024)) MB, frei sind $(( $(frei_kb) / 1024 )) MB (1 GB bleibt als Reserve). Die Datenbank ist gesichert, die bisherige Kopie der Dateien bleibt."
    echo "[$(date '+%F %T')] $FEHLER_DATEIEN"
  else
    UPLOADS="$ORDNER/$DATEIEN_PRAEFIX-$STEMPEL.tar.gz"
    # gzip -1: Videos und Bilder sind schon gepackt – stärker packen kostet nur Rechenzeit
    if docker compose exec -T app tar -C /app/uploads --exclude=./.backup-download --exclude=./.modelle --exclude=./.teile -cf - . | gzip -1 > "$UPLOADS.unfertig"; then
      mv "$UPLOADS.unfertig" "$UPLOADS"
      chmod 600 "$UPLOADS"
      echo "[$(date '+%F %T')] Dateien gesichert → $UPLOADS ($(du -h "$UPLOADS" | cut -f1))"
      # nur die neuesten $KOPIEN behalten
      alte_kopien | tail -n +$((KOPIEN + 1)) | while read -r f; do rm -f -- "$f"; echo "Gelöscht (nur $KOPIEN Kopie(n) der Dateien): $(basename "$f")"; done
    else
      rm -f -- "$UPLOADS.unfertig"
      FEHLER_DATEIEN="Kopie der Dateien fehlgeschlagen. Die Datenbank ist gesichert."
      echo "[$(date '+%F %T')] $FEHLER_DATEIEN"
    fi
  fi
fi

# Alte Datenbank-Backups löschen
find "$ORDNER" -name "$BACKUP_PRAEFIX-[0-9]*.dump" -type f -mtime +"$AUFBEWAHRUNG_TAGE" -print -delete | sed "s/^/Gelöscht (älter als $AUFBEWAHRUNG_TAGE Tage): /"
[[ -z $FEHLER_DATEIEN ]] || exit 1
