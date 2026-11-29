#!/usr/bin/env bash
# =====================================================================
# nginx-einrichten.sh – hängt Prepped hinter einen vorhandenen nginx.
#
# Für Server, auf denen nginx schon Port 80/443 benutzt (z. B. für andere Seiten).
# Deine anderen Seiten werden dabei NICHT verändert: Es kommt nur eine neue,
# eigene Datei für die Prepped-Domain dazu.
#
#   sudo bash scripts/nginx-einrichten.sh
#   sudo bash scripts/nginx-einrichten.sh --test    das Testsystem (Admin → Updates) unter test.DOMAIN
#
# Was das Skript macht:
#   1. liest DOMAIN und APP_PORT aus der .env
#   2. schreibt die Datei /etc/nginx/sites-available/sacrelernen.conf
#      (bzw. /etc/nginx/conf.d/sacrelernen.conf, falls es sites-available nicht gibt)
#   3. prüft die nginx-Konfiguration (nginx -t) und lädt nginx neu
#   4. holt auf Wunsch mit certbot ein HTTPS-Zertifikat für die Domain
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten:  sudo bash scripts/nginx-einrichten.sh"
  exit 1
fi
if ! command -v nginx >/dev/null 2>&1; then
  echo "nginx ist auf diesem Server nicht installiert. Dann brauchst du dieses Skript nicht"
  echo "(stattdessen in der .env  COMPOSE_PROFILES=caddy  setzen, siehe README)."
  exit 1
fi
if [[ ! -f .env ]]; then
  echo "Es gibt noch keine .env. Zuerst: sudo bash scripts/install.sh"
  exit 1
fi

DOMAIN="$(grep -E '^DOMAIN=' .env | cut -d= -f2- | tr -d '[:space:]' || true)"
APP_PORT="$(grep -E '^APP_PORT=' .env | cut -d= -f2- | tr -d '[:space:]' || true)"
APP_PORT="${APP_PORT:-3010}"
if [[ -z "$DOMAIN" ]]; then
  echo "In der .env fehlt DOMAIN=…"
  exit 1
fi
if [[ ! "$APP_PORT" =~ ^[0-9]+$ ]]; then
  echo "APP_PORT in der .env muss eine Zahl sein (z. B. 3010)."
  exit 1
fi
NAME=sacrelernen
if [[ ${1:-} == --test ]]; then
  # Testsystem: eigene Subdomain, Port APP_PORT + 10 (scripts/testsystem.sh; TEST_DOMAIN / TEST_PORT in der .env ändern das)
  T_DOMAIN="$(grep -E '^TEST_DOMAIN=' .env | cut -d= -f2- | tr -d '[:space:]' || true)"
  T_PORT="$(grep -E '^TEST_PORT=' .env | cut -d= -f2- | tr -d '[:space:]' || true)"
  DOMAIN="${T_DOMAIN:-test.$DOMAIN}"
  if [[ $T_PORT =~ ^[0-9]+$ ]]; then APP_PORT=$T_PORT; else APP_PORT=$((APP_PORT + 10)); fi
  NAME=sacrelernen-test
  echo "Testsystem: $DOMAIN → 127.0.0.1:$APP_PORT (im DNS braucht test.… einen Eintrag auf diesen Server)"
fi

if [[ -d /etc/nginx/sites-available && -d /etc/nginx/sites-enabled ]]; then
  DATEI=/etc/nginx/sites-available/$NAME.conf
  LINK=/etc/nginx/sites-enabled/$NAME.conf
else
  DATEI=/etc/nginx/conf.d/$NAME.conf
  LINK=""
fi

# Gibt es die Domain schon in einer anderen nginx-Datei? Dann lieber nicht doppelt anlegen.
ANDERE="$(grep -rlsE "server_name[^;]*[[:space:]]${DOMAIN//./\\.}[[:space:];]" /etc/nginx/ 2>/dev/null | grep -v "$NAME.conf" || true)"
if [[ -n "$ANDERE" ]]; then
  echo "Achtung: Die Domain $DOMAIN steht schon in dieser nginx-Datei:"
  echo "$ANDERE"
  echo "Bitte dort entfernen oder eine andere (Sub-)Domain für Prepped nehmen. Nichts geändert."
  exit 1
fi

if [[ -f "$DATEI" ]]; then
  read -r -p "$DATEI gibt es schon. Überschreiben? [j/N] " antwort
  [[ "$antwort" =~ ^[jJyY]$ ]] || { echo "Nichts geändert."; exit 0; }
  cp "$DATEI" "$DATEI.bak-$(date +%Y%m%d%H%M%S)"
fi

# IPv6 nur, wenn deine anderen nginx-Seiten auch auf IPv6 lauschen (sonst Fehler auf Servern ohne IPv6)
IPV6=""
if grep -rqsE 'listen[[:space:]]+\[::\]' /etc/nginx/sites-enabled /etc/nginx/conf.d --exclude=sacrelernen.conf; then
  IPV6="    listen [::]:80;"
fi

echo "==> Schreibe $DATEI (Domain: $DOMAIN → 127.0.0.1:$APP_PORT)"
cat > "$DATEI" <<NGINX
# Prepped – erzeugt von scripts/nginx-einrichten.sh
# Leitet ${DOMAIN} an die App (Docker) auf 127.0.0.1:${APP_PORT} weiter.
# Den HTTPS-Teil (listen 443, Zertifikate) trägt certbot automatisch hier ein.
server {
    listen 80;
${IPV6}
    server_name ${DOMAIN};

    # Gemeinsame Einstellungen für die Weiterleitung an die App
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    # Die echte IP des Besuchers (für das Login-Limit). Bewusst \$remote_addr statt
    # \$proxy_add_x_forwarded_for, damit niemand eine falsche IP mitschicken kann.
    proxy_set_header X-Forwarded-For \$remote_addr;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header X-Forwarded-Host \$host;
    proxy_set_header Connection "";

    # Uploads (Material, Mitschriften, Videos bis 500 MB): nginx erlaubt sonst nur 1 MB.
    # Ändern: sudo bash scripts/nginx-upload-groesse.sh <MB> (Wert steht unter Admin → Einstellungen → Material & Videos)
    client_max_body_size 510m;
    proxy_set_header X-Prepped-Upload-Max 510;
    proxy_request_buffering off;

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
    }

    # KI-Tutor: Antworten sofort weiterreichen (Streaming), nicht zwischenspeichern
    location /api/tutor {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_buffering off;
        proxy_cache off;
        gzip off;
        proxy_read_timeout 120s;
    }
}
NGINX

if [[ -n "$LINK" ]]; then
  ln -sfn "$DATEI" "$LINK"
fi

echo "==> nginx-Konfiguration prüfen"
if ! nginx -t; then
  echo "nginx meldet einen Fehler. Die neue Datei wird wieder deaktiviert, damit deine anderen Seiten weiterlaufen."
  [[ -n "$LINK" ]] && rm -f "$LINK"
  [[ -z "$LINK" ]] && mv "$DATEI" "$DATEI.fehlerhaft"
  exit 1
fi
systemctl reload nginx
echo "nginx neu geladen. http://$DOMAIN zeigt jetzt auf Prepped."

echo
read -r -p "HTTPS-Zertifikat jetzt mit certbot holen (empfohlen)? [J/n] " antwort
if [[ "$antwort" =~ ^[nN]$ ]]; then
  echo
  echo "ACHTUNG: Ohne Zertifikat läuft die Seite NICHT. Prepped leitet jede http-Anfrage auf https um"
  echo "(Passwörter und Sitzungen gehen nie unverschlüsselt übers Netz), und ohne Zertifikat gibt es kein https."
  echo "Zertifikat holen und http → https umleiten:  sudo certbot --nginx -d $DOMAIN --redirect"
  exit 0
fi
if ! command -v certbot >/dev/null 2>&1; then
  echo "==> certbot installieren"
  apt-get update
  apt-get install -y certbot python3-certbot-nginx
fi
# --redirect: http:// wird automatisch auf https:// umgeleitet (301 von nginx selbst)
certbot --nginx -d "$DOMAIN" --redirect
echo
echo "Fertig! Prepped läuft unter https://$DOMAIN"
