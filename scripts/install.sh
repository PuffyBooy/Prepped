#!/usr/bin/env bash
# =====================================================================
# install.sh – richtet einen frischen Ubuntu-Server für SacreLernen ein.
#
# Was das Skript macht:
#   1. System-Updates und ein paar Grundprogramme (git, curl, ufw, openssl)
#   2. Docker + Docker Compose aus der offiziellen Docker-Paketquelle
#   3. Firewall (ufw): nur SSH (22), HTTP (80) und HTTPS (443) sind offen
#   4. Die Datei .env anlegen: fragt Domain und API-Key ab, erzeugt Passwörter
#
# Aufruf (im Projektordner, als root bzw. mit sudo):
#   sudo bash scripts/install.sh
#
# Man kann es gefahrlos mehrmals ausführen.
# =====================================================================
set -euo pipefail

# In den Projektordner wechseln (der Ordner über scripts/)
PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten:  sudo bash scripts/install.sh"
  exit 1
fi

schritt() { echo; echo "==> $*"; }

# ---------------------------------------------------------------------
schritt "1/4 System aktualisieren und Grundprogramme installieren"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get upgrade -y
apt-get install -y ca-certificates curl git ufw openssl

# ---------------------------------------------------------------------
schritt "2/4 Docker installieren"
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "Docker ist schon installiert: $(docker --version)"
else
  # Offizielle Anleitung: https://docs.docker.com/engine/install/ubuntu/
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  # shellcheck disable=SC1091
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${UBUNTU_CODENAME:-$VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

# Den Benutzer, der sudo aufgerufen hat, in die Gruppe "docker" aufnehmen,
# damit er docker später ohne sudo benutzen kann (gilt ab dem nächsten Login).
if [[ -n "${SUDO_USER:-}" && "$SUDO_USER" != "root" ]]; then
  usermod -aG docker "$SUDO_USER"
  echo "Benutzer $SUDO_USER ist jetzt in der Gruppe docker (nach dem nächsten Login aktiv)."
fi

# ---------------------------------------------------------------------
schritt "3/4 Firewall einrichten (nur 22, 80, 443)"
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp    # SSH – damit du dich nicht selbst aussperrst!
ufw allow 80/tcp    # HTTP (Caddy leitet auf HTTPS um, Let's Encrypt braucht ihn)
ufw allow 443/tcp   # HTTPS
ufw allow 443/udp   # HTTPS über HTTP/3
ufw --force enable
ufw status verbose

# ---------------------------------------------------------------------
schritt "4/4 Konfiguration (.env) anlegen"
if [[ -f .env ]]; then
  read -r -p ".env gibt es schon. Neu anlegen? Die alten Werte gehen verloren! [j/N] " antwort
  if [[ ! "$antwort" =~ ^[jJyY]$ ]]; then
    echo ".env bleibt unverändert."
    SKIP_ENV=1
  fi
fi

if [[ -z "${SKIP_ENV:-}" ]]; then
  read -r -p "Domain der Seite (ohne https://, z. B. lernen.example.at): " DOMAIN
  while [[ -z "$DOMAIN" || "$DOMAIN" == *"/"* ]]; do
    read -r -p "Bitte nur die Domain eingeben, z. B. lernen.example.at: " DOMAIN
  done

  echo "Anthropic-API-Key für den KI-Tutor (beginnt mit sk-ant-)."
  echo "Leer lassen, wenn du noch keinen hast (Tutor ist dann aus, später in .env nachtragen)."
  read -r -s -p "API-Key (Eingabe wird nicht angezeigt): " API_KEY
  echo

  read -r -p "KI-Modell [claude-haiku-5-5]: " MODELL
  MODELL="${MODELL:-claude-haiku-5-5}"

  # Zufällige Geheimnisse erzeugen
  DB_PASSWORT="$(openssl rand -hex 24)"
  AUTH_SECRET="$(openssl rand -hex 32)"

  umask 077   # .env nur für den Besitzer lesbar
  cat > .env <<ENV
# Erzeugt von scripts/install.sh am $(date '+%Y-%m-%d %H:%M'). Erklärungen: siehe .env.example
DOMAIN=${DOMAIN}
POSTGRES_USER=sacrelernen
POSTGRES_DB=sacrelernen
POSTGRES_PASSWORD=${DB_PASSWORT}
BETTER_AUTH_SECRET=${AUTH_SECRET}
ANTHROPIC_API_KEY=${API_KEY}
ANTHROPIC_MODEL=${MODELL}
TUTOR_MAX_TOKENS=1500
TUTOR_EFFORT=low
ENV
  if [[ -n "${SUDO_USER:-}" ]]; then chown "$SUDO_USER":"$SUDO_USER" .env; fi
  chmod 600 .env
  echo ".env wurde angelegt (nur für dich lesbar)."
fi

echo
echo "Fertig! Nächste Schritte:"
echo "  1. Prüfen, dass die Domain auf die IP dieses Servers zeigt:  getent hosts <deine-domain>"
echo "  2. Seite starten:            bash scripts/deploy.sh"
echo "  3. Admin-Account anlegen:    bash scripts/create-admin.sh"
echo "  4. Tägliches Backup einrichten (siehe README.md, Abschnitt Backup)"
if [[ -n "${SUDO_USER:-}" && "$SUDO_USER" != "root" ]]; then
  echo
  echo "Hinweis: Melde dich einmal ab und wieder an, damit du docker ohne sudo verwenden kannst."
fi
