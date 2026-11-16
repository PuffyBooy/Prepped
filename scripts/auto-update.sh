#!/usr/bin/env bash
# =====================================================================
# auto-update.sh – schaut auf GitHub nach neuem Code und spielt ihn ein.
#
# Läuft automatisch alle 2 Minuten (eingerichtet mit
#   sudo bash scripts/auto-update-einrichten.sh
# ). Gibt es auf dem Zweig "main" einen neuen Stand, startet es
# scripts/deploy.sh (holen, bauen, Datenbank migrieren, neu starten).
#
# - Ist nichts Neues da, passiert gar nichts (kostet fast nichts).
# - Schlägt das Einspielen fehl, läuft die alte Version einfach weiter.
#   Derselbe kaputte Stand wird nicht alle 2 Minuten neu versucht,
#   erst der nächste Push auf GitHub wieder.
#
# Bei jedem Lauf kümmert sich scripts/server-pflege.sh außerdem um Backups
# (jede Nacht und auf Knopfdruck im Admin) und meldet den Zustand des Servers
# an die Seite Admin → System.
#
# Was passiert ist, siehst du mit:  journalctl -u prepped-update -n 50
# =====================================================================
set -euo pipefail

# Alles steht in einer Funktion: deploy.sh holt neuen Code und ersetzt dabei auch diese Datei.
# So hat bash das ganze Skript schon gelesen, bevor es sich ändert.
main() {

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"

ZWEIG="${AUTO_UPDATE_ZWEIG:-main}"
FEHLER_DATEI="$PROJEKT/.auto-update-fehlgeschlagen"

# Läuft gerade schon ein Update (z. B. ein langer Build)? Dann diesmal nichts tun.
exec 9>"$PROJEKT/.auto-update.lock"
flock -n 9 || exit 0

# Backups und Zustand des Servers (Fehler dabei stoppen das Update nicht)
bash scripts/server-pflege.sh || true

AKTUELL="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$AKTUELL" != "$ZWEIG" ]]; then
  echo "Am Server ist der Zweig \"$AKTUELL\" ausgecheckt, nicht \"$ZWEIG\". Kein automatisches Update."
  exit 0
fi

git fetch --quiet origin "$ZWEIG"
LOKAL="$(git rev-parse HEAD)"
NEU="$(git rev-parse "origin/$ZWEIG")"

[[ "$LOKAL" == "$NEU" ]] && exit 0

if [[ -f "$FEHLER_DATEI" && "$(cat "$FEHLER_DATEI")" == "$NEU" ]]; then
  # Diesen Stand haben wir schon probiert und er ist fehlgeschlagen.
  exit 0
fi

echo "Neuer Stand auf GitHub: ${LOKAL:0:7} → ${NEU:0:7}"
git log --oneline "$LOKAL..$NEU" | head -10 || true

if bash scripts/deploy.sh; then
  rm -f "$FEHLER_DATEI"
  echo "Update fertig: jetzt läuft ${NEU:0:7}."
else
  echo "$NEU" >"$FEHLER_DATEI"
  echo "Update FEHLGESCHLAGEN. Die bisherige Version läuft weiter."
  echo "Von Hand nachsehen:  cd $PROJEKT && bash scripts/deploy.sh"
  exit 1
fi
}

main "$@"; exit $?
