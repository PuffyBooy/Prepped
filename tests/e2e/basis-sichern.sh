#!/usr/bin/env bash
# Grunddaten für die Tests neu schreiben (nur nötig, wenn Tests neue Grunddaten brauchen):
#   tests/e2e/basis-sichern.sh [DATENBANK-URL] [UPLOAD-ORDNER]
# Schreibt tests/e2e/basis/daten.sql (nur Daten, das Schema kommt aus den Migrationen) und kopiert die
# Dateien, auf die die Daten zeigen, nach tests/e2e/basis/uploads/. Flüchtiges (Sitzungen, Protokoll, KI-Kosten,
# Mail-Ausgang, Sperren) bleibt draußen. Geheimnisse in der Datenbank müssen mit dem Test-Schlüssel aus lauf.sh
# verschlüsselt sein.
set -euo pipefail
HIER=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HIER/../.." && pwd)
DB=${1:-${TEST_DATABASE_URL:-postgres://sl:sl@localhost:5432/sl}}
UP=${2:-$REPO/uploads}
ZIEL=$HIER/basis

mkdir -p "$ZIEL"
find "$ZIEL/uploads" -type f -delete 2>/dev/null || true
mkdir -p "$ZIEL/uploads/material" "$ZIEL/uploads/abgaben"

pg_dump --data-only --schema=public --disable-triggers --no-owner --no-privileges \
  --exclude-table-data=public.session --exclude-table-data=public.rate_limit \
  --exclude-table-data=public.login_fehlversuch --exclude-table-data=public.ki_nutzung \
  --exclude-table-data=public.mail_ausgang --exclude-table-data=public.protokoll \
  "$DB" | grep -v '^\\restrict\|^\\unrestrict' > "$ZIEL/daten.sql"

kopie() { [ -f "$UP/$1" ] && cp "$UP/$1" "$ZIEL/uploads/$1" || echo "fehlt: $1"; }
for d in $(psql "$DB" -Atc "select datei from material where coalesce(datei,'') <> ''"); do kopie "material/$d"; done
for d in $(psql "$DB" -Atc "select datei from abgabe_datei where coalesce(datei,'') <> ''"); do kopie "abgaben/$d"; done
for d in $(psql "$DB" -Atc "select datei from mitschrift where coalesce(datei,'') <> ''"); do kopie "$d"; done

echo "Grunddaten: $(wc -c < "$ZIEL/daten.sql") Bytes, $(find "$ZIEL/uploads" -type f | wc -l) Dateien"
