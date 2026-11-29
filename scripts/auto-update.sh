#!/usr/bin/env bash
# =====================================================================
# auto-update.sh – schaut auf GitHub nach neuem Code und spielt ihn ein.
#
# Läuft automatisch alle 2 Minuten für den Zweig, der am Server ausgecheckt ist (eingerichtet mit
#   sudo bash scripts/auto-update-einrichten.sh
# ). Gibt es auf diesem Zweig einen neuen Stand, startet es
# scripts/deploy.sh (holen, sichern, bauen, Datenbank migrieren, austauschen ohne Lücke).
#
# - Admin → Einstellungen → Updates: „automatisch“ (Standard) oder „nur auf Knopfdruck“.
#   Dort stehen auch die neuen Änderungen, „Jetzt aktualisieren“ und „Zurück zur vorigen Version“.
# - Ist nichts Neues da, passiert gar nichts (kostet fast nichts).
# - Schlägt das Einspielen fehl, läuft die alte Version einfach weiter.
#   Derselbe kaputte Stand wird nicht alle 2 Minuten neu versucht,
#   erst der nächste Push auf GitHub wieder (oder „Jetzt aktualisieren“).
#
# Bei jedem Lauf kümmert sich scripts/server-pflege.sh außerdem um Backups
# (jede Nacht und auf Knopfdruck im Admin) und meldet den Zustand des Servers
# an die Seite Admin → System.
#
# Was passiert ist, siehst du mit:  journalctl -u prepped-update@<name> -n 50
#   (<name> = Name der Installation, z. B. sacrelernen oder prepped – zeigt auto-update-einrichten.sh an)
#
# Zwei Installationen auf einem Server: jede hat ihren eigenen Timer und Zweig. Gebaut wird nie gleichzeitig
# (gemeinsame Sperre in deploy.sh) – baut gerade die andere, kommt diese 2 Minuten später dran.
# =====================================================================
set -euo pipefail

# Alles steht in einer Funktion: deploy.sh holt neuen Code und ersetzt dabei auch diese Datei.
# So hat bash das ganze Skript schon gelesen, bevor es sich ändert.
main() {

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT"
. scripts/installation.sh

# Welcher Zweig? Der, der am Server ausgecheckt ist (Sacré Coeur: sacre-coeur, neues Prepped: main).
# Mit AUTO_UPDATE_ZWEIG fest vorgeben (Umgebung, z. B. aus dem systemd-Dienst, oder .env);
# ohne ausgecheckten Zweig (losgelöster Stand) gilt main.
ZWEIG="${AUTO_UPDATE_ZWEIG:-$(_inst_wert AUTO_UPDATE_ZWEIG)}"
[[ -n "$ZWEIG" ]] || ZWEIG="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
[[ -z "$ZWEIG" || "$ZWEIG" == HEAD ]] && ZWEIG=main
FEHLER_DATEI="$PROJEKT/.auto-update-fehlgeschlagen"
mkdir -p backups

# Läuft gerade schon ein Update (z. B. ein langer Build)? Dann diesmal nichts tun.
exec 9>"$PROJEKT/.auto-update.lock"
flock -n 9 || exit 0

AKTUELL="$(git rev-parse --abbrev-ref HEAD)"
AUF_ZWEIG=0
if [[ "$AKTUELL" == "$ZWEIG" ]]; then
  AUF_ZWEIG=1
  git fetch --quiet origin "$ZWEIG" || true
  # neue Änderungen für Admin → Updates (Hash|Zeit|Text, höchstens 30)
  git log --format='%h|%cI|%s' "HEAD..origin/$ZWEIG" 2>/dev/null | head -30 >backups/.update-neu || true
else
  : >backups/.update-neu
fi

# Backups, Aufträge aus dem Admin-Panel, Zustand des Servers (Fehler dabei stoppen das Update nicht)
bash scripts/server-pflege.sh || true

# „Zurück zur vorigen Version“ (Admin → Updates)
if [[ -f backups/.update-zurueck-jetzt ]]; then
  rm -f backups/.update-zurueck-jetzt
  bash scripts/deploy.sh --vorher || true
  bash scripts/server-pflege.sh || true
  exit 0
fi

if [[ $AUF_ZWEIG == 0 ]]; then
  echo "Am Server ist der Zweig \"$AKTUELL\" ausgecheckt, nicht \"$ZWEIG\". Kein automatisches Update."
  exit 0
fi

LOKAL="$(git rev-parse HEAD)"
NEU="$(git rev-parse "origin/$ZWEIG")"
[[ "$LOKAL" == "$NEU" ]] && { rm -f backups/.update-jetzt; exit 0; }

# „nur auf Knopfdruck“: erst einspielen, wenn im Admin „Jetzt aktualisieren“ gedrückt wurde
MODUS="$(grep -E '^MODUS=' backups/.update.conf 2>/dev/null | cut -d= -f2 | tr -d '\r' || true)"
JETZT=0; [[ -f backups/.update-jetzt ]] && JETZT=1
if [[ "$MODUS" == knopf && $JETZT == 0 ]]; then exit 0; fi

if [[ $JETZT == 0 && -f "$FEHLER_DATEI" && "$(cat "$FEHLER_DATEI")" == "$NEU" ]]; then
  # Diesen Stand haben wir schon probiert und er ist fehlgeschlagen.
  exit 0
fi
# Baut gerade eine andere Installation auf diesem Server? Dann beim nächsten Lauf (in 2 Minuten) –
# so wartet nicht ein Dienst eine halbe Stunde auf den anderen. deploy.sh nimmt die Sperre dann selbst.
if ! flock -n "$BAU_SPERRE" true 2>/dev/null; then
  echo "Neuer Stand ${NEU:0:7} wartet: eine andere Installation baut gerade. Nächster Versuch in 2 Minuten."
  exit 0
fi
rm -f backups/.update-jetzt

echo "Neuer Stand auf GitHub: ${LOKAL:0:7} → ${NEU:0:7}"
git log --oneline "$LOKAL..$NEU" | head -10 || true

if bash scripts/deploy.sh; then
  rm -f "$FEHLER_DATEI"
  echo "Update fertig: jetzt läuft ${NEU:0:7}."
else
  echo "$NEU" >"$FEHLER_DATEI"
  echo "Update FEHLGESCHLAGEN. Die bisherige Version läuft weiter."
  echo "Von Hand nachsehen:  cd $PROJEKT && bash scripts/deploy.sh"
fi
# Zustand gleich melden (neue Version, Ergebnis)
: >backups/.update-neu
git log --format='%h|%cI|%s' "HEAD..origin/$ZWEIG" 2>/dev/null | head -30 >backups/.update-neu || true
bash scripts/server-pflege.sh || true
}

main "$@"; exit $?
