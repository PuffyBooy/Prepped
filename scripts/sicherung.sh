#!/usr/bin/env bash
# =====================================================================
# sicherung.sh – lückenlose Sicherung der Datenbank (Wiederherstellen auf die Minute).
#
# Die Datenbank legt jede abgeschlossene Änderungsdatei (WAL) gepackt im Volume „wal-archiv“ ab
# (siehe docker-compose.yml, spätestens alle 5 Minuten). Zusammen mit einer Grundsicherung lässt sich
# damit jeder Zeitpunkt seit der ältesten Grundsicherung wiederherstellen.
#
#   bash scripts/sicherung.sh grund            Grundsicherung → backups/grund-<zeit>.tar.gz (nachts, server-pflege.sh)
#   bash scripts/sicherung.sh test             Wiederherstellungstest: neueste Grundsicherung + Archiv in einen
#                                              Wegwerf-Container einspielen und prüfen (nachts, server-pflege.sh)
#   bash scripts/sicherung.sh aufraeumen       Grundsicherungen älter als 8 Tage und nicht mehr nötige Archiv-Dateien löschen
#   bash scripts/sicherung.sh zurueck "2026-11-23 14:31:00+01"
#                                              Datenbank auf diesen Zeitpunkt zurücksetzen. Vorher wird der jetzige
#                                              Stand nach backups/vor-zurueck-<zeit>.tar.gz gesichert.
#   bash scripts/sicherung.sh status           Zustand als JSON (für Admin → Zustand & Backup)
#
# Das Ergebnis jedes Laufs steht in backups/.sicherung-status.json.
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJEKT" || exit 1
B="$PROJEKT/backups"
mkdir -p "$B"
chmod 700 "$B"
STATUS="$B/.sicherung-status.json"
GRUND_TAGE=8
# PROBE: Name der Wegwerf-Datenbank beim Test, pro Installation (scripts/installation.sh)
. scripts/installation.sh
BILD=postgres:17-alpine

wert() { grep -E "^$1=" .env 2>/dev/null | cut -d= -f2- | tr -d '\r'; }
PG_USER="$(wert POSTGRES_USER)"; PG_USER="${PG_USER:-sacrelernen}"
PG_DB="$(wert POSTGRES_DB)"; PG_DB="${PG_DB:-sacrelernen}"
jetzt() { date -u '+%Y-%m-%dT%H:%M:%SZ'; }
json() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr -d '\n\r\t'; }

# Ergebnis eines Laufs merken (eine Zeile je Art, als JSON-Objekt)
merken() { # art ok text
  local alt=""
  [[ -f $STATUS ]] && alt="$(grep -v "\"$1\":" "$STATUS" | grep -v '^[{}]$' | sed 's/,$//')"
  {
    echo "{"
    [[ -n $alt ]] && printf '%s\n' "$alt" | sed 's/$/,/'
    printf '"%s": {"ok": %s, "zeit": "%s", "text": "%s"}\n' "$1" "$2" "$(jetzt)" "$(json "$3")"
    echo "}"
  } >"$STATUS.neu" && mv "$STATUS.neu" "$STATUS"
}

db_container() { docker compose ps -a -q db 2>/dev/null | head -1; }
archiv_volume() {
  local c; c="$(db_container)"
  [[ -n $c ]] || return 1
  docker inspect -f '{{range .Mounts}}{{if eq .Destination "/wal-archiv"}}{{.Name}}{{end}}{{end}}' "$c"
}
daten_volume() {
  local c; c="$(db_container)"
  [[ -n $c ]] || return 1
  docker inspect -f '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}' "$c"
}
archiv_aktiv() { [[ "$(docker compose exec -T db psql -U "$PG_USER" -d "$PG_DB" -Atc 'show archive_mode' 2>/dev/null)" == on ]]; }

# ---------------- Grundsicherung ----------------
grund() {
  if ! archiv_aktiv; then
    merken grund false "Das Archiv ist aus – die Datenbank läuft noch mit alten Einstellungen (einmal bash scripts/deploy.sh)."
    return 1
  fi
  local datei="$B/grund-$(date '+%Y-%m-%d_%H%M%S').tar.gz"
  # -Ft -z nach stdout: eine gepackte tar-Datei; WAL kommt aus dem Archiv (-X none)
  if docker compose exec -T db pg_basebackup -U "$PG_USER" -D - -Ft -z -X none --checkpoint=fast >"$datei.unfertig" 2>"$B/.grund-fehler.txt"; then
    mv "$datei.unfertig" "$datei"
    chmod 600 "$datei"
    # dafür sorgen, dass die letzte Änderungsdatei sofort im Archiv liegt
    docker compose exec -T db psql -U "$PG_USER" -d "$PG_DB" -Atc 'select pg_switch_wal()' >/dev/null 2>&1
    merken grund true "$(basename "$datei") ($(du -h "$datei" | cut -f1))"
    echo "Grundsicherung: $datei"
  else
    rm -f "$datei.unfertig"
    merken grund false "pg_basebackup: $(tail -c 300 "$B/.grund-fehler.txt")"
    return 1
  fi
}

neueste_grund() { ls -1t "$B"/grund-*.tar.gz 2>/dev/null | head -1; }

# Grundsicherung + Archiv in ein Volume entpacken und die Wiederherstellung vorbereiten
vorbereiten() { # grund-datei ziel-volume archiv-volume [zeitpunkt]
  local grund="$1" vol="$2" wal="$3" ziel="${4:-}"
  docker run --rm -v "$vol":/d -v "$B":/b:ro "$BILD" sh -c "
    set -e
    find /d -mindepth 1 -delete
    tar -xzf /b/$(basename "$grund") -C /d
    touch /d/recovery.signal
    echo \"restore_command = 'gunzip -c /wal-archiv/%f > %p'\" >> /d/postgresql.auto.conf
    echo \"recovery_target_action = 'promote'\" >> /d/postgresql.auto.conf
    if [ -n '$ziel' ]; then echo \"recovery_target_time = '$ziel'\" >> /d/postgresql.auto.conf; fi
    chown -R postgres:postgres /d
    chmod 700 /d
  " || return 1
}

warten_bis_fertig() { # container
  local i
  for i in $(seq 1 180); do
    if docker exec "$1" pg_isready -U "$PG_USER" -q 2>/dev/null &&
      [[ "$(docker exec "$1" psql -U "$PG_USER" -d "$PG_DB" -Atc 'select pg_is_in_recovery()' 2>/dev/null)" == f ]]; then
      return 0
    fi
    sleep 2
  done
  return 1
}

# ---------------- Wiederherstellungstest ----------------
test_lauf() {
  local grund vol wal ergebnis live
  grund="$(neueste_grund)"
  if [[ -z $grund ]]; then
    merken test false "Noch keine Grundsicherung vorhanden."
    return 1
  fi
  # die laufende Änderungsdatei abschließen, damit der Test bis jetzt reicht
  docker compose exec -T db psql -U "$PG_USER" -d "$PG_DB" -Atc 'select pg_switch_wal()' >/dev/null 2>&1
  sleep 2
  vol="$PROBE-daten"
  docker rm -f "$PROBE" >/dev/null 2>&1
  docker volume rm "$vol" >/dev/null 2>&1
  docker volume create "$vol" >/dev/null
  wal="$(archiv_volume)"
  if [[ -z $wal ]] || ! vorbereiten "$grund" "$vol" "$wal"; then
    merken test false "Grundsicherung ließ sich nicht entpacken."
    docker volume rm "$vol" >/dev/null 2>&1
    return 1
  fi
  # ohne Archivierung und ohne Netz: der Probe-Container schreibt nirgends hin außer in sein eigenes Volume
  docker run -d --name "$PROBE" --network none -v "$vol":/var/lib/postgresql/data -v "$wal":/wal-archiv:ro "$BILD" >/dev/null
  if warten_bis_fertig "$PROBE"; then
    ergebnis="$(docker exec "$PROBE" psql -U "$PG_USER" -d "$PG_DB" -Atc \
      "select (select count(*) from \"user\") || ' Personen, ' || (select count(*) from information_schema.tables where table_schema='public') || ' Tabellen, Stand ' || coalesce(to_char((select max(zeit) from protokoll) at time zone 'Europe/Vienna', 'DD.MM. HH24:MI'), '–')" 2>&1)"
    live="$(docker compose exec -T db psql -U "$PG_USER" -d "$PG_DB" -Atc 'select count(*) from "user"' 2>/dev/null)"
    if [[ $ergebnis == *Personen* ]]; then
      merken test true "$(basename "$grund") + Archiv: $ergebnis (jetzt: $live Personen)"
      echo "Wiederherstellungstest ok: $ergebnis"
    else
      merken test false "Eingespielt, aber Abfrage fehlgeschlagen: $ergebnis"
    fi
  else
    merken test false "Die Wiederherstellung wurde nicht fertig: $(docker logs --tail 5 "$PROBE" 2>&1 | tr '\n' ' ' | cut -c1-300)"
  fi
  docker rm -f "$PROBE" >/dev/null 2>&1
  docker volume rm "$vol" >/dev/null 2>&1
}

# ---------------- Aufräumen ----------------
aufraeumen() {
  find "$B" -name 'grund-*.tar.gz' -type f -mtime +"$GRUND_TAGE" -print -delete | sed 's/^/Gelöscht: /'
  find "$B" -name 'vor-zurueck-*.tar.gz' -type f -mtime +30 -print -delete | sed 's/^/Gelöscht: /'
  # Archiv-Dateien, die älter sind als die älteste Grundsicherung (minus 1 Stunde), braucht niemand mehr
  local aelteste
  aelteste="$(ls -1tr "$B"/grund-*.tar.gz 2>/dev/null | head -1)"
  [[ -n $aelteste ]] || return 0
  local minuten=$(( ( $(date +%s) - $(stat -c %Y "$aelteste") ) / 60 + 60 ))
  docker compose exec -T db sh -c "find /wal-archiv -type f -mmin +$minuten -delete" 2>/dev/null
}

# ---------------- Zurück auf einen Zeitpunkt ----------------
zurueck() {
  local ziel="${1:-}"
  if ! [[ $ziel =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}[\ T][0-9]{2}:[0-9]{2}(:[0-9]{2})?([+-][0-9]{2}(:?[0-9]{2})?|Z)?$ ]]; then
    merken zurueck false "Ungültiger Zeitpunkt: $ziel"
    return 1
  fi
  local ziel_s grund="" f
  ziel_s="$(date -d "$ziel" +%s 2>/dev/null)" || { merken zurueck false "Zeitpunkt nicht lesbar: $ziel"; return 1; }
  (( ziel_s <= $(date +%s) )) || { merken zurueck false "Der Zeitpunkt liegt in der Zukunft."; return 1; }
  # die neueste Grundsicherung VOR dem Zeitpunkt
  for f in $(ls -1t "$B"/grund-*.tar.gz 2>/dev/null); do
    if (( $(stat -c %Y "$f") < ziel_s )); then grund="$f"; break; fi
  done
  if [[ -z $grund ]]; then
    merken zurueck false "Für diesen Zeitpunkt gibt es keine Grundsicherung (zu weit zurück)."
    return 1
  fi
  local stempel vol wal sicher
  stempel="$(date '+%Y-%m-%d_%H%M%S')"
  vol="$(daten_volume)" || { merken zurueck false "Datenbank-Container nicht gefunden."; return 1; }
  wal="$(archiv_volume)" || { merken zurueck false "Archiv-Volume nicht gefunden."; return 1; }
  echo "Zurück auf $ziel mit $(basename "$grund") …"
  # letzte Änderungen noch ins Archiv, dann anhalten
  docker compose exec -T db psql -U "$PG_USER" -d "$PG_DB" -Atc 'select pg_switch_wal()' >/dev/null 2>&1
  sleep 2
  docker compose stop app worker >/dev/null 2>&1
  docker compose stop db >/dev/null 2>&1
  # Sicherheitskopie des jetzigen Stands (falls der Zeitpunkt falsch war)
  sicher="$B/vor-zurueck-$stempel.tar.gz"
  if ! docker run --rm -v "$vol":/d:ro -v "$B":/b "$BILD" tar -czf "/b/$(basename "$sicher")" -C /d .; then
    merken zurueck false "Sicherheitskopie fehlgeschlagen – nichts verändert."
    docker compose up -d db >/dev/null 2>&1; docker compose up -d app worker >/dev/null 2>&1
    return 1
  fi
  if ! vorbereiten "$grund" "$vol" "$wal" "$ziel"; then
    merken zurueck false "Entpacken fehlgeschlagen – stelle den vorigen Stand wieder her."
    docker run --rm -v "$vol":/d -v "$B":/b:ro "$BILD" sh -c "find /d -mindepth 1 -delete && tar -xzf /b/$(basename "$sicher") -C /d"
    docker compose up -d db >/dev/null 2>&1; docker compose up -d app worker >/dev/null 2>&1
    return 1
  fi
  docker compose up -d db >/dev/null 2>&1
  if warten_bis_fertig "$(db_container)"; then
    docker compose up -d app worker >/dev/null 2>&1
    merken zurueck true "Zurückgesetzt auf $ziel (Grundsicherung $(basename "$grund")). Vorheriger Stand: $(basename "$sicher")"
    echo "Fertig."
  else
    merken zurueck false "Die Datenbank kam nach dem Zurücksetzen nicht hoch – vorheriger Stand liegt in $(basename "$sicher")."
    return 1
  fi
}

status() {
  local aelteste neueste anzahl
  aelteste="$(ls -1tr "$B"/grund-*.tar.gz 2>/dev/null | head -1)"
  neueste="$(neueste_grund)"
  anzahl="$(ls -1 "$B"/grund-*.tar.gz 2>/dev/null | wc -l)"
  local archiv=false wal_zeit="" wal_mb=0
  if archiv_aktiv; then
    archiv=true
    wal_zeit="$(docker compose exec -T db sh -c 'ls -1t /wal-archiv | head -1 | xargs -I{} stat -c %Y /wal-archiv/{}' 2>/dev/null | tr -d '\r')"
    wal_mb="$(docker compose exec -T db du -sm /wal-archiv 2>/dev/null | cut -f1)"
  fi
  printf '{"archiv": %s, "grundAnzahl": %s, "aelteste": %s, "neueste": %s, "walZeit": %s, "walMb": %s}\n' \
    "$archiv" "${anzahl:-0}" \
    "$([[ -n $aelteste ]] && stat -c %Y "$aelteste" || echo null)" \
    "$([[ -n $neueste ]] && stat -c %Y "$neueste" || echo null)" \
    "${wal_zeit:-null}" "${wal_mb:-0}"
}

case "${1:-}" in
  grund) grund ;;
  test) test_lauf ;;
  aufraeumen) aufraeumen ;;
  zurueck) zurueck "${2:-}" ;;
  status) status ;;
  *) echo "Benutzung: bash scripts/sicherung.sh grund|test|aufraeumen|status|zurueck \"ZEIT\""; exit 1 ;;
esac
