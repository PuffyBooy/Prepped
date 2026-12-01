#!/usr/bin/env bash
# =====================================================================
# auto-update-einrichten.sh – neuen Code von GitHub automatisch einspielen.
#
# Einschalten (einmalig, im Projektordner):
#   sudo bash scripts/auto-update-einrichten.sh
#   sudo bash scripts/auto-update-einrichten.sh --zweig sacre-coeur   (Zweig fest vorgeben)
# Ausschalten:
#   sudo bash scripts/auto-update-einrichten.sh aus
#
# Danach schaut der Server alle 2 Minuten auf GitHub nach. Wenn du etwas
# auf den Zweig pushst (oder einen Pull Request zusammenführst), ist es
# spätestens ein paar Minuten später online (der Build dauert etwas).
#
# Jede Installation hat ihren eigenen Dienst: prepped-update@<name> (<name> = COMPOSE_PROJECT_NAME bzw. Ordnername,
# z. B. prepped-update@sacrelernen und prepped-update@prepped). Ein älterer Dienst „prepped-update“ für diesen
# Ordner wird dabei übernommen und entfernt.
#
# Ansehen, was passiert ist:   journalctl -u prepped-update@<name> -n 50
# Live mitschauen:             journalctl -u prepped-update@<name> -f
# =====================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten:  sudo bash scripts/auto-update-einrichten.sh"
  exit 1
fi

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"
. scripts/installation.sh

AUS=0
ZWEIG=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    aus) AUS=1 ;;
    --zweig) ZWEIG="${2:-}"; shift ;;
    --zweig=*) ZWEIG="${1#--zweig=}" ;;
    *) echo "Unbekannt: $1  (Benutzung: sudo bash scripts/auto-update-einrichten.sh [--zweig NAME] | aus)"; exit 1 ;;
  esac
  shift
done
if [[ -n $ZWEIG && ! $ZWEIG =~ ^[A-Za-z0-9._/-]+$ ]]; then
  echo "Ungültiger Zweig: $ZWEIG"
  exit 1
fi

SD=/etc/systemd/system
VORLAGE="$SD/prepped-update@.service"
VORLAGE_TIMER="$SD/prepped-update@.timer"
EIGENES="$SD/$DIENST.service.d"
ALT_DIENST="$SD/prepped-update.service"
ALT_TIMER="$SD/prepped-update.timer"

# Älterer Dienst ohne Namen (vor zwei Installationen): gehört er zu diesem Ordner, wird er ersetzt.
alten_dienst_uebernehmen() {
  [[ -f $ALT_DIENST ]] || return 0
  if grep -qxF "WorkingDirectory=$PROJEKT" "$ALT_DIENST"; then
    systemctl disable --now prepped-update.timer 2>/dev/null || true
    rm -f "$ALT_DIENST" "$ALT_TIMER"
    systemctl daemon-reload
    echo "→ Bisherigen Dienst „prepped-update“ für $PROJEKT übernommen (heißt jetzt $DIENST)."
  else
    echo "Hinweis: Es gibt noch einen älteren Dienst „prepped-update“ für einen anderen Ordner:"
    grep -E '^WorkingDirectory=' "$ALT_DIENST" || true
    echo "  Den richtet das Skript im jeweiligen Ordner beim nächsten Aufruf um."
  fi
}

if [[ $AUS == 1 ]]; then
  systemctl disable --now "$DIENST.timer" 2>/dev/null || true
  rm -rf "$EIGENES"
  if grep -qxF "WorkingDirectory=$PROJEKT" "$ALT_DIENST" 2>/dev/null; then
    systemctl disable --now prepped-update.timer 2>/dev/null || true
    rm -f "$ALT_DIENST" "$ALT_TIMER"
  fi
  # die Vorlage nur entfernen, wenn keine andere Installation sie noch braucht
  if ! compgen -G "$SD/prepped-update@*.service.d" >/dev/null; then rm -f "$VORLAGE" "$VORLAGE_TIMER"; fi
  systemctl daemon-reload
  echo "Automatisches Update für „$INSTALLATION“ ist aus. Neuer Code kommt nur noch mit:  bash scripts/deploy.sh"
  exit 0
fi

# Das Update läuft als der Benutzer, dem der Projektordner gehört (z. B. "ubuntu"),
# damit es dessen Deploy-Key für GitHub benutzen kann.
BENUTZER="$(stat -c %U "$PROJEKT")"
if [[ "$BENUTZER" == "root" && -n "${SUDO_USER:-}" ]]; then BENUTZER="$SUDO_USER"; fi

if [[ ! -f "$PROJEKT/.env" ]]; then
  echo "Es gibt noch keine .env. Zuerst: sudo bash scripts/install.sh"
  exit 1
fi

if ! id -nG "$BENUTZER" | grep -qw docker; then
  usermod -aG docker "$BENUTZER"
  echo "→ $BENUTZER ist jetzt in der Gruppe docker."
fi

# Ohne --zweig bleibt ein früher fest vorgegebener Zweig erhalten
if [[ -z $ZWEIG ]]; then
  ZWEIG="$(sed -n 's/^Environment=AUTO_UPDATE_ZWEIG=//p' "$EIGENES/installation.conf" 2>/dev/null | tail -1)"
fi
# Welcher Zweig wird geholt? --zweig, sonst AUTO_UPDATE_ZWEIG aus der .env, sonst der ausgecheckte
PRUEF_ZWEIG="${ZWEIG:-$(_inst_wert AUTO_UPDATE_ZWEIG)}"
[[ -n $PRUEF_ZWEIG ]] || PRUEF_ZWEIG="$(sudo -u "$BENUTZER" -H git -C "$PROJEKT" rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)"
[[ $PRUEF_ZWEIG == HEAD ]] && PRUEF_ZWEIG=main

echo "→ Teste, ob $BENUTZER GitHub erreicht (Zweig $PRUEF_ZWEIG) …"
if ! sudo -u "$BENUTZER" -H git -C "$PROJEKT" fetch --quiet origin "$PRUEF_ZWEIG"; then
  echo "✗ $BENUTZER kann nicht von GitHub holen (Deploy-Key? Zweig richtig?). Teste selbst:  git -C $PROJEKT fetch origin $PRUEF_ZWEIG"
  exit 1
fi
echo "✓ GitHub erreichbar."

alten_dienst_uebernehmen

# gemeinsame Vorlage für alle Installationen …
cat >"$VORLAGE" <<'EOF'
[Unit]
Description=Prepped (%i): neuen Code von GitHub holen und einspielen
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
# ein Build darf dauern (auch mal nach dem der anderen Installation), aber nicht ewig hängen
TimeoutStartSec=45min
# Nur das Skript selbst beenden, wenn der Lauf vorbei ist – nicht, was es im Hintergrund gestartet hat (Testsystem
# starten/nachziehen aus Admin → Updates dauert 10–20 Minuten; mit dem Standard „control-group“ würde systemd es mit
# dem Ende des 2-Minuten-Laufs abschießen, und die Anzeige bliebe für immer beim letzten Schritt stehen)
KillMode=process
# Benutzer, Ordner und Befehl stehen pro Installation in prepped-update@<name>.service.d/installation.conf
EOF

cat >"$VORLAGE_TIMER" <<'EOF'
[Unit]
Description=Prepped (%i): alle 2 Minuten auf GitHub nach neuem Code schauen

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min
Persistent=false

[Install]
WantedBy=timers.target
EOF

# … und was nur diese Installation betrifft
mkdir -p "$EIGENES"
{
  echo "# geschrieben von $PROJEKT/scripts/auto-update-einrichten.sh"
  echo "[Service]"
  echo "User=$BENUTZER"
  echo "WorkingDirectory=$PROJEKT"
  echo "ExecStart=/usr/bin/env bash $PROJEKT/scripts/auto-update.sh"
  if [[ -n $ZWEIG ]]; then echo "Environment=AUTO_UPDATE_ZWEIG=$ZWEIG"; fi
} >"$EIGENES/installation.conf.neu"
mv "$EIGENES/installation.conf.neu" "$EIGENES/installation.conf"

systemctl daemon-reload
systemctl enable --now "$DIENST.timer"
echo
echo "✓ Automatisches Update für „$INSTALLATION“ ist an (Zweig $PRUEF_ZWEIG, alle 2 Minuten, als Benutzer $BENUTZER)."
echo "  Ansehen, was passiert ist:  journalctl -u $DIENST -n 50"
echo "  Ausschalten:                sudo bash scripts/auto-update-einrichten.sh aus"
