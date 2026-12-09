#!/usr/bin/env bash
# =====================================================================
# schul-inhalte.sh – holt die Lerninhalte (Ordner inhalte/) einer Schul-Installation aus einem Git-Zweig in den
# Ordner schul-inhalte/ hier im Projekt. Gebraucht beim Umzug von Sacré Coeur auf main (docs/sacre-coeur-umzug.md):
# auf main ist inhalte/ leer, die Inhalte von Sacré Coeur liegen nur auf dem Zweig „sacre-coeur“.
#
#   bash scripts/schul-inhalte.sh                  holt inhalte/ vom Zweig sacre-coeur (nur, wenn es noch keine gibt)
#   bash scripts/schul-inhalte.sh --neu            ersetzt einen schon vorhandenen Ordner schul-inhalte/
#   bash scripts/schul-inhalte.sh --zweig NAME     anderer Zweig
#
# Danach in der .env:  SCHUL_INHALTE=./schul-inhalte
# docker-compose.yml hängt den Ordner dann nur lesbar in app und worker ein (/app/schul-inhalte) und setzt
# INHALTE_ORDNER darauf. Der Ordner steht in .gitignore – git checkout/pull lässt ihn in Ruhe.
# =====================================================================
set -euo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"
ZIEL=schul-inhalte
ZWEIG=sacre-coeur
NEU=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --neu) NEU=1 ;;
    --zweig) ZWEIG=${2:-}; shift ;;
    *) echo "Benutzung: bash scripts/schul-inhalte.sh [--neu] [--zweig NAME]"; exit 1 ;;
  esac
  shift
done
[[ $ZWEIG =~ ^[A-Za-z0-9._/-]+$ && $ZWEIG != -* && $ZWEIG != *..* ]] || { echo "Ungültiger Zweig-Name."; exit 1; }

if [[ -d $ZIEL && -n "$(ls -A "$ZIEL" 2>/dev/null)" && $NEU != 1 ]]; then
  echo "Der Ordner $ZIEL/ ist schon da ($(find "$ZIEL" -type f | wc -l) Dateien) – nichts geändert."
  echo "Neu holen (ersetzt ihn): bash scripts/schul-inhalte.sh --neu"
  exit 0
fi

# Zweig von GitHub holen (ausdrücklich, auch wenn der Server nur einen Zweig verfolgt); ohne Internet: lokaler Zweig
QUELLE=""
if git fetch --quiet origin "+refs/heads/$ZWEIG:refs/remotes/origin/$ZWEIG" 2>/dev/null; then
  QUELLE="origin/$ZWEIG"
elif git rev-parse --verify --quiet "$ZWEIG^{commit}" >/dev/null; then
  QUELLE="$ZWEIG"
  echo "GitHub nicht erreichbar – nehme den lokalen Zweig $ZWEIG."
else
  echo "Zweig „$ZWEIG“ gibt es weder auf GitHub noch hier."; exit 1
fi

NEU_ORDNER="$(mktemp -d "$PROJEKT/.schul-inhalte-neu.XXXXXX")"
trap 'rm -rf "$NEU_ORDNER"' EXIT
git archive "$QUELLE" inhalte | tar -x -C "$NEU_ORDNER"
[[ -d $NEU_ORDNER/inhalte ]] || { echo "Auf $QUELLE gibt es keinen Ordner inhalte/."; exit 1; }
# der Container läuft als Benutzer „node“: alles muss für alle lesbar sein
chmod -R a+rX "$NEU_ORDNER/inhalte"
chmod a+rx "$NEU_ORDNER/inhalte"

rm -rf "$ZIEL"
mv "$NEU_ORDNER/inhalte" "$ZIEL"
echo "Fertig: $(find "$ZIEL" -type f | wc -l) Dateien von $QUELLE ($(git rev-parse --short "$QUELLE")) in $ZIEL/."
echo "Fächer: $(find "$ZIEL" -mindepth 1 -maxdepth 1 -type d -printf '%f ' | sed 's/ $//')"
grep -q '^SCHUL_INHALTE=' .env 2>/dev/null || echo "Noch in die .env eintragen: SCHUL_INHALTE=./$ZIEL"
