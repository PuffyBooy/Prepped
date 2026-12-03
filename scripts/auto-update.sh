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
#
# Erst grüne Tests, dann einspielen: Ein neuer Stand kommt erst, wenn auf GitHub der Check „Tests fertig“
# (.github/workflows/tests.yml) für genau diesen Commit grün ist. Rot → bleibt draußen (Hinweis im Admin), bis ein
# neuer Push kommt oder die Tests auf GitHub doch noch grün werden. Läuft noch → wartet. Notausgang: Gibt es 3 Stunden
# nach dem Commit gar keinen Testlauf oder ist GitHub seit 3 Stunden nicht erreichbar, wird trotzdem eingespielt.
# „Jetzt aktualisieren“ und „Zurück“ im Admin warten nicht. Abschalten: AUTO_UPDATE_TESTS_ABWARTEN=nein in der .env.
# Abgefragt wird die öffentliche GitHub-API ohne Schlüssel (höchstens alle 4 Minuten, nur solange etwas Neues wartet).
#
# Fertiges Image von GitHub (APP_BILD_QUELLE in der .env, docs/server-image-von-github.md): Nach grünen Tests wird
# zusätzlich gewartet, bis GitHub das Image für den Commit fertig gebaut hat (alle 2 Minuten nachsehen, Hinweis im Admin) –
# deploy.sh lädt es dann nur noch herunter. Ist es nach 30 Minuten noch nicht da, versucht deploy.sh es ein letztes Mal
# und meldet den Grund (z. B. Anmeldung bei ghcr.io abgelaufen); die bisherige Version läuft weiter.
#
# Testsystem, das einem Zweig folgt (Admin → Updates → „Test-Zweig ansehen“): Am Ende jedes Laufs schaut
# scripts/testsystem.sh nachziehen im Hintergrund nach neuen Commits auf diesem Zweig und spielt sie dort ein.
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
# Warum ein neuer Stand (noch) nicht eingespielt wird – für Admin → Updates (ART=wartet|rot, TEXT=…)
WARTET=backups/.update-wartet
# Merkzettel der GitHub-Abfrage: <commit> <ergebnis> <zeit der abfrage>; seit wann GitHub nicht antwortet
TESTS_STAND=backups/.update-tests
GITHUB_WEG=backups/.update-github-weg
# seit wann auf das fertige Image gewartet wird: <commit> <zeit>
BILD_WARTET=backups/.update-bild-wartet
TESTS_ABWARTEN="${AUTO_UPDATE_TESTS_ABWARTEN:-$(_inst_wert AUTO_UPDATE_TESTS_ABWARTEN)}"
mkdir -p backups

# Läuft gerade schon ein Update (z. B. ein langer Build)? Dann diesmal nichts tun.
exec 9>"$PROJEKT/.auto-update.lock"
flock -n 9 || exit 0

# Am Ende jedes Laufs: Testsystem auf seinem Zweig nachziehen – im Hintergrund, ohne die Sperre dieses Laufs (fd 9)
# und nur, wenn gerade kein anderer Auftrag am Testsystem arbeitet (gleiche Sperre wie in server-pflege.sh).
# Steht ein echtes Update an, wird es vorher in diesem Lauf eingespielt (NACHZIEHEN=0, falls es warten muss).
NACHZIEHEN=1
testsystem_nachziehen() {
  [[ $NACHZIEHEN == 1 && -f scripts/testsystem.sh ]] || return 0
  ( exec 9>&-; setsid nohup flock -n backups/.testsystem.lock bash scripts/testsystem.sh nachziehen >>backups/testsystem.log 2>&1 </dev/null & ) || true
}
trap testsystem_nachziehen EXIT

# Grund fürs Warten merken; ins Protokoll (journalctl) nur, wenn er sich ändert – nicht alle 2 Minuten
warten_merken() { # art text
  if [[ "$(sed -n 's/^TEXT=//p' "$WARTET" 2>/dev/null)" != "$2" ]]; then echo "$2"; fi
  printf 'ART=%s\nTEXT=%s\n' "$1" "$2" >"$WARTET"
}

# Sind auf GitHub die Tests für diesen Commit grün? 0 = einspielen, 1 = warten (Grund steht in $WARTET)
tests_gruen() { # commit
  local sha=$1 kurz=${1:0:7} jetzt repo antwort werte weg_seit gruen=0 hart=0 offen=0 nicht_gruen=0 alt_sha="" alt_erg="" alt_zeit=0 commit_zeit
  jetzt=$(date +%s)
  # owner/repo aus der Adresse von origin: https://github.com/a/b(.git), ssh://git@github.com/a/b, git@github.com:a/b.git
  # (auch mit einem SSH-Kurznamen für den Deploy-Key wie git@github-prepped:a/b.git)
  repo="$(git remote get-url origin 2>/dev/null | sed -E 's#^(https?://([^@/]*@)?github\.com/|ssh://git@github\.com(:[0-9]+)?/|git@[A-Za-z0-9._-]+:)##; s#\.git$##; s#/+$##')"
  if [[ ! $repo =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]]; then
    echo "Tests auf GitHub nicht abfragbar (origin ist kein GitHub-Repository) – ${kurz} wird ohne Testergebnis eingespielt."
    return 0
  fi
  [[ -f $TESTS_STAND ]] && read -r alt_sha alt_erg alt_zeit <"$TESTS_STAND" || true
  [[ $alt_zeit =~ ^[0-9]+$ ]] || alt_zeit=0
  # nicht bei jedem Lauf fragen (GitHub erlaubt ohne Schlüssel 60 Abfragen pro Stunde – für beide Installationen):
  # wartend höchstens alle 4 Minuten, rot alle 15 (falls die Tests auf GitHub neu gestartet und doch grün werden)
  if [[ $alt_sha == "$sha" ]]; then
    if [[ $alt_erg == rot ]] && (( jetzt - alt_zeit < 900 )); then return 1; fi
    if [[ $alt_erg == wartet ]] && (( jetzt - alt_zeit < 230 )); then return 1; fi
  fi
  if ! antwort="$(curl -fsS -m 20 -H 'Accept: application/vnd.github+json' -H 'User-Agent: prepped-auto-update' \
    "https://api.github.com/repos/$repo/commits/$sha/check-runs?check_name=Tests%20fertig&per_page=20" 2>/dev/null)" ||
    ! grep -qE '"total_count"[[:space:]]*:' <<<"$antwort"; then
    # GitHub nicht erreichbar (oder Abfrage-Grenze erreicht): warten – aber nicht ewig
    weg_seit="$(head -c 12 "$GITHUB_WEG" 2>/dev/null | tr -cd '0-9' || true)"
    [[ -n $weg_seit ]] || { weg_seit=$jetzt; echo "$jetzt" >"$GITHUB_WEG"; }
    printf '%s wartet %s\n' "$sha" "$jetzt" >"$TESTS_STAND"
    if (( jetzt - weg_seit >= 3 * 3600 )); then
      echo "GitHub ist seit über 3 Stunden nicht erreichbar – spiele ${kurz} ohne Testergebnis ein."
      return 0
    fi
    warten_merken wartet "Neuer Stand ${kurz} wartet auf die Tests: GitHub ist gerade nicht erreichbar."
    return 1
  fi
  rm -f "$GITHUB_WEG"
  # ohne jq: nur die Felder status und conclusion der Check-Runs („statuses“ der App-Rechte passen nicht)
  werte="$(tr -d '\r\n' <<<"$antwort" | grep -oE '"(status|conclusion)"[[:space:]]*:[[:space:]]*("[a-z_]*"|null)' |
    sed -E 's/^"([a-z]+)"[[:space:]]*:[[:space:]]*"?([a-z_]*)"?$/\1=\2/' || true)"
  gruen=$(grep -c '^conclusion=success$' <<<"$werte" || true)
  hart=$(grep -cE '^conclusion=(failure|timed_out|startup_failure|action_required)$' <<<"$werte" || true)
  nicht_gruen=$(grep '^conclusion=' <<<"$werte" | grep -cvE '=(success|null)$' || true)
  offen=$(grep -cE '^status=(queued|in_progress|waiting|requested|pending)$' <<<"$werte" || true)
  if (( gruen > 0 && hart == 0 )); then
    [[ $alt_sha == "$sha" && $alt_erg != gruen ]] && echo "Tests auf GitHub sind grün für ${kurz}."
    printf '%s gruen %s\n' "$sha" "$jetzt" >"$TESTS_STAND"
    rm -f "$WARTET"
    return 0
  fi
  if (( offen > 0 )); then
    printf '%s wartet %s\n' "$sha" "$jetzt" >"$TESTS_STAND"
    warten_merken wartet "Neuer Stand ${kurz} wartet auf die Tests auf GitHub (laufen noch)."
    return 1
  fi
  if (( nicht_gruen > 0 )); then
    printf '%s rot %s\n' "$sha" "$jetzt" >"$TESTS_STAND"
    warten_merken rot "Tests auf GitHub sind rot für ${kurz} – nicht eingespielt. Die bisherige Version läuft weiter („Jetzt aktualisieren“ spielt trotzdem ein)."
    return 1
  fi
  # noch gar kein Testlauf: warten – ist der Commit aber schon über 3 Stunden alt, kommt wohl keiner mehr
  commit_zeit="$(git log -1 --format=%ct "$sha" 2>/dev/null || echo "$jetzt")"
  if (( jetzt - commit_zeit >= 3 * 3600 )); then
    echo "Kein Testlauf „Tests fertig“ für ${kurz} auf GitHub (Commit älter als 3 Stunden) – spiele ohne Testergebnis ein."
    printf '%s ohne %s\n' "$sha" "$jetzt" >"$TESTS_STAND"
    rm -f "$WARTET"
    return 0
  fi
  printf '%s wartet %s\n' "$sha" "$jetzt" >"$TESTS_STAND"
  warten_merken wartet "Neuer Stand ${kurz} wartet auf die Tests auf GitHub (noch nicht gestartet)."
  return 1
}

# Ist das fertige Image von GitHub für diesen Commit da? 0 = einspielen, 1 = warten (nur mit APP_BILD_QUELLE)
bild_bereit() { # commit
  local sha=$1 jetzt alt_sha="" seit=""
  jetzt=$(date +%s)
  if bild_da "$sha"; then rm -f "$BILD_WARTET"; return 0; fi
  [[ -f $BILD_WARTET ]] && read -r alt_sha seit <"$BILD_WARTET" || true
  if [[ $alt_sha != "$sha" || ! $seit =~ ^[0-9]+$ ]]; then seit=$jetzt; printf '%s %s\n' "$sha" "$jetzt" >"$BILD_WARTET"; fi
  if (( jetzt - seit >= 1800 )); then
    echo "Das Image für ${sha:0:7} ist seit 30 Minuten nicht auf GitHub abrufbar – letzter Versuch, deploy.sh meldet den Grund."
    rm -f "$BILD_WARTET"
    # nicht nochmal 20 Minuten warten
    export APP_BILD_WARTEN=60
    return 0
  fi
  warten_merken wartet "Neuer Stand ${sha:0:7} wartet auf das fertige Image von GitHub (wird dort gebaut, dauert ein paar Minuten)."
  return 1
}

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
  rm -f "$WARTET"
  echo "Am Server ist der Zweig \"$AKTUELL\" ausgecheckt, nicht \"$ZWEIG\". Kein automatisches Update."
  exit 0
fi

LOKAL="$(git rev-parse HEAD)"
NEU="$(git rev-parse "origin/$ZWEIG")"
[[ "$LOKAL" == "$NEU" ]] && { rm -f backups/.update-jetzt "$WARTET"; exit 0; }

# „nur auf Knopfdruck“: erst einspielen, wenn im Admin „Jetzt aktualisieren“ gedrückt wurde
MODUS="$(grep -E '^MODUS=' backups/.update.conf 2>/dev/null | cut -d= -f2 | tr -d '\r' || true)"
JETZT=0; [[ -f backups/.update-jetzt ]] && JETZT=1
if [[ "$MODUS" == knopf && $JETZT == 0 ]]; then rm -f "$WARTET"; exit 0; fi

if [[ $JETZT == 0 && -f "$FEHLER_DATEI" && "$(cat "$FEHLER_DATEI")" == "$NEU" ]]; then
  # Diesen Stand haben wir schon probiert und er ist fehlgeschlagen.
  exit 0
fi
# Erst einspielen, wenn die Tests auf GitHub für diesen Stand grün sind („Jetzt aktualisieren“ wartet nicht)
case "${TESTS_ABWARTEN,,}" in
  nein | aus | no | false | 0) rm -f "$WARTET" ;;
  *) if [[ $JETZT == 0 ]] && ! tests_gruen "$NEU"; then exit 0; fi ;;
esac
# Fertiges Image von GitHub: erst einspielen, wenn es da ist („Jetzt aktualisieren“: deploy.sh wartet selbst darauf)
if [[ -n $BILD_QUELLE && $JETZT == 0 ]] && ! bild_bereit "$NEU"; then exit 0; fi
# Baut gerade eine andere Installation auf diesem Server? Dann beim nächsten Lauf (in 2 Minuten) –
# so wartet nicht ein Dienst eine halbe Stunde auf den anderen. deploy.sh nimmt die Sperre dann selbst.
if ! flock -n "$BAU_SPERRE" true 2>/dev/null; then
  echo "Neuer Stand ${NEU:0:7} wartet: eine andere Installation baut gerade. Nächster Versuch in 2 Minuten."
  # das echte Update kommt vor dem Testsystem dran
  NACHZIEHEN=0
  exit 0
fi
rm -f backups/.update-jetzt "$WARTET" "$BILD_WARTET"

echo "Neuer Stand auf GitHub: ${LOKAL:0:7} → ${NEU:0:7}"
git log --oneline "$LOKAL..$NEU" | head -10 || true

# genau den geprüften Stand einspielen (nicht, was inzwischen vielleicht schon wieder neu auf GitHub ist)
if DEPLOY_COMMIT="$NEU" bash scripts/deploy.sh; then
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
