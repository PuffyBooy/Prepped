#!/usr/bin/env bash
# =====================================================================
# lasttest-upload.sh – bleibt die Seite flüssig, während große PDFs hochgeladen und verarbeitet werden?
#
#   LASTTEST_BENUTZER=lehrer1 LASTTEST_PASSWORT=… bash scripts/lasttest-upload.sh [URL] [ANZAHL] [MB]
#       URL     Standard http://127.0.0.1:3010 (die App direkt, ohne Caddy/nginx)
#       ANZAHL  so viele PDFs gleichzeitig hochladen (Standard 3)
#       MB      Größe jedes PDFs (Standard 90)
#   bash scripts/lasttest-upload.sh --nur-pdf datei.pdf [MB] [SEITEN]
#       nur das Test-PDF erzeugen (z. B. zum Ausprobieren von qpdf/Ghostscript)
#
# Ablauf: Test-PDF erzeugen (Seiten aus zufälligem Rauschen als unkomprimierte Bilder – lässt sich nicht kleiner
# rechnen, braucht nur bash und /dev/urandom), anmelden, ANZAHL Kopien parallel über die Teil-Upload-API
# (/api/material/teile, 8-MB-Teile wie im Browser) als Material ohne Thema hochladen und währenddessen alle 0,5 s
# die Antwortzeit von / und /api/gesund messen – bis LASTTEST_NACHLAUF Sekunden (Standard 60) nach dem letzten
# Upload, damit auch die Verarbeitung danach (Seiten zählen, Jobs) mitgemessen wird. Ausgabe: Median, p95, Max und
# Fehler; „BESTANDEN“, wenn der Median unter 1 s liegt und nichts fehlgeschlagen ist (Exit 0, sonst 1).
# Danach werden die Test-Materialien wieder gelöscht (Datenbank und Dateien, über docker compose – es gibt dafür
# keine API); geht das nicht, steht da, wo man sie von Hand löscht.
#
# Umgebung:
#   LASTTEST_BENUTZER / LASTTEST_PASSWORT   Lehrkraft oder Admin ohne Zwei-Faktor (am besten ein eigenes Test-Konto)
#   LASTTEST_SEITEN    Seiten pro PDF (Standard 650: mehr als die 600, die die KI höchstens liest – so geht nichts an
#                      die KI und es kostet nichts. Mit z. B. 300 wird das PDF auch für die KI aufbereitet – kostet!)
#   LASTTEST_NACHLAUF  Sekunden nach dem letzten Upload weitermessen (Standard 60)
# Voraussetzung: Admin → Material & Videos → „Größte andere Datei“ mindestens MB (sonst lehnt der Server ab).
# Braucht: bash, curl, coreutils; für die Login-Rechenaufgabe python3 oder node (sonst über den App-Container).
# =====================================================================
set -uo pipefail

PROJEKT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# --nur-pdf: Pfad relativ zum Ordner, aus dem aufgerufen wurde
[ "${1:-}" = "--nur-pdf" ] && [ -n "${2:-}" ] && [[ "$2" != /* ]] && set -- "$1" "$PWD/$2" "${@:3}"
cd "$PROJEKT" || exit 1

# ------------------------------ Test-PDF ------------------------------

# pdf_erzeugen DATEI MB SEITEN: jede Seite ein Bild aus Zufallsbytes (DeviceRGB, 8 Bit, ohne Kompression)
pdf_erzeugen() {
  local datei="$1" mb="$2" seiten="$3"
  local pro_seite=$(( mb * 1024 * 1024 / seiten ))
  local seite=1
  while (( (seite + 1) * (seite + 1) * 3 <= pro_seite )); do seite=$((seite + 1)); done
  local bytes=$(( seite * seite * 3 ))
  local -a offs=()
  local i obj kids=""
  : > "$datei" || return 1
  pos() { stat -c %s "$datei"; }
  printf '%%PDF-1.4\n%%\xe2\xe3\xcf\xd3\n' >> "$datei"
  offs[1]=$(pos); printf '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n' >> "$datei"
  for ((i = 0; i < seiten; i++)); do kids+="$((3 + 3 * i)) 0 R "; done
  offs[2]=$(pos); printf '2 0 obj\n<< /Type /Pages /Count %d /Kids [ %s] >>\nendobj\n' "$seiten" "$kids" >> "$datei"
  local inhalt="q 595 0 0 842 0 0 cm /Bild Do Q"
  for ((i = 0; i < seiten; i++)); do
    obj=$((3 + 3 * i))
    offs[$obj]=$(pos)
    printf '%d 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Bild %d 0 R >> >> /Contents %d 0 R >>\nendobj\n' "$obj" $((obj + 2)) $((obj + 1)) >> "$datei"
    offs[$((obj + 1))]=$(pos)
    printf '%d 0 obj\n<< /Length %d >>\nstream\n%s\nendstream\nendobj\n' $((obj + 1)) ${#inhalt} "$inhalt" >> "$datei"
    offs[$((obj + 2))]=$(pos)
    printf '%d 0 obj\n<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length %d >>\nstream\n' $((obj + 2)) "$seite" "$seite" "$bytes" >> "$datei"
    head -c "$bytes" /dev/urandom >> "$datei"
    printf '\nendstream\nendobj\n' >> "$datei"
  done
  local anzahl=$((3 + 3 * seiten)) xref
  xref=$(pos)
  {
    printf 'xref\n0 %d\n0000000000 65535 f \n' "$anzahl"
    for ((i = 1; i < anzahl; i++)); do printf '%010d 00000 n \n' "${offs[$i]}"; done
    printf 'trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n' "$anzahl" "$xref"
  } >> "$datei"
}

if [ "${1:-}" = "--nur-pdf" ]; then
  [ -n "${2:-}" ] || { echo "Aufruf: $0 --nur-pdf datei.pdf [MB] [SEITEN]" >&2; exit 2; }
  pdf_erzeugen "$2" "${3:-90}" "${4:-650}" || exit 1
  echo "$2: $(( $(stat -c %s "$2") / 1048576 )) MB, ${4:-650} Seiten"
  exit 0
fi

URL="${1:-http://127.0.0.1:3010}"; URL="${URL%/}"
ANZAHL="${2:-3}"
MB="${3:-90}"
SEITEN="${LASTTEST_SEITEN:-650}"
NACHLAUF="${LASTTEST_NACHLAUF:-60}"
BENUTZER="${LASTTEST_BENUTZER:-}"
PASSWORT="${LASTTEST_PASSWORT:-}"
TEIL=$((8 * 1024 * 1024))
[ -n "$BENUTZER" ] && [ -n "$PASSWORT" ] || { echo "Bitte LASTTEST_BENUTZER und LASTTEST_PASSWORT setzen (Lehrkraft oder Admin ohne Zwei-Faktor)." >&2; exit 2; }
[[ "$ANZAHL" =~ ^[1-9][0-9]?$ && "$MB" =~ ^[1-9][0-9]{0,3}$ && "$SEITEN" =~ ^[1-9][0-9]{0,4}$ ]] || { echo "ANZAHL, MB und LASTTEST_SEITEN müssen Zahlen sein." >&2; exit 2; }

ARBEIT="$(mktemp -d "${TMPDIR:-/tmp}/lasttest.XXXXXX")" || exit 1
MESSPID=""
aufhoeren() { [ -n "$MESSPID" ] && kill "$MESSPID" 2>/dev/null; rm -rf "$ARBEIT"; }
trap aufhoeren EXIT

wert() { grep -E "^$1=" .env 2>/dev/null | cut -d= -f2- | tr -d '\r'; }
json_text() { local s="${1//\\/\\\\}"; s="${s//\"/\\\"}"; printf '%s' "$s"; }
json_feld() { sed -n "s/.*\"$1\": *\(\"\([^\"]*\)\"\|\([0-9a-z]*\)\).*/\2\3/p" <<< "$2" | head -1; }

# ------------------------------ Anmelden ------------------------------

# Bot-Schutz beim Login (lib/botschutz.ts): Zahl n suchen, sodass SHA-256("salz:n") mit „bits“ Null-Bits beginnt
loesen() {
  local salz="${1%%.*}" rest="${1#*.}"; local bits="${rest%%.*}"
  if command -v python3 >/dev/null; then
    python3 -c 'import hashlib,sys
s,b=sys.argv[1],int(sys.argv[2]);n=0
while True:
  h=int.from_bytes(hashlib.sha256(f"{s}:{n}".encode()).digest()[:8],"big")
  if h>>(64-b)==0: print(n); break
  n+=1' "$salz" "$bits"
  else
    local js='const c=require("crypto");const[s,b]=process.argv.slice(-2);for(let n=0;;n++){const h=c.createHash("sha256").update(s+":"+n).digest().readBigUInt64BE(0);if(h>>BigInt(64-+b)===0n){console.log(n);break}}'
    if command -v node >/dev/null; then node -e "$js" "$salz" "$bits"
    else docker compose exec -T app node -e "$js" "$salz" "$bits"; fi
  fi
}

echo "Anmelden als $BENUTZER bei $URL …"
AUFGABE="$(json_feld aufgabe "$(curl -fsS --max-time 15 "$URL/api/botschutz")")" || true
[ -n "$AUFGABE" ] || { echo "Keine Antwort von $URL/api/botschutz – läuft die App?" >&2; exit 1; }
LOESUNG="$(loesen "$AUFGABE")"
ANTWORT="$(curl -sS --max-time 30 -D "$ARBEIT/kopf" -H 'content-type: application/json' -H "x-bot-aufgabe: $AUFGABE" -H "x-bot-loesung: $LOESUNG" \
  --data "{\"username\":\"$(json_text "$BENUTZER")\",\"password\":\"$(json_text "$PASSWORT")\"}" "$URL/api/auth/sign-in/username")"
if grep -q twoFactorRedirect <<< "$ANTWORT"; then echo "Dieses Konto hat Zwei-Faktor – bitte ein Test-Konto ohne nehmen." >&2; exit 1; fi
# Cookies selbst mitschicken: auf dem Server sind sie „Secure“ (https), der Test spricht die App aber direkt über http an
KEKS="$(grep -i '^set-cookie:' "$ARBEIT/kopf" | sed 's/^[^:]*: *//; s/;.*//' | tr -d '\r' | paste -sd ';' | sed 's/;/; /g')"
grep -q 'session_token=' <<< "$KEKS" || { echo "Anmelden hat nicht geklappt: ${ANTWORT:0:300}" >&2; exit 1; }

# ------------------------------ Test-PDFs ------------------------------

echo "Test-PDF erzeugen: $MB MB, $SEITEN Seiten …"
t0=$(date +%s)
pdf_erzeugen "$ARBEIT/basis.pdf" "$MB" "$SEITEN" || { echo "Test-PDF ließ sich nicht schreiben." >&2; exit 1; }
LAUF="$(date +%Y%m%d-%H%M%S)"
# jede Kopie mit einer anderen letzten Zeile: sonst erkennt die Mediathek dieselbe Datei und speichert sie nur einmal
for ((i = 1; i <= ANZAHL; i++)); do cp "$ARBEIT/basis.pdf" "$ARBEIT/test-$i.pdf"; printf '%% lasttest %s %d\n' "$LAUF" "$i" >> "$ARBEIT/test-$i.pdf"; done
rm -f "$ARBEIT/basis.pdf"
echo "  fertig in $(( $(date +%s) - t0 )) s ($(( $(stat -c %s "$ARBEIT/test-1.pdf") / 1048576 )) MB je Datei)"

# ------------------------------ Messen ------------------------------

# alle 0,5 s: „pfad status sekunden“ (Status 000 = keine Antwort in 10 s)
messen() {
  while true; do
    for p in / /api/gesund; do
      ( r="$(curl -s -o /dev/null --max-time 10 -w '%{http_code} %{time_total}' "$URL$p")"; echo "$p ${r:-000 10}" >> "$ARBEIT/messung" ) &
    done
    sleep 0.5
  done
}
messen & MESSPID=$!

# ------------------------------ Hochladen ------------------------------

hochladen() {
  local i="$1" datei="$ARBEIT/test-$i.pdf" name="lasttest-$LAUF-$i.pdf" groesse antwort id offset=0 n=0
  groesse=$(stat -c %s "$datei")
  antwort="$(curl -sS --max-time 60 -X POST -H "Cookie: $KEKS" \
    "$URL/api/material/teile?name=$name&titel=Lasttest%20$LAUF%20%23$i&urheberrecht=1&groesse=$groesse&schluessel=lasttest-$LAUF-$i")"
  id="$(json_feld id "$antwort")"
  [ -n "$id" ] || { echo "  #$i: Anlegen abgelehnt: $(json_feld text "$antwort")${antwort:0:200}"; echo fehler > "$ARBEIT/ergebnis-$i"; return; }
  while (( offset < groesse )); do
    antwort="$(tail -c +$((offset + 1)) "$datei" | head -c "$TEIL" | curl -sS --max-time 300 -X PATCH -H "Cookie: $KEKS" \
      -H 'content-type: application/octet-stream' --data-binary @- "$URL/api/material/teile?id=$id&offset=$offset")"
    if grep -Eq '"fertig": *true' <<< "$antwort"; then
      if grep -Eq '"ok": *true' <<< "$antwort"; then
        echo "  #$i: fertig – $(json_feld text "$antwort")"
        json_feld id "$antwort" > "$ARBEIT/ergebnis-$i"
      else
        echo "  #$i: Fehler – $(json_feld text "$antwort")"; echo fehler > "$ARBEIT/ergebnis-$i"
      fi
      return
    fi
    local neu; neu="$(json_feld offset "$antwort")"
    [ -n "$neu" ] && (( neu > offset )) || { n=$((n + 1)); (( n > 3 )) && { echo "  #$i: kommt nicht weiter: ${antwort:0:200}"; echo fehler > "$ARBEIT/ergebnis-$i"; return; }; }
    offset="${neu:-$offset}"
  done
}

echo "$ANZAHL Uploads parallel …"
t0=$(date +%s)
UPLOADS=()
for ((i = 1; i <= ANZAHL; i++)); do hochladen "$i" & UPLOADS+=($!); done
wait "${UPLOADS[@]}"
echo "  alle Uploads fertig nach $(( $(date +%s) - t0 )) s – messe noch $NACHLAUF s weiter (Verarbeitung) …"
sleep "$NACHLAUF"
kill "$MESSPID" 2>/dev/null; MESSPID=""; sleep 1

# ------------------------------ Auswertung ------------------------------

FEHLER_UPLOAD=0; IDS=()
for ((i = 1; i <= ANZAHL; i++)); do
  e="$(cat "$ARBEIT/ergebnis-$i" 2>/dev/null)"
  if [[ "$e" =~ ^[0-9]+$ ]]; then IDS+=("$e"); else FEHLER_UPLOAD=$((FEHLER_UPLOAD + 1)); fi
done

# auswerten PFAD → „anzahl median p95 max fehler“ (Fehler: keine Antwort oder Status nicht 2xx/3xx)
auswerten() {
  touch "$ARBEIT/messung"
  awk -v p="$1" '$1 == p { print $3 }' "$ARBEIT/messung" | sort -n > "$ARBEIT/zeiten"
  local n f; n=$(wc -l < "$ARBEIT/zeiten"); f=$(awk -v p="$1" '$1 == p && $2 !~ /^[23]/' "$ARBEIT/messung" | wc -l)
  if (( n == 0 )); then echo "0 - - - $f"; return; fi
  awk -v n="$n" -v f="$f" '{ z[NR] = $1 } END {
    m = (n % 2) ? z[(n + 1) / 2] : (z[n / 2] + z[n / 2 + 1]) / 2
    p = int(n * 0.95 + 0.999); if (p < 1) p = 1; if (p > n) p = n
    printf "%d %.3f %.3f %.3f %d\n", n, m, z[p], z[n], f }' "$ARBEIT/zeiten"
}

echo
printf '%-12s %8s %9s %9s %9s %7s\n' "Seite" "Anfragen" "Median" "p95" "Max" "Fehler"
GESAMT_FEHLER=$FEHLER_UPLOAD; MEDIAN_OK=1
for p in / /api/gesund; do
  read -r n m p95 max f < <(auswerten "$p")
  printf '%-12s %8s %8ss %8ss %8ss %7s\n' "$p" "$n" "$m" "$p95" "$max" "$f"
  GESAMT_FEHLER=$((GESAMT_FEHLER + f))
  if [ "$m" = "-" ] || ! awk -v m="$m" 'BEGIN { exit !(m < 1) }'; then MEDIAN_OK=0; fi
done
echo "Uploads: $((ANZAHL - FEHLER_UPLOAD)) von $ANZAHL geklappt"

# ------------------------------ Aufräumen ------------------------------

echo
if (( ${#IDS[@]} )); then
  LISTE="$(IFS=,; echo "${IDS[*]}")"
  PG_USER="$(wert POSTGRES_USER)"; PG_USER="${PG_USER:-sacrelernen}"
  PG_DB="$(wert POSTGRES_DB)"; PG_DB="${PG_DB:-sacrelernen}"
  # Löschen wie materialLoeschen (lib/material.ts): Eintrag weg, Datei weg (die Test-Dateien teilt sich niemand),
  # wartende Jobs dazu weg. Nur Einträge dieses Laufs (Titel „Lasttest <Lauf> …“).
  SQL="with weg as (delete from material where id in ($LISTE) and titel like 'Lasttest $LAUF %' returning id, datei)
       , jobs as (delete from job where status = 'wartet' and schluessel in (select 'pdf_auszug:' || id from weg union select 'verkleinern:' || datei from weg))
       select datei from weg where datei <> ''"
  if DATEIEN="$(docker compose exec -T db psql -U "$PG_USER" -d "$PG_DB" -At -v ON_ERROR_STOP=1 -c "$SQL" 2>/dev/null)"; then
    for d in $DATEIEN; do
      [[ "$d" =~ ^[A-Za-z0-9._-]+$ ]] && docker compose exec -T app rm -f "/app/uploads/material/$d"
    done
    echo "Test-Materialien gelöscht (${#IDS[@]}: $LISTE)."
  else
    echo "Konnte die Test-Materialien nicht selbst löschen (kein docker compose hier?)."
    echo "Bitte von Hand: als $BENUTZER anmelden → Mediathek (/unterricht/material) → „Lasttest $LAUF #…“ löschen (IDs $LISTE)."
  fi
else
  echo "Nichts hochgeladen – nichts zu löschen."
fi

echo
if (( GESAMT_FEHLER == 0 && MEDIAN_OK == 1 )); then
  echo "BESTANDEN (Median unter 1 s, keine Fehler)"
  exit 0
fi
echo "NICHT BESTANDEN ($GESAMT_FEHLER Fehler$( ((MEDIAN_OK)) || echo ", Median 1 s oder mehr"))"
exit 1
