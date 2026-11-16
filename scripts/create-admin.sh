#!/usr/bin/env bash
# =====================================================================
# create-admin.sh – legt deinen Admin-Account an.
#
#   bash scripts/create-admin.sh
#
# Gibt es den Benutzernamen schon, wird er zum Admin gemacht und bekommt
# das neue Passwort. So kommst du auch wieder rein, falls du dein
# Admin-Passwort vergessen hast.
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

read -r -p "Benutzername für den Admin (3–30 Zeichen, a–z, 0–9, . _ -): " ADMIN_BENUTZERNAME
read -r -p "E-Mail-Adresse (für „Passwort vergessen“): " ADMIN_EMAIL
read -r -s -p "Passwort (mind. 8 Zeichen, besser 12+): " ADMIN_PASSWORT
echo
read -r -s -p "Passwort wiederholen: " WIEDERHOLUNG
echo

if [[ "$ADMIN_PASSWORT" != "$WIEDERHOLUNG" ]]; then
  echo "Die Passwörter sind nicht gleich. Nichts geändert."
  exit 1
fi

# Die Werte werden als Umgebungsvariablen an den Container weitergegeben
# (nicht auf der Kommandozeile, damit das Passwort nicht in der Prozessliste steht).
export ADMIN_BENUTZERNAME ADMIN_PASSWORT ADMIN_EMAIL
docker compose up -d --wait db
docker compose run --rm --no-deps -e ADMIN_BENUTZERNAME -e ADMIN_PASSWORT -e ADMIN_EMAIL app npm run -s admin:erstellen
