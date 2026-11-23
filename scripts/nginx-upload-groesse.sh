#!/usr/bin/env bash
# =====================================================================
# nginx-upload-groesse.sh – stellt die Upload-Grenze von nginx für Prepped ein
# (Material, Mitschriften, Videos). Die Zahl zeigt Admin → Einstellungen → Material & Videos an.
#
#   sudo bash scripts/nginx-upload-groesse.sh 510      # Grenze in MB (Video-Grenze + 10)
#   sudo bash scripts/nginx-upload-groesse.sh          # ohne Zahl: 510 MB (passt zu Videos bis 500 MB)
#
# Nur nötig, wenn nginx vor Prepped läuft (scripts/nginx-einrichten.sh). Bei Caddy ist nichts zu tun.
# Die certbot-Einträge (HTTPS) bleiben dabei unverändert. Vorher wird eine Sicherung angelegt.
# =====================================================================
set -euo pipefail

MB="${1:-510}"
if ! [[ "$MB" =~ ^[0-9]+$ ]] || (( MB < 40 || MB > 2100 )); then
  echo "Bitte eine Zahl zwischen 40 und 2100 (MB) angeben, z. B.: sudo bash scripts/nginx-upload-groesse.sh 510"
  exit 1
fi

if [[ $EUID -ne 0 ]]; then
  echo "Bitte mit sudo starten: sudo bash scripts/nginx-upload-groesse.sh $MB"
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

if grep -qE "client_max_body_size[[:space:]]+${MB}m;" "$DATEI" && grep -qE "X-Prepped-Upload-Max[[:space:]]+${MB};" "$DATEI" && grep -q "proxy_request_buffering off" "$DATEI"; then
  echo "In $DATEI ist die Upload-Grenze schon richtig (${MB} MB)."
  exit 0
fi

cp "$DATEI" "$DATEI.bak-$(date +%Y%m%d%H%M%S)"

# 1) Grenze: vorhandene ersetzen, sonst nach server_name einfügen
if grep -q 'client_max_body_size' "$DATEI"; then
  sed -i -E "s/client_max_body_size[[:space:]]+[^;]+;/client_max_body_size ${MB}m;/" "$DATEI"
else
  sed -i -E "s/^([[:space:]]*server_name[^;]*;)/\1\n    client_max_body_size ${MB}m;/" "$DATEI"
fi
# 2) Prepped erfährt die Grenze (Anzeige im Admin-Panel)
if grep -q 'X-Prepped-Upload-Max' "$DATEI"; then
  sed -i -E "s/X-Prepped-Upload-Max[[:space:]]+[^;]+;/X-Prepped-Upload-Max ${MB};/" "$DATEI"
else
  sed -i -E "s/^([[:space:]]*)client_max_body_size[[:space:]]+${MB}m;/\1client_max_body_size ${MB}m;\n\1proxy_set_header X-Prepped-Upload-Max ${MB};/" "$DATEI"
fi
# 3) Uploads direkt an Prepped durchreichen statt erst in eine Zwischendatei
if ! grep -q 'proxy_request_buffering off' "$DATEI"; then
  sed -i -E "s/^([[:space:]]*)client_max_body_size[[:space:]]+${MB}m;/\1client_max_body_size ${MB}m;\n\1proxy_request_buffering off;/" "$DATEI"
fi

if nginx -t; then
  systemctl reload nginx
  echo "Fertig: Uploads bis ${MB} MB sind jetzt erlaubt. Admin → Einstellungen → Material & Videos zeigt das an."
else
  echo "nginx meldet einen Fehler, alte Datei wird wiederhergestellt."
  cp "$(ls -1t "$DATEI".bak-* | head -1)" "$DATEI"
  exit 1
fi
