#!/usr/bin/env bash
# =====================================================================
# installation.sh – die Namen DIESER Installation (zum Einbinden, nicht zum Ausführen).
#
#   PROJEKT=…; cd "$PROJEKT"; . scripts/installation.sh
#
# Auf einem Server können mehrere Prepped-Installationen nebeneinander laufen (z. B. ~/SacreLernen und ~/Prepped,
# siehe docs/server-zwei-installationen.md). Alles, was es auf dem Server nur einmal geben darf, hängt darum am
# Namen der Installation:
#
#   INSTALLATION   COMPOSE_PROJECT_NAME (Umgebung oder .env), sonst wie bei docker compose der Ordnername
#                  (klein, nur a–z 0–9 _ -): ~/SacreLernen → „sacrelernen“
#   BILD           Image der App                       sacrelernen-app      (docker-compose.yml: APP_BILD)
#   NEU_NAME       Zwischen-Container beim Update      sacrelernen-app-neu  (scripts/deploy.sh)
#   DIENST         systemd-Dienst fürs Auto-Update     prepped-update@sacrelernen
#   TEST_PROJEKT   Compose-Projekt des Testsystems     sacrelernen-test     (Netz: TEST_NETZ)
#   PROBE          Wegwerf-Datenbank beim Wiederherstellungstest (scripts/sicherung.sh)
#   BAU_SPERRE     gemeinsame Sperre aller Installationen im selben Ordner (~): nie zwei Builds gleichzeitig
#   BILD_QUELLE    fertiges Image von GitHub (APP_BILD_QUELLE in der .env), leer = am Server bauen
#
# Was zu gespeicherten Daten gehört (Backup-Dateien, verschlüsselte Sicherung am zweiten Server), behält bei einer
# Installation OHNE COMPOSE_PROJECT_NAME in der .env die bisherigen Namen – so finden „Zurück“, restore.sh und die
# Sicherung am zweiten Server alles wieder:
#
#   ALTE_NAMEN=1   BACKUP_PRAEFIX=sacrelernen  DATEIEN_PRAEFIX=mitschriften  RESTIC_ORDNER=verschluesselt
#                  RESTIC_HOST=prepped  RESTIC_CACHE=prepped-restic-cache
#   sonst (z. B. COMPOSE_PROJECT_NAME=prepped):
#                  BACKUP_PRAEFIX=prepped  DATEIEN_PRAEFIX=prepped-mitschriften  RESTIC_ORDNER=verschluesselt-prepped
#                  RESTIC_HOST=prepped  RESTIC_CACHE=restic-cache-prepped
#
# Dateinamen der Backups: <BACKUP_PRAEFIX>-<zeit>.dump und <DATEIEN_PRAEFIX>-<zeit>.tar.gz
# =====================================================================

_inst_wert() { grep -E "^$1=" "$PROJEKT/.env" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r"'"'" || true; }

ALTE_NAMEN=0
INSTALLATION="${COMPOSE_PROJECT_NAME:-$(_inst_wert COMPOSE_PROJECT_NAME)}"
if [[ -z $INSTALLATION ]]; then
  ALTE_NAMEN=1
  # wie docker compose: Ordnername, klein, nur a–z 0–9 _ - (vorne nur Buchstabe oder Ziffer)
  INSTALLATION="$(basename "$PROJEKT" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9_-' | sed 's/^[_-]*//')"
  [[ -n $INSTALLATION ]] || INSTALLATION=sacrelernen
fi

BILD="$INSTALLATION-app"
# docker-compose.yml nimmt APP_BILD für app und worker (auch im Testsystem, das einen anderen Projektnamen hat)
export APP_BILD="$BILD"
NEU_NAME="$INSTALLATION-app-neu"

# Fertiges Image von GitHub statt am Server bauen (docs/server-image-von-github.md): APP_BILD_QUELLE in der .env, z. B.
#   APP_BILD_QUELLE=ghcr.io/puffybooy/prepped
# GitHub baut es bei jedem Push auf die Zweige in BILD_ZWEIGE (.github/workflows/image.yml) und taggt es mit dem vollen
# Commit-SHA. Leer = am Server bauen wie bisher.
BILD_QUELLE="${APP_BILD_QUELLE:-$(_inst_wert APP_BILD_QUELLE)}"
BILD_ZWEIGE="main sacre-coeur test test-sc"
bild_zweig() { [[ " $BILD_ZWEIGE " == *" $1 "* ]]; }
# Gibt es das Image für diesen Commit schon auf GitHub? (fragt nur nach, lädt nichts herunter)
bild_da() { [[ -n $BILD_QUELLE ]] && docker manifest inspect "$BILD_QUELLE:$1" >/dev/null 2>&1; }
# Image für einen Commit holen und als $BILD:<tag> ablegen. Wartet bis zu <sekunden> (Standard 0 = ein Versuch), bis
# GitHub es fertig gebaut hat. Klappt es nicht, steht der Grund in BILD_FEHLER.
bild_holen() { # commit tag [sekunden]
  local commit=$1 quelle="$BILD_QUELLE:$1" bis antwort=""
  bis=$(( $(date +%s) + ${3:-0} ))
  BILD_FEHLER=""
  while :; do
    if antwort="$(docker pull -q "$quelle" 2>&1)"; then
      docker tag "$quelle" "$BILD:$2" || { BILD_FEHLER="Image $quelle geholt, aber nicht als $BILD:$2 ablegbar."; return 1; }
      # nur den langen Namen wegnehmen – das Image selbst bleibt als $BILD:<tag>
      docker rmi "$quelle" >/dev/null 2>&1 || true
      return 0
    fi
    # falscher Prozessor: Warten hilft nicht
    [[ $antwort == *"no matching manifest"* ]] && break
    (( $(date +%s) < bis )) || break
    sleep 30
  done
  antwort="$(printf '%s' "$antwort" | tr '\n' ' ' | cut -c1-160)"
  case $antwort in
    *"no matching manifest"*)
      BILD_FEHLER="Das Image von GitHub passt nicht zum Prozessor dieses Servers ($(uname -m)) – auf GitHub die Variable BILD_PLATTFORM setzen (docs/server-image-von-github.md). ($antwort)" ;;
    *nauthorized* | *denied* | *"no basic auth"* | *credentials*)
      BILD_FEHLER="Kein Zugriff auf $quelle: Server nicht bei ghcr.io angemeldet oder Schlüssel abgelaufen – als $(id -un): docker login ghcr.io (docs/server-image-von-github.md). ($antwort)" ;;
    *)
      BILD_FEHLER="Image für ${commit:0:7} ist nicht auf GitHub abrufbar (Workflow „Image“ für diesen Commit fehlgeschlagen oder nicht gelaufen?). ($antwort)" ;;
  esac
  return 1
}
DIENST="prepped-update@$INSTALLATION"
TEST_PROJEKT="$INSTALLATION-test"
TEST_NETZ="$INSTALLATION-test-netz"
PROBE="$INSTALLATION-wiederherstellungstest"
BAU_SPERRE="${PREPPED_BAU_SPERRE:-$(dirname "$PROJEKT")/.prepped-bauen.lock}"

if [[ $ALTE_NAMEN == 1 ]]; then
  BACKUP_PRAEFIX=sacrelernen
  DATEIEN_PRAEFIX=mitschriften
  RESTIC_ORDNER=verschluesselt
  RESTIC_HOST=prepped
  RESTIC_CACHE=prepped-restic-cache
else
  BACKUP_PRAEFIX="$INSTALLATION"
  DATEIEN_PRAEFIX="$INSTALLATION-mitschriften"
  RESTIC_ORDNER="verschluesselt-$INSTALLATION"
  RESTIC_HOST="$INSTALLATION"
  RESTIC_CACHE="restic-cache-$INSTALLATION"
fi

# Ports und Adressen
APP_PORT="$(_inst_wert APP_PORT)"; APP_PORT="${APP_PORT:-3010}"
# Testsystem: Port APP_PORT + 10 und test.DOMAIN – oder TEST_PORT / TEST_DOMAIN aus der .env
# (Sacré Coeur neben dem neuen Prepped: TEST_PORT=3011, TEST_DOMAIN=test-sc.prepped.at, weil 3020 das neue Prepped hat)
TEST_PORT="$(_inst_wert TEST_PORT)"
[[ $TEST_PORT =~ ^[0-9]+$ ]] || TEST_PORT=$((APP_PORT + 10))
TEST_DOMAIN="$(_inst_wert TEST_DOMAIN)"
[[ -n $TEST_DOMAIN ]] || TEST_DOMAIN="test.$(_inst_wert DOMAIN)"

# Gemeinsames Docker-Netz der Installationen (gemeinsamer Login, Etappe 0c): docker-compose.intern.yml hängt die App
# hinein, eingeschaltet über COMPOSE_FILE in der .env. Legt das Netz an, falls diese Installation es nutzt und es fehlt.
INTERN_NETZ=prepped-intern
intern_netz() {
  [[ "$(_inst_wert COMPOSE_FILE)" == *docker-compose.intern.yml* ]] || return 0
  docker network inspect "$INTERN_NETZ" >/dev/null 2>&1 || docker network create "$INTERN_NETZ" >/dev/null
}

# Backup-Dateien dieser Installation (neueste zuerst)
backups_db() { ls -1t "${1:-backups}/$BACKUP_PRAEFIX"-[0-9]*.dump 2>/dev/null || true; }
backups_dateien() { ls -1t "${1:-backups}/$DATEIEN_PRAEFIX"-[0-9]*.tar.gz 2>/dev/null || true; }
# zur Datenbank-Sicherung gehörende Kopie der Dateien (gleicher Zeitstempel)
dateien_zu() { # pfad/…/<praefix>-<zeit>.dump → pfad/…/<dateien-praefix>-<zeit>.tar.gz
  local zeit
  zeit="$(basename "$1" .dump | sed -E 's/^.*-([0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{6})$/\1/')"
  printf '%s/%s-%s.tar.gz\n' "$(dirname "$1")" "$DATEIEN_PRAEFIX" "$zeit"
}
