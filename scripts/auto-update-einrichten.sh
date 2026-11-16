#!/usr/bin/env bash
# =====================================================================
# auto-update-einrichten.sh – neuen Code von GitHub automatisch einspielen.
#
# Einschalten (einmalig, im Projektordner):
#   sudo bash scripts/auto-update-einrichten.sh
# Ausschalten:
#   sudo bash scripts/auto-update-einrichten.sh aus
#
# Danach schaut der Server alle 2 Minuten auf GitHub nach. Wenn du etwas
# auf "main" pushst (oder einen Pull Request zusammenführst), ist es
# spätestens ein paar Minuten später online (der Build dauert etwas).
#
# Ansehen, was passiert ist:   journalctl -u prepped-update -n 50
# Live mitschauen:             journalctl -u prepped-update -f
# =====================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten:  sudo bash scripts/auto-update-einrichten.sh"
  exit 1
fi

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIENST=/etc/systemd/system/prepped-update.service
TIMER=/etc/systemd/system/prepped-update.timer

if [[ "${1:-}" == "aus" ]]; then
  systemctl disable --now prepped-update.timer 2>/dev/null || true
  rm -f "$DIENST" "$TIMER"
  systemctl daemon-reload
  echo "Automatisches Update ist aus. Neuer Code kommt nur noch mit:  bash scripts/deploy.sh"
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

echo "→ Teste, ob $BENUTZER GitHub erreicht …"
if ! sudo -u "$BENUTZER" -H git -C "$PROJEKT" fetch --quiet origin main; then
  echo "✗ $BENUTZER kann nicht von GitHub holen (Deploy-Key?). Teste selbst:  git -C $PROJEKT fetch origin main"
  exit 1
fi
echo "✓ GitHub erreichbar."

cat >"$DIENST" <<EOF
[Unit]
Description=Prepped: neuen Code von GitHub holen und einspielen
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
User=$BENUTZER
WorkingDirectory=$PROJEKT
ExecStart=/usr/bin/env bash $PROJEKT/scripts/auto-update.sh
# ein Build darf dauern, aber nicht ewig hängen
TimeoutStartSec=30min
EOF

cat >"$TIMER" <<EOF
[Unit]
Description=Prepped: alle 2 Minuten auf GitHub nach neuem Code schauen

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min
Persistent=false

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now prepped-update.timer
echo
echo "✓ Automatisches Update ist an (alle 2 Minuten, als Benutzer $BENUTZER)."
echo "  Ansehen, was passiert ist:  journalctl -u prepped-update -n 50"
echo "  Ausschalten:                sudo bash scripts/auto-update-einrichten.sh aus"
