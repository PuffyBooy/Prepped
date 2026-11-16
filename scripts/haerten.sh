#!/usr/bin/env bash
# =====================================================================
# haerten.sh – macht den Server sicherer (Ubuntu/Debian oder Oracle Linux/RHEL). Kann jederzeit (auch mehrmals) laufen.
#
#   sudo ./scripts/haerten.sh
#
# Was passiert:
#   1. Automatische Sicherheitsupdates (unattended-upgrades), Neustart bei Bedarf um 4:30 Uhr
#   2. fail2ban: sperrt IP-Adressen nach 5 falschen SSH-Logins für 1 Stunde (Wiederholungstäter länger)
#   3. Firewall-Check: zeigt, welche Ports von außen offen sind
#   4. Kurzer Bericht, was noch zu tun ist (z. B. SSH nur mit Schlüssel)
#
# Auf Oracle Cloud zusätzlich: In der Oracle-Konsole (Security List) nur 22, 80, 443 erlauben.
# =====================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten: sudo ./scripts/haerten.sh"
  exit 1
fi

schritt() { echo; echo "==> $*"; }

# shellcheck disable=SC1091
. /etc/os-release
case " ${ID:-} ${ID_LIKE:-} " in
  *" ubuntu "*|*" debian "*) FAMILIE="apt" ;;
  *) FAMILIE="dnf" ;;
esac

schritt "1/4 Automatische Sicherheitsupdates"
if [[ "$FAMILIE" == "apt" ]]; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -y -q unattended-upgrades fail2ban
  cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
CONF
  cat > /etc/apt/apt.conf.d/52prepped-unattended <<'CONF'
// Prepped: nach Sicherheitsupdates, die einen Neustart brauchen, nachts neu starten
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
CONF
  systemctl enable --now unattended-upgrades >/dev/null
else
  # Oracle Linux / RHEL: dnf-automatic installiert Sicherheitsupdates; fail2ban kommt aus EPEL
  MAJOR="${VERSION_ID%%.*}"
  if [[ "${ID:-}" == "ol" ]]; then
    dnf install -y -q "oracle-epel-release-el${MAJOR}" || true
  else
    dnf install -y -q epel-release || true
  fi
  dnf install -y -q dnf-automatic fail2ban
  sed -i -E 's/^\s*upgrade_type\s*=.*/upgrade_type = security/; s/^\s*apply_updates\s*=.*/apply_updates = yes/' /etc/dnf/automatic.conf
  if grep -qE '^\s*reboot\s*=' /etc/dnf/automatic.conf; then
    sed -i -E 's/^\s*reboot\s*=.*/reboot = when-needed/' /etc/dnf/automatic.conf
  fi
  systemctl enable --now dnf-automatic.timer >/dev/null
fi
echo "Sicherheitsupdates werden jetzt täglich automatisch installiert."

schritt "2/4 fail2ban gegen SSH-Passwort-Raten"
cat > /etc/fail2ban/jail.d/prepped.local <<'CONF'
[DEFAULT]
bantime  = 1h
findtime = 10m
maxretry = 5
# Wer immer wieder kommt, wird länger gesperrt
bantime.increment = true
bantime.maxtime   = 1w

[sshd]
enabled = true
backend = systemd
CONF
systemctl enable fail2ban >/dev/null
systemctl restart fail2ban
sleep 2
fail2ban-client status sshd || true

schritt "3/4 Offene Ports (von außen erreichbar)"
if command -v ss >/dev/null; then
  ss -tlnH | awk '{print $4}' | grep -vE '^(127\.|\[::1\])' | sort -u | sed 's/^/  offen: /'
fi
echo "Erwartet: nur :22 (SSH) und :80/:443 (Webseite). Die Datenbank darf hier NICHT stehen."
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw status | sed 's/^/  /'
elif command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then
  firewall-cmd --list-all | sed 's/^/  /'
else
  echo "  Hinweis: Keine Firewall aktiv. install.sh richtet eine ein (nur 22, 80, 443)."
fi

schritt "4/4 Noch von Hand zu prüfen"
if grep -qiE '^\s*PasswordAuthentication\s+no' /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf 2>/dev/null; then
  echo "  ✓ SSH-Login mit Passwort ist aus."
else
  echo "  • SSH-Login mit Passwort ist noch an. Sicherer: nur mit Schlüssel (siehe README, Abschnitt Sicherheit)."
fi
echo "  • Admin-Passwort der Lernseite lang und einzigartig?"
echo "  • Backups werden vom Heimserver abgeholt? (scripts/backup-abholen.sh)"
echo
echo "Fertig."
