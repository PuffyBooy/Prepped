#!/usr/bin/env bash
# =====================================================================
# deploy.sh – holt den neuesten Stand aus Git und startet die Seite neu.
#
# Benutzen nach jeder Änderung (z. B. neues Thema committet und gepusht):
#   bash scripts/deploy.sh
#
# Schritte:
#   1. git pull            → neuesten Code und neue Inhalte holen
#   2. docker compose build → App-Container neu bauen (mit den neuen Inhalten)
#   3. Datenbank starten und Migrationen ausführen (neue Tabellen/Spalten)
#   4. alle Container (neu) starten
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

if [[ ! -f .env ]]; then
  echo "Es gibt noch keine .env. Zuerst: sudo bash scripts/install.sh"
  exit 1
fi

schritt() { echo; echo "==> $*"; }

# Mit SKIP_PULL=1 wird nichts aus Git geholt (praktisch zum lokalen Testen).
if [[ -z "${SKIP_PULL:-}" ]]; then
  schritt "1/4 Neuesten Stand aus Git holen"
  git pull --ff-only
else
  schritt "1/4 git pull übersprungen (SKIP_PULL=1)"
fi

schritt "2/4 App-Container bauen (kann ein paar Minuten dauern)"
docker compose build app

schritt "3/4 Datenbank starten und Migrationen ausführen"
docker compose up -d --wait db
docker compose run --rm --no-deps app npm run -s db:migrate

schritt "4/4 Alles starten"
docker compose up -d --remove-orphans

# Alte, nicht mehr benutzte Container-Images wegräumen (spart Speicherplatz)
docker image prune -f >/dev/null

echo
docker compose ps
echo
DOMAIN="$(grep -E '^DOMAIN=' .env | cut -d= -f2-)"
if grep -qE '^COMPOSE_PROFILES=.*caddy' .env; then
  echo "Fertig! Die Seite läuft unter: https://$DOMAIN"
else
  APP_PORT="$(grep -E '^APP_PORT=' .env | cut -d= -f2- || true)"
  echo "Fertig! Die App läuft intern auf 127.0.0.1:${APP_PORT:-3010}."
  echo "Erreichbar unter https://$DOMAIN, sobald nginx eingerichtet ist (einmalig: sudo bash scripts/nginx-einrichten.sh)."
  # Ältere nginx-Einrichtung ohne Upload-Grenze? Dann scheitern größere Mitschriften.
  for f in /etc/nginx/sites-available/sacrelernen.conf /etc/nginx/conf.d/sacrelernen.conf; do
    if [[ -r "$f" ]] && ! grep -q 'X-Prepped-Upload-Max' "$f"; then
      echo
      echo "Hinweis: Damit Videos bis 500 MB hochgeladen werden können, einmalig ausführen:"
      echo "  sudo bash scripts/nginx-upload-groesse.sh 510"
      echo "(Andere Grenze? Admin → Einstellungen → Material & Videos zeigt den passenden Befehl.)"
    fi
  done
fi
