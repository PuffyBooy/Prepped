#!/usr/bin/env bash
# =====================================================================
# backup-abholen.sh – läuft auf deinem HEIMSERVER (nicht auf dem Webserver!)
# und holt jede Nacht die Backups vom Webserver ab. So liegt immer eine Kopie
# woanders, und zu Hause muss kein Port offen sein (der Heimserver holt, er wird nicht angerufen).
#
# Einmal einrichten (auf dem Heimserver):
#   1. SSH-Schlüssel ohne Passwort für die Abholung:
#        ssh-keygen -t ed25519 -f ~/.ssh/prepped-backup -N ""
#        ssh-copy-id -i ~/.ssh/prepped-backup.pub BENUTZER@WEBSERVER
#   2. Testlauf:
#        WEBSERVER=BENUTZER@WEBSERVER ./backup-abholen.sh
#   3. Jede Nacht um 4:15 Uhr (crontab -e):
#        15 4 * * * WEBSERVER=BENUTZER@WEBSERVER /pfad/zu/backup-abholen.sh >> ~/prepped-backup.log 2>&1
#
# Einstellungen (Umgebungsvariablen):
#   WEBSERVER       z. B. ubuntu@203.0.113.10                 (Pflicht)
#   QUELLE          Backup-Ordner am Webserver                (Standard: ~/SacreLernen/backups/)
#   ZIEL            Ordner auf dem Heimserver                 (Standard: ~/prepped-backups)
#   PRAEFIX         Name der Installation                     (Standard: sacrelernen; neues Prepped: prepped)
#   AUFHEBEN_TAGE   so lange bleiben Kopien zu Hause liegen    (Standard: 60)
#
# Platzbedarf: für eine Schule meist unter 20 GB (Datenbank klein, Mitschriften wenige GB).
# =====================================================================
set -euo pipefail

: "${WEBSERVER:?Bitte WEBSERVER=benutzer@server setzen}"
QUELLE="${QUELLE:-SacreLernen/backups/}"
# Präfix der Backup-Dateien: sacrelernen (~/SacreLernen) bzw. der Name der Installation (z. B. prepped für ~/Prepped,
# dann auch QUELLE=Prepped/backups/ und einen eigenen ZIEL-Ordner nehmen)
PRAEFIX="${PRAEFIX:-sacrelernen}"
if [[ $PRAEFIX == sacrelernen ]]; then DATEIEN_PRAEFIX=mitschriften; else DATEIEN_PRAEFIX="$PRAEFIX-mitschriften"; fi
ZIEL="${ZIEL:-$HOME/prepped-backups}"
AUFHEBEN_TAGE="${AUFHEBEN_TAGE:-60}"
SCHLUESSEL="${SCHLUESSEL:-$HOME/.ssh/prepped-backup}"

mkdir -p "$ZIEL"
chmod 700 "$ZIEL"
echo "[$(date '+%F %T')] Hole Backups von $WEBSERVER:$QUELLE → $ZIEL"

SSH_OPTIONEN=(-o BatchMode=yes -o StrictHostKeyChecking=accept-new)
[[ -f "$SCHLUESSEL" ]] && SSH_OPTIONEN+=(-i "$SCHLUESSEL")

# Nur neue Dateien holen; was am Webserver schon gelöscht wurde, bleibt hier noch AUFHEBEN_TAGE liegen.
rsync -a --partial --ignore-existing -e "ssh ${SSH_OPTIONEN[*]}" \
  --include="$PRAEFIX-[0-9]*.dump" --include="$DATEIEN_PRAEFIX-[0-9]*.tar.gz" --exclude='*' \
  "$WEBSERVER:$QUELLE" "$ZIEL/"

# Alte Kopien zu Hause aufräumen
find "$ZIEL" -type f \( -name "$PRAEFIX-[0-9]*.dump" -o -name "$DATEIEN_PRAEFIX-[0-9]*.tar.gz" \) -mtime +"$AUFHEBEN_TAGE" -print -delete \
  | sed 's/^/Gelöscht (älter als '"$AUFHEBEN_TAGE"' Tage): /'

NEUESTES=$(ls -1t "$ZIEL/$PRAEFIX"-[0-9]*.dump 2>/dev/null | head -1 || true)
if [[ -z "$NEUESTES" ]]; then
  echo "WARNUNG: Noch kein Datenbank-Backup angekommen. Läuft backup.sh am Webserver?"
  exit 1
fi
ALTER_STUNDEN=$(( ( $(date +%s) - $(stat -c %Y "$NEUESTES") ) / 3600 ))
echo "Neuestes Backup: $(basename "$NEUESTES") (vor $ALTER_STUNDEN Stunden), Platz belegt: $(du -sh "$ZIEL" | cut -f1)"
if (( ALTER_STUNDEN > 48 )); then
  echo "WARNUNG: Das neueste Backup ist älter als 2 Tage!"
  exit 1
fi
