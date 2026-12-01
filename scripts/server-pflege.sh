#!/usr/bin/env bash
# =====================================================================
# server-pflege.sh – läuft automatisch bei jedem auto-update.sh (alle 2 Minuten).
#
#   1. Backup, wenn eines fällig ist:
#      - jede Nacht zwischen 2 und 5 Uhr (österreichische Zeit), wenn das letzte älter als 20 Stunden ist,
#      - sofort, wenn es seit 48 Stunden keines gab (z. B. gleich nach der Einrichtung),
#      - sofort, wenn du es im Admin-Panel angefordert hast (Admin → System → „Backup jetzt“).
#      - „Backup herunterladen“: legt danach die Datenbank-Sicherung zum Herunterladen in den App-Container (24 Std.).
#      - Backup auf einen zweiten Server: startet scripts/backup-ziel.sh im Hintergrund (Einstellungen im Admin-Panel).
#      - lückenlose Sicherung (scripts/sicherung.sh): nach dem Backup eine Grundsicherung, danach im Hintergrund
#        der Wiederherstellungstest; „Zurück auf einen Zeitpunkt“ aus dem Admin-Panel.
#   2. Schreibt den Zustand des Servers für die Seite Admin → System
#      (Version, Festplatte, Arbeitsspeicher, Backups) in den App-Container.
#
# Von Hand ausführen geht auch:  bash scripts/server-pflege.sh
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT" || exit 0
[[ -f .env ]] || exit 0
# Namen dieser Installation: BILD, Backup-Präfixe (scripts/installation.sh)
. scripts/installation.sh

# Läuft die App überhaupt? Sonst gibt es nichts zu tun.
docker compose ps --status running -q app 2>/dev/null | grep -q . || exit 0
im_app() { docker compose exec -T app sh -c "$1" 2>/dev/null; }
json() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr -d '\n\r\t'; }

mkdir -p backups

# ---------- 1. Backup ----------
# Wie lange / wie oft aufheben (Admin → System → Backups → „Aufheben“) – liest scripts/backup.sh
if im_app 'cat /app/uploads/.backup.conf' >backups/.backup.conf.neu 2>/dev/null; then mv backups/.backup.conf.neu backups/.backup.conf; else rm -f backups/.backup.conf.neu; fi
ANGEFORDERT=0
if im_app 'test -f /app/uploads/.backup-auftrag'; then
  ANGEFORDERT=1
  im_app 'rm -f /app/uploads/.backup-auftrag'
fi
# „Backup herunterladen“ im Admin: frisches Backup machen und die Datenbank-Datei in den App-Container legen
DOWNLOAD=0
if im_app 'test -f /app/uploads/.backup-download-auftrag'; then
  DOWNLOAD=1
  ANGEFORDERT=1
  im_app 'rm -f /app/uploads/.backup-download-auftrag'
fi
LETZTES="$(backups_db | head -1)"
ALTER_STD=9999
if [[ -n "$LETZTES" ]]; then ALTER_STD=$(( ($(date +%s) - $(stat -c %Y "$LETZTES")) / 3600 )); fi
STUNDE=$((10#$(TZ=Europe/Vienna date +%H)))
BACKUP_FEHLER=""
if [[ $ANGEFORDERT == 1 ]] || { [[ $ALTER_STD -ge 20 ]] && [[ $STUNDE -ge 2 && $STUNDE -lt 5 ]]; } || [[ $ALTER_STD -ge 48 ]]; then
  if ! bash scripts/backup.sh >>backups/backup.log 2>&1; then
    BACKUP_FEHLER="Backup fehlgeschlagen: $(tail -n 3 backups/backup.log 2>/dev/null | tr '\n' ' ')"
  fi
  LETZTES="$(backups_db | head -1)"
fi

# ---------- 1a. Lückenlose Sicherung (Grundsicherung + Änderungs-Archiv) ----------
LETZTE_GRUND="$(ls -1t backups/grund-*.tar.gz 2>/dev/null | head -1 || true)"
GRUND_STD=9999
if [[ -n "$LETZTE_GRUND" ]]; then GRUND_STD=$(( ($(date +%s) - $(stat -c %Y "$LETZTE_GRUND")) / 3600 )); fi
if [[ $ANGEFORDERT == 1 ]] || { [[ $GRUND_STD -ge 20 ]] && [[ $STUNDE -ge 2 && $STUNDE -lt 5 ]]; } || [[ $GRUND_STD -ge 30 ]]; then
  if bash scripts/sicherung.sh grund >>backups/backup.log 2>&1; then
    bash scripts/sicherung.sh aufraeumen >>backups/backup.log 2>&1 || true
    # Wiederherstellungstest im Hintergrund (dauert ein paar Minuten) – ohne die Sperre von auto-update.sh (fd 9)
    ( exec 9>&-; setsid nohup flock -n backups/.test.lock bash scripts/sicherung.sh test >>backups/backup.log 2>&1 </dev/null & )
  fi
fi
# „Zurück auf einen Zeitpunkt“ (Admin → Zustand & Backup): Zeitpunkt steht in der Auftrags-Datei
if im_app 'test -f /app/uploads/.zurueck-auftrag'; then
  ZURUECK="$(im_app 'cat /app/uploads/.zurueck-auftrag' | head -c 40 | tr -d '\n\r')"
  im_app 'rm -f /app/uploads/.zurueck-auftrag'
  bash scripts/sicherung.sh zurueck "$ZURUECK" >>backups/backup.log 2>&1 || true
fi
# ---------- Updates (Admin → Einstellungen → Updates) ----------
if im_app 'cat /app/uploads/.update.conf' >backups/.update.conf.neu; then mv backups/.update.conf.neu backups/.update.conf; else rm -f backups/.update.conf.neu; fi
if im_app 'test -f /app/uploads/.update-auftrag'; then touch backups/.update-jetzt; im_app 'rm -f /app/uploads/.update-auftrag'; fi
if im_app 'test -f /app/uploads/.update-zurueck-auftrag'; then touch backups/.update-zurueck-jetzt; im_app 'rm -f /app/uploads/.update-zurueck-auftrag'; fi
us() { grep -E "^$1=" backups/.update-status 2>/dev/null | head -1 | cut -d= -f2-; }
UPDATE_NEU="["
[[ -f backups/.update-neu ]] && while IFS='|' read -r H Z T; do
  [[ -n $H ]] || continue
  [[ $UPDATE_NEU == "[" ]] || UPDATE_NEU+=","
  UPDATE_NEU+="{\"hash\":\"$(json "$H")\",\"zeit\":\"$(json "$Z")\",\"text\":\"$(json "$T")\"}"
done <backups/.update-neu
UPDATE_NEU+="]"
VORHER_BILD=false; docker image inspect "$BILD:vorher" >/dev/null 2>&1 && VORHER_BILD=true

# Testsystem (Admin → Updates): starten/löschen im Hintergrund (Bauen und Kopieren dauert).
# Arbeitet gerade schon etwas am Testsystem (z. B. nachziehen baut den Test-Zweig), bleibt der Auftrag liegen
# und kommt beim nächsten Lauf dran – statt verloren zu gehen.
if im_app 'test -f /app/uploads/.testsystem-auftrag' && flock -n backups/.testsystem.lock true; then
  T_AUFTRAG="$(im_app 'cat /app/uploads/.testsystem-auftrag' | tr -dc 'a-z-')"
  im_app 'rm -f /app/uploads/.testsystem-auftrag'
  case "$T_AUFTRAG" in
    start | start-neu | start-zweig | stopp) ( exec 9>&-; setsid nohup flock -n backups/.testsystem.lock bash scripts/testsystem.sh "$T_AUFTRAG" >>backups/testsystem.log 2>&1 </dev/null & ) ;;
  esac
fi

# „Verschlüsselte Sicherung jetzt“ (Admin): beim nächsten Lauf von backup-ziel.sh, nicht erst in einer Stunde
if im_app 'test -f /app/uploads/.restic-jetzt'; then touch backups/.restic-jetzt; im_app 'rm -f /app/uploads/.restic-jetzt'; fi

if [[ $DOWNLOAD == 1 && -n "$LETZTES" ]]; then
  NAME="$(basename "$LETZTES")"
  im_app 'mkdir -p /app/uploads/.backup-download && rm -f /app/uploads/.backup-download/*'
  docker compose exec -T app sh -c "cat > /app/uploads/.backup-download/$NAME.unfertig && mv /app/uploads/.backup-download/$NAME.unfertig /app/uploads/.backup-download/$NAME" <"$LETZTES" 2>/dev/null || true
fi

# ---------- 1b. Backup auf einen zweiten Server (per SSH, eingestellt im Admin-Panel) ----------
SCHLUESSEL=backups/.ziel_ed25519
if [[ ! -f $SCHLUESSEL ]] && command -v ssh-keygen >/dev/null; then
  ssh-keygen -q -t ed25519 -N "" -C "prepped-backup@$(hostname)" -f "$SCHLUESSEL" >/dev/null 2>&1 || true
fi
ZIEL_SCHLUESSEL=""; [[ -f $SCHLUESSEL.pub ]] && ZIEL_SCHLUESSEL="$(cat "$SCHLUESSEL.pub")"
if im_app 'cat /app/uploads/.backup-ziel.conf' >backups/.ziel.conf.neu; then mv backups/.ziel.conf.neu backups/.ziel.conf; else rm -f backups/.ziel.conf.neu backups/.ziel.conf; fi
chmod 600 backups/.ziel.conf 2>/dev/null || true
if im_app 'test -f /app/uploads/.backup-ziel-test'; then touch backups/.ziel-test-auftrag; im_app 'rm -f /app/uploads/.backup-ziel-test'; fi
if im_app 'test -f /app/uploads/.backup-ziel-neu'; then
  rm -f backups/.ziel_known_hosts backups/.ziel-fehlerzeit; touch backups/.ziel-test-auftrag; im_app 'rm -f /app/uploads/.backup-ziel-neu'
fi
if [[ -f backups/.ziel.conf && -f $SCHLUESSEL ]] && command -v ssh >/dev/null; then
  # im Hintergrund (große Dateien dauern) – und ohne die Sperre von auto-update.sh (fd 9) zu erben
  ( exec 9>&-; setsid nohup flock -n backups/.ziel.lock bash scripts/backup-ziel.sh >>backups/backup-ziel.log 2>&1 </dev/null & )
fi
zs() { grep -E "^$1=" backups/.ziel-status 2>/dev/null | head -1 | cut -d= -f2-; }

# ---------- 1c. Neuer Hauptschlüssel (Admin → Einstellungen → Sicherheit) ----------
# läuft hier direkt (nicht im Hintergrund): so kann währenddessen kein Update starten. Dauert etwa eine halbe Minute.
if im_app 'test -f /app/uploads/.schluessel-auftrag'; then
  im_app 'rm -f /app/uploads/.schluessel-auftrag'
  bash scripts/schluessel-wechseln.sh >>backups/schluessel.log 2>&1 || true
fi
ss_() { grep -E "^$1=" backups/.schluessel-status 2>/dev/null | head -1 | cut -d= -f2-; }

# Sicherheit des Servers selbst (scripts/haerten.sh) – nur, was ohne Passwort lesbar ist
F2B="fehlt"
if command -v fail2ban-client >/dev/null; then
  if systemctl is-active --quiet fail2ban 2>/dev/null; then F2B="$(fail2ban-client status 2>/dev/null | sed -n 's/.*Jail list:[[:space:]]*//p' | tr -d ' ')"; [[ -n $F2B ]] || F2B="aktiv"; else F2B="aus"; fi
fi
SSH_PW="an"
grep -qiE '^\s*PasswordAuthentication\s+no' /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf 2>/dev/null && SSH_PW="aus"
OS_UPDATES="aus"
if systemctl is-enabled --quiet unattended-upgrades 2>/dev/null || systemctl is-enabled --quiet dnf-automatic.timer 2>/dev/null; then OS_UPDATES="an"; fi
FIREWALL="aus"
if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then FIREWALL="an"
elif command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then FIREWALL="an"; fi
# wann zuletzt gewechselt (0 = noch nie; die .env selbst ändert sich auch bei anderen Gelegenheiten)
SCHLUESSEL_SEIT=0
LETZTER_WECHSEL="$(ls -1t backups/.schluessel-alt-* 2>/dev/null | head -1)"
[[ -n $LETZTER_WECHSEL ]] && SCHLUESSEL_SEIT="$(stat -c %Y "$LETZTER_WECHSEL")"

# ---------- 2. Zustand melden ----------
ANZAHL="$(backups_db | grep -c . || true)"
LETZTES_ZEIT=""; DB_GROESSE=0; UPLOADS_GROESSE=0
if [[ -n "$LETZTES" ]]; then
  LETZTES_ZEIT="$(date -Is -r "$LETZTES")"
  DB_GROESSE="$(stat -c %s "$LETZTES")"
fi
# Kopien der Dateien: die neueste (muss nicht vom selben Tag sein wie die Datenbank – siehe backup.sh)
DATEIEN_ANZAHL="$(backups_dateien | grep -c . || true)"
U="$(backups_dateien | head -1)"
[[ -n "$U" ]] && UPLOADS_GROESSE="$(stat -c %s "$U")"
# alles, was die Backups hier am Server brauchen (Datenbank, Dateien, Grundsicherungen)
BACKUP_ORDNER="$(du -sb backups 2>/dev/null | cut -f1)"
read -r PLATTE_GESAMT PLATTE_FREI < <(df -B1 --output=size,avail "$PROJEKT" | tail -1)
read -r RAM_GESAMT RAM_FREI < <(free -b | awk '/^Mem:/ {print $2, $7}')
SWAP_GESAMT="$(free -b | awk '/^Swap:/ {print $2}')"
UPDATE_FEHLER=""; [[ -f .auto-update-fehlgeschlagen ]] && UPDATE_FEHLER="$(head -c 12 .auto-update-fehlgeschlagen)"
# Warum ein neuer Stand noch nicht eingespielt ist (auto-update.sh: wartet auf die Tests auf GitHub oder sie sind rot)
uw() { grep -E "^$1=" backups/.update-wartet 2>/dev/null | head -1 | cut -d= -f2- | cut -c1-300; }

STATUS="{\"zeit\":\"$(date -Is)\",\
\"commit\":\"$(git rev-parse --short HEAD 2>/dev/null)\",\
\"commitZeit\":\"$(git log -1 --format=%cI 2>/dev/null)\",\
\"commitText\":\"$(json "$(git log -1 --format=%s 2>/dev/null)")\",\
\"updateFehler\":\"$(json "$UPDATE_FEHLER")\",\
\"updateWartet\":\"$(json "$(uw TEXT)")\",\
\"updateWartetArt\":\"$(json "$(uw ART)")\",\
\"backupAnzahl\":${ANZAHL:-0},\
\"backupLetztes\":\"$LETZTES_ZEIT\",\
\"backupDbGroesse\":${DB_GROESSE:-0},\
\"backupUploadsGroesse\":${UPLOADS_GROESSE:-0},\
\"backupDateienAnzahl\":${DATEIEN_ANZAHL:-0},\
\"backupOrdnerGroesse\":${BACKUP_ORDNER:-0},\
\"backupFehler\":\"$(json "$BACKUP_FEHLER")\",\
\"platteGesamt\":${PLATTE_GESAMT:-0},\
\"platteFrei\":${PLATTE_FREI:-0},\
\"ramGesamt\":${RAM_GESAMT:-0},\
\"ramFrei\":${RAM_FREI:-0},\
\"swapGesamt\":${SWAP_GESAMT:-0},\
\"zielSchluessel\":\"$(json "$ZIEL_SCHLUESSEL")\",\
\"zielLetztes\":\"$(json "$(zs LETZTES_ZEIT)")\",\
\"zielLetztesName\":\"$(json "$(zs LETZTES_NAME)")\",\
\"zielAnzahl\":\"$(json "$(zs ANZAHL)")\",\
\"zielFehler\":\"$(json "$(zs FEHLER)")\",\
\"zielLaeuft\":\"$(json "$(zs LAEUFT)")\",\
\"zielTest\":\"$(json "$(zs TEST)")\",\
\"zielTestOk\":\"$(json "$(zs TEST_OK)")\",\
\"zielTestZeit\":\"$(json "$(zs TEST_ZEIT)")\",\
\"zielFingerabdruck\":\"$(json "$(zs FINGERABDRUCK)")\",\
\"updateModus\":\"$(json "$(grep -E '^MODUS=' backups/.update.conf 2>/dev/null | cut -d= -f2)")\",\
\"updateNeu\":$UPDATE_NEU,\
\"updateZeit\":\"$(json "$(us ZEIT)")\",\
\"updateOk\":\"$(json "$(us OK)")\",\
\"updateText\":\"$(json "$(us TEXT)")\",\
\"updateDauer\":\"$(json "$(us DAUER)")\",\
\"version\":\"$(json "$(cat backups/.update-version 2>/dev/null)")\",\
\"vorher\":\"$(json "$(cat backups/.update-vorher 2>/dev/null)")\",\
\"vorherBild\":$VORHER_BILD,\
\"testsystem\":$(bash scripts/testsystem.sh status 2>/dev/null | grep . || echo null),\
\"resticZeit\":\"$(json "$(zs RESTIC_ZEIT)")\",\
\"resticFehler\":\"$(json "$(zs RESTIC_FEHLER)")\",\
\"resticText\":\"$(json "$(zs RESTIC_TEXT)")\",\
\"resticPruefung\":\"$(json "$(zs RESTIC_PRUEFUNG)")\",\
\"resticLaeuft\":\"$(json "$(zs RESTIC_LAEUFT)")\",\
\"resticPasswort\":\"$(json "$(cat backups/.restic-passwort 2>/dev/null)")\",\
\"sicherung\":$(cat backups/.sicherung-status.json 2>/dev/null | tr -d '\n' | grep . || echo null),\
\"lueckenlos\":$(bash scripts/sicherung.sh status 2>/dev/null | grep . || echo null),\
\"schluessel\":{\"zeit\":\"$(json "$(ss_ ZEIT)")\",\"ok\":\"$(json "$(ss_ OK)")\",\"text\":\"$(json "$(ss_ TEXT)")\",\"seit\":${SCHLUESSEL_SEIT:-0}},\
\"server\":{\"fail2ban\":\"$(json "$F2B")\",\"sshPasswort\":\"$SSH_PW\",\"osUpdates\":\"$OS_UPDATES\",\"firewall\":\"$FIREWALL\"},\
\"betriebszeit\":\"$(json "$(uptime -p 2>/dev/null)")\"}"

printf '%s' "$STATUS" | docker compose exec -T app sh -c 'cat > /app/uploads/.server-status.json.neu && mv /app/uploads/.server-status.json.neu /app/uploads/.server-status.json' 2>/dev/null || true
exit 0
