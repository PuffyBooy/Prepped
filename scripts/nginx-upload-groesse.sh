#!/usr/bin/env bash
# =====================================================================
# nginx-upload-groesse.sh – erlaubt größere Uploads (Mitschriften, Material, Videos bis 200 MB)
# in der schon vorhandenen nginx-Datei von Prepped.
#
#   sudo bash scripts/nginx-upload-groesse.sh
#
# Nur nötig, wenn du nginx VOR diesem Update mit scripts/nginx-einrichten.sh
# eingerichtet hast. Die certbot-Einträge (HTTPS) bleiben dabei unverändert.
# =====================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten: sudo bash scripts/nginx-upload-groesse.sh"
  exit 1
fi

DATEI=""
for d in /etc/nginx/sites-available/sacrelernen.conf /etc/nginx/conf.d/sacrelernen.conf; do
  [[ -f "$d" ]] && DATEI="$d"
done
if [[ -z "$DATEI" ]]; then
  echo "Keine nginx-Datei von Prepped gefunden. (Läuft bei dir Caddy? Dann ist nichts zu tun.)"
  exit 0
fi

if grep -q 'client_max_body_size 210m' "$DATEI"; then
  echo "In $DATEI ist die Upload-Grenze schon richtig (210 MB)."
  exit 0
fi

cp "$DATEI" "$DATEI.bak-$(date +%Y%m%d%H%M%S)"
if grep -q 'client_max_body_size' "$DATEI"; then
  # alte Grenze (z. B. 30m) anheben
  sed -i -E 's/client_max_body_size[[:space:]]+[^;]+;/client_max_body_size 210m;/' "$DATEI"
else
  # in jeden server-Block direkt nach server_name einfügen
  sed -i -E 's/^([[:space:]]*server_name[^;]*;)/\1\n    client_max_body_size 210m;/' "$DATEI"
fi

if nginx -t; then
  systemctl reload nginx
  echo "Fertig: Uploads bis 210 MB (Videos) sind jetzt erlaubt."
else
  echo "nginx meldet einen Fehler, alte Datei wird wiederhergestellt."
  cp "$(ls -1t "$DATEI".bak-* | head -1)" "$DATEI"
  exit 1
fi
