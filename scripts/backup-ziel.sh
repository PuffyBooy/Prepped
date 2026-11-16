#!/usr/bin/env bash
# =====================================================================
# backup-ziel.sh – kopiert das neueste Backup per SSH auf einen zweiten Server.
#
# Läuft von allein: server-pflege.sh startet es alle 2 Minuten im Hintergrund.
# Eingestellt wird alles im Admin-Panel (Admin → System → „Backup auf einen zweiten Server“).
#
#   - Der Schlüssel (backups/.ziel_ed25519) wird auf diesem Server erzeugt und verlässt ihn nie.
#     Den öffentlichen Teil zeigt das Admin-Panel an – er gehört beim Zielserver in ~/.ssh/authorized_keys.
#   - Übertragen wird jedes neue Backup (Datenbank + Dateien), am Ziel bleiben die letzten N.
#   - Ergebnis steht in backups/.ziel-status und erscheint im Admin-Panel.
#
# Von Hand:  bash scripts/backup-ziel.sh test   (Verbindung prüfen)
#            bash scripts/backup-ziel.sh        (neues Backup übertragen, falls nötig)
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT" || exit 0
B=backups
STATUS="$B/.ziel-status"
SCHLUESSEL="$B/.ziel_ed25519"
[[ -f $B/.ziel.conf && -f $SCHLUESSEL ]] || exit 0
[[ ${1:-} == test ]] && touch "$B/.ziel-test-auftrag"

setze() {
  { grep -v "^$1=" "$STATUS" 2>/dev/null; printf '%s=%s\n' "$1" "$(printf '%s' "$2" | tr -d '\n\r')"; } >"$STATUS.neu"
  mv "$STATUS.neu" "$STATUS"
}
wert() { grep -E "^$1=" "$B/.ziel.conf" | head -1 | cut -d= -f2- | tr -d '\r'; }

AKTIV="$(wert AKTIV)"; HOST="$(wert HOST)"; PORT="$(wert PORT)"; NUTZER="$(wert NUTZER)"; ORDNER="$(wert ORDNER)"; BEHALTEN="$(wert BEHALTEN)"
[[ $AKTIV == 1 ]] || exit 0
# Die App prüft das schon – hier noch einmal, weil es in einen Befehl eingesetzt wird.
if ! [[ $HOST =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ && $PORT =~ ^[0-9]{1,5}$ && $NUTZER =~ ^[a-z_][a-z0-9_.-]{0,31}$ \
  && $ORDNER =~ ^[A-Za-z0-9._/~-]+$ && $BEHALTEN =~ ^[0-9]{1,3}$ ]]; then
  setze FEHLER "Einstellungen ungültig – bitte im Admin-Panel neu speichern."
  exit 0
fi
(( BEHALTEN < 1 )) && BEHALTEN=1

# Neues Ziel? Dann den Zielserver neu kennenlernen und gleich testen und übertragen.
if [[ "$(cat "$B/.ziel-adresse" 2>/dev/null)" != "$NUTZER@$HOST:$PORT:$ORDNER" ]]; then
  rm -f "$B/.ziel_known_hosts" "$B/.ziel-letztes" "$B/.ziel-fehlerzeit"
  echo "$NUTZER@$HOST:$PORT:$ORDNER" >"$B/.ziel-adresse"
  touch "$B/.ziel-test-auftrag"
fi

OPT=(-i "$SCHLUESSEL" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=30
  -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile="$PROJEKT/$B/.ziel_known_hosts")
FEHLER_DATEI="$B/.ziel-fehler.txt"
ziel() { timeout 300 ssh "${OPT[@]}" -p "$PORT" "$NUTZER@$HOST" "$1" 2>"$FEHLER_DATEI"; }

# Fehlermeldungen von ssh in verständliche Sätze übersetzen
erklaeren() {
  local alles t
  alles="$(grep -v '^Warning: Permanently added' "$FEHLER_DATEI" 2>/dev/null | tr '\n' ' ')"
  t="$(grep -v '^Warning: Permanently added' "$FEHLER_DATEI" 2>/dev/null | tail -n 2 | tr '\n' ' ' | cut -c1-240)"
  case "$alles" in
    *"Permission denied"*) echo "Der Zielserver lässt den Schlüssel nicht herein – ist er dort in ~/.ssh/authorized_keys von „$NUTZER“ eingetragen?" ;;
    *"IDENTIFICATION HAS CHANGED"* | *"Host key verification failed"*) echo "Der Zielserver hat einen anderen Fingerabdruck als beim ersten Mal (neu installiert? oder ein fremder Server?). Wenn das so gewollt ist: im Admin-Panel „Zielserver neu kennenlernen“." ;;
    *"Could not resolve"*) echo "Den Namen „$HOST“ gibt es nicht (Tippfehler?)." ;;
    *"timed out"* | *"No route"*) echo "Der Zielserver antwortet nicht (Adresse, Port $PORT, Firewall?)." ;;
    *"Connection refused"*) echo "Der Zielserver lehnt die Verbindung ab – läuft dort SSH auf Port $PORT?" ;;
    *"No space"*) echo "Auf dem Zielserver ist kein Platz mehr frei." ;;
    "") echo "Unbekannter Fehler (Zeitüberschreitung?)." ;;
    *) echo "$t" ;;
  esac
}

# ---------- Verbindung testen ----------
if [[ -f $B/.ziel-test-auftrag ]]; then
  rm -f "$B/.ziel-test-auftrag"
  if AUS="$(ziel "mkdir -p -- $ORDNER && cd -- $ORDNER && touch .prepped-test && rm -f .prepped-test && df -Ph . | tail -1")"; then
    setze TEST_OK 1
    setze TEST "Verbindung klappt, Ordner ist beschreibbar, $(awk '{print $4}' <<<"$AUS") frei."
  else
    setze TEST_OK 0
    setze TEST "$(erklaeren)"
  fi
  setze TEST_ZEIT "$(date -Is)"
  setze FINGERABDRUCK "$(ssh-keygen -l -f "$B/.ziel_known_hosts" 2>/dev/null | head -1 | awk '{print $2}')"
fi

# ---------- Neues Backup übertragen ----------
LETZTES="$(ls -1t "$B"/sacrelernen-*.dump 2>/dev/null | head -1 || true)"
[[ -n $LETZTES ]] || exit 0
NAME="$(basename "$LETZTES")"
[[ "$(cat "$B/.ziel-letztes" 2>/dev/null)" == "$NAME" ]] && exit 0
# Nach einem Fehler erst nach 30 Minuten wieder versuchen (nicht alle 2 Minuten)
if [[ -f $B/.ziel-fehlerzeit ]] && (( $(date +%s) - $(stat -c %Y "$B/.ziel-fehlerzeit") < 1800 )); then exit 0; fi

DATEIEN=("$LETZTES")
U="${LETZTES/sacrelernen-/mitschriften-}"; U="${U%.dump}.tar.gz"
[[ -f $U ]] && DATEIEN+=("$U")

setze LAEUFT "$(date -Is)"
echo "[$(date '+%F %T')] Übertrage $NAME nach $NUTZER@$HOST:$ORDNER"
OK=1
ziel "mkdir -p -- $ORDNER && chmod 700 -- $ORDNER" || OK=0
for D in "${DATEIEN[@]}"; do
  [[ $OK == 1 ]] || break
  N="$(basename "$D")"
  timeout 3h scp -q "${OPT[@]}" -P "$PORT" "$D" "$NUTZER@$HOST:$ORDNER/$N.unfertig" 2>"$FEHLER_DATEI" || { OK=0; break; }
  ziel "chmod 600 -- $ORDNER/$N.unfertig && mv -f -- $ORDNER/$N.unfertig $ORDNER/$N" || OK=0
done

if [[ $OK == 1 ]]; then
  # Am Ziel nur die letzten $BEHALTEN Backups aufheben
  ziel "cd -- $ORDNER && rm -f -- *.unfertig && ls -1t sacrelernen-*.dump 2>/dev/null | tail -n +$((BEHALTEN + 1)) | while read -r f; do s=\${f#sacrelernen-}; rm -f -- \"\$f\" \"mitschriften-\${s%.dump}.tar.gz\"; done; ls -1 sacrelernen-*.dump 2>/dev/null | wc -l" >"$B/.ziel-anzahl" || true
  echo "$NAME" >"$B/.ziel-letztes"
  rm -f "$B/.ziel-fehlerzeit"
  setze LETZTES_NAME "$NAME"
  setze LETZTES_ZEIT "$(date -Is)"
  setze ANZAHL "$(tr -dc '0-9' <"$B/.ziel-anzahl")"
  setze FEHLER ""
  echo "[$(date '+%F %T')] Fertig"
else
  touch "$B/.ziel-fehlerzeit"
  setze FEHLER "$(erklaeren)"
  echo "[$(date '+%F %T')] Fehlgeschlagen: $(erklaeren)"
fi
setze LAEUFT ""
exit 0
