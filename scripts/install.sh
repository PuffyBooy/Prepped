#!/usr/bin/env bash
# =====================================================================
# install.sh – richtet einen Server für Prepped ein.
# Läuft auf Ubuntu/Debian (apt) und auf Oracle Linux / RHEL / Rocky / Alma (dnf).
#
# Es gibt zwei Fälle, die das Skript selbst erkennt:
#
#   A) Auf dem Server läuft schon ein Webserver (z. B. nginx für andere Seiten)
#      → Firewall und Ports 80/443 bleiben UNVERÄNDERT. Die App lauscht nur auf
#        127.0.0.1:APP_PORT, und dein nginx leitet die Domain dorthin weiter
#        (danach: sudo bash scripts/nginx-einrichten.sh).
#
#   B) Frischer Server ohne Webserver
#      → System-Updates, Firewall (ufw bzw. firewalld: nur 22, 80, 443 offen) und der eingebaute
#        Webserver Caddy mit automatischem HTTPS.
#
# In beiden Fällen: Docker installieren (falls noch nicht da) und die Datei .env
# anlegen (fragt Domain und API-Key ab, erzeugt Passwörter).
#
# Aufruf (im Projektordner):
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

# Welches Linux? apt (Ubuntu/Debian) oder dnf (Oracle Linux, RHEL, Rocky, Alma, Fedora)
# shellcheck disable=SC1091
. /etc/os-release
case " ${ID:-} ${ID_LIKE:-} " in
  *" ubuntu "*|*" debian "*) FAMILIE="apt" ;;
  *" ol "*|*" rhel "*|*" fedora "*|*" centos "*|*" rocky "*|*" almalinux "*) FAMILIE="dnf" ;;
  *) echo "Dieses Linux (${PRETTY_NAME:-unbekannt}) wird nicht unterstützt. Bitte Ubuntu oder Oracle Linux verwenden."; exit 1 ;;
esac
echo "System: ${PRETTY_NAME:-$ID} (Paketverwaltung: $FAMILIE)"
port_belegt() { ss -tlnH "( sport = :$1 )" 2>/dev/null | grep -q .; }

# ---------------------------------------------------------------------
# Läuft schon ein Webserver auf Port 80 oder 443?
VORHANDEN=""
if port_belegt 80 || port_belegt 443; then
  VORHANDEN="$(ss -tlnpH '( sport = :80 or sport = :443 )' 2>/dev/null | grep -oE '"[^"]+"' | head -1 | tr -d '"' || true)"
  VORHANDEN="${VORHANDEN:-ein anderes Programm}"
fi

if [[ -n "$VORHANDEN" ]]; then
  echo "Auf diesem Server belegt schon \"$VORHANDEN\" Port 80/443 (z. B. für andere Seiten)."
  echo "→ Prepped wird HINTER diesen Webserver gehängt. Firewall und deine anderen Seiten"
  echo "  werden nicht angefasst, und es gibt kein automatisches System-Upgrade."
  MODUS="hinter-webserver"
else
  echo "Auf Port 80/443 läuft noch nichts → Prepped bringt seinen eigenen Webserver (Caddy) mit."
  MODUS="caddy"
fi
read -r -p "Weiter? [J/n] " antwort
[[ "$antwort" =~ ^[nN]$ ]] && { echo "Abgebrochen."; exit 1; }

# ---------------------------------------------------------------------
schritt "1/4 Grundprogramme installieren"
if [[ "$FAMILIE" == "apt" ]]; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update
  if [[ "$MODUS" == "caddy" ]]; then
    apt-get upgrade -y
  fi
  apt-get install -y ca-certificates curl git openssl
else
  if [[ "$MODUS" == "caddy" ]]; then
    dnf upgrade -y
  fi
  dnf install -y ca-certificates curl git openssl dnf-plugins-core
fi

# ---------------------------------------------------------------------
schritt "2/4 Docker installieren"
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "Docker ist schon installiert: $(docker --version)"
elif [[ "$FAMILIE" == "apt" ]]; then
  # Offizielle Anleitung: https://docs.docker.com/engine/install/ubuntu/
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${UBUNTU_CODENAME:-$VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
  # Oracle Linux/RHEL: das offizielle Docker-Repository für RHEL-artige Systeme.
  # Podman/Buildah bringt Oracle Linux schon mit – die stören Docker, darum --allowerasing.
  dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
  dnf install -y --allowerasing docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

# Den Benutzer, der sudo aufgerufen hat, in die Gruppe "docker" aufnehmen,
# damit er docker später ohne sudo benutzen kann (gilt ab dem nächsten Login).
if [[ -n "${SUDO_USER:-}" && "$SUDO_USER" != "root" ]]; then
  usermod -aG docker "$SUDO_USER"
  echo "Benutzer $SUDO_USER ist jetzt in der Gruppe docker (nach dem nächsten Login aktiv)."
fi

# ---------------------------------------------------------------------
if [[ "$MODUS" == "caddy" && "$FAMILIE" == "apt" ]]; then
  schritt "3/4 Firewall einrichten (nur 22, 80, 443)"
  apt-get install -y ufw
  ufw default deny incoming
  ufw default allow outgoing
  ufw allow 22/tcp    # SSH – damit du dich nicht selbst aussperrst!
  ufw allow 80/tcp    # HTTP (Caddy leitet auf HTTPS um, Let's Encrypt braucht ihn)
  ufw allow 443/tcp   # HTTPS
  ufw allow 443/udp   # HTTPS über HTTP/3
  ufw --force enable
  ufw status verbose
  # Oracle-Cloud-Ubuntu: Dort steht in iptables schon eine eigene Regel "alles außer SSH ablehnen"
  # (REJECT ... icmp-host-prohibited). Die greift VOR ufw, dann bleiben 80/443 trotz ufw zu.
  # Deshalb 80/443 direkt davor freigeben und dauerhaft speichern.
  if iptables -S INPUT 2>/dev/null | grep -q "icmp-host-prohibited"; then
    echo "→ Oracle-Firewallregel gefunden: gebe 80 und 443 direkt in iptables frei."
    for port in 80 443; do
      iptables -C INPUT -p tcp --dport "$port" -m state --state NEW -j ACCEPT 2>/dev/null ||
        iptables -I INPUT 1 -p tcp --dport "$port" -m state --state NEW -j ACCEPT
    done
    iptables -C INPUT -p udp --dport 443 -j ACCEPT 2>/dev/null || iptables -I INPUT 1 -p udp --dport 443 -j ACCEPT
    if command -v netfilter-persistent >/dev/null; then netfilter-persistent save; fi
  fi
  echo "Oracle Cloud: zusätzlich in der Oracle-Konsole die Ports 80 und 443 in der Security List freigeben (siehe README)."
elif [[ "$MODUS" == "caddy" ]]; then
  schritt "3/4 Firewall einrichten (firewalld: nur SSH, 80, 443)"
  dnf install -y firewalld
  systemctl enable --now firewalld
  firewall-cmd --permanent --add-service=ssh
  firewall-cmd --permanent --add-service=http
  firewall-cmd --permanent --add-service=https
  firewall-cmd --permanent --add-port=443/udp
  firewall-cmd --reload
  firewall-cmd --list-all
else
  schritt "3/4 Firewall: bleibt unverändert"
  echo "Die App ist nur über 127.0.0.1 erreichbar, dafür muss an der Firewall nichts geändert werden."
fi

# ---------------------------------------------------------------------
schritt "4/4 Konfiguration (.env) anlegen"
alter_wert() { grep -E "^$1=" .env 2>/dev/null | cut -d= -f2- || true; }
ALT_DB_PASSWORT=""; ALT_AUTH_SECRET=""; ALT_APP_PORT=""
if [[ -f .env ]]; then
  # Diese Werte werden beim Neu-Anlegen übernommen: Die Datenbank kennt nur ihr erstes
  # Passwort, und ein neues Login-Geheimnis würde alle abmelden.
  ALT_DB_PASSWORT="$(alter_wert POSTGRES_PASSWORD)"
  ALT_AUTH_SECRET="$(alter_wert BETTER_AUTH_SECRET)"
  ALT_APP_PORT="$(alter_wert APP_PORT)"
  read -r -p ".env gibt es schon. Neu anlegen? (Datenbank-Passwort, Login-Geheimnis und Port bleiben erhalten) [j/N] " antwort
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

  # Interner Port der App (nur auf 127.0.0.1). Bisheriger Port, sonst einen freien ab 3010 suchen.
  if [[ "$ALT_APP_PORT" =~ ^[0-9]+$ ]]; then
    APP_PORT="$ALT_APP_PORT"
  else
    APP_PORT=3010
    while port_belegt "$APP_PORT"; do APP_PORT=$((APP_PORT + 1)); done
  fi
  if [[ "$MODUS" == "hinter-webserver" && -z "$ALT_APP_PORT" ]]; then
    read -r -p "Interner Port für die App (nur auf diesem Server erreichbar) [$APP_PORT]: " EINGABE
    if [[ -n "$EINGABE" ]]; then
      if [[ ! "$EINGABE" =~ ^[0-9]+$ ]] || port_belegt "$EINGABE"; then
        echo "Port $EINGABE ist ungültig oder schon belegt, nehme $APP_PORT."
      else
        APP_PORT="$EINGABE"
      fi
    fi
  fi

  echo "Anthropic-API-Key für den KI-Tutor (beginnt mit sk-ant-)."
  echo "Leer lassen, wenn du noch keinen hast (Tutor ist dann aus, später in .env nachtragen)."
  read -r -s -p "API-Key (Eingabe wird nicht angezeigt): " API_KEY
  echo

  read -r -p "KI-Modell [claude-haiku-5-5]: " MODELL
  MODELL="${MODELL:-claude-haiku-5-5}"

  if [[ "$MODUS" == "caddy" ]]; then PROFILE="caddy"; else PROFILE=""; fi

  # Zufällige Geheimnisse erzeugen – oder die bisherigen behalten
  DB_PASSWORT="${ALT_DB_PASSWORT:-$(openssl rand -hex 24)}"
  AUTH_SECRET="${ALT_AUTH_SECRET:-$(openssl rand -hex 32)}"

  umask 077   # .env nur für den Besitzer lesbar
  cat > .env <<ENV
# Erzeugt von scripts/install.sh am $(date '+%Y-%m-%d %H:%M'). Erklärungen: siehe .env.example
DOMAIN=${DOMAIN}
# caddy = eigener Webserver auf Port 80/443. Leer = hinter vorhandenem nginx.
COMPOSE_PROFILES=${PROFILE}
APP_PORT=${APP_PORT}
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

# ---------------------------------------------------------------------
echo
echo "==> Server absichern (Sicherheitsupdates, fail2ban)"
bash "$PROJEKT/scripts/haerten.sh"

echo
echo "Fertig! Nächste Schritte:"
echo "  1. Prüfen, dass die Domain auf die IP dieses Servers zeigt:  getent hosts <deine-domain>"
if [[ "$MODUS" == "hinter-webserver" ]]; then
  echo "  2. Ab- und wieder anmelden (damit docker ohne sudo geht)"
  echo "  3. Seite starten:            bash scripts/deploy.sh"
  echo "  4. nginx einrichten:         sudo bash scripts/nginx-einrichten.sh"
  echo "  5. Admin-Account anlegen:    bash scripts/create-admin.sh"
else
  echo "  2. Ab- und wieder anmelden (damit docker ohne sudo geht)"
  echo "  3. Seite starten:            bash scripts/deploy.sh"
  echo "  4. Admin-Account anlegen:    bash scripts/create-admin.sh"
fi
echo "  Danach: tägliches Backup einrichten und vom Heimserver abholen lassen (README, Abschnitt Backup)"
echo "  Und: BETREIBER_NAME, BETREIBER_ADRESSE, BETREIBER_EMAIL, HOSTING_ANBIETER in die .env (Impressum/Datenschutz)"
