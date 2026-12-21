# Schnittstelle zum HQ (team.prepped.at)

Das HQ ist die interne Firmen-Plattform (Repo `PuffyBooy/prepped-hq`). Es holt von Prepped nur **Zahlen, Konten-Basisdaten,
Schul-Anfragen, Meldungen und Wünsche** und kann ein paar Support-Aktionen auslösen. Der Vertrag (Pfade, Kopfzeilen, JSON-Formen)
steht im HQ-Repo in `lib/prepped-vertrag.ts` und `docs/PREPPED-SCHNITTSTELLE.md`. Hier steht, wie Prepped ihn umsetzt.

## Wo was liegt

| | |
|---|---|
| `app/api/intern/hq/[...pfad]/route.ts` | die eine Route für alles unter `/api/intern/hq/…` |
| `lib/hq/zugriff.ts` | Eingang: nur vom Server, Schlüssel prüfen, Kopfzeilen, Protokoll, Antwort durch das Schema |
| `lib/hq/schluessel.ts` | Schlüssel ausstellen, sperren, prüfen (nur Hash gespeichert) |
| `lib/hq/lesen-*.ts`, `lib/hq/aktionen.ts` | Lese-Routen und Aktionen |
| `lib/hq/vertrag.ts` | Kopie der Schemas aus dem HQ-Repo (Herkunft im Dateikopf, nicht von Hand ändern) |
| `app/admin/sicherheit/` | Admin → Sicherheit → „Schlüssel fürs HQ“ |
| `tests/einheit/hq-schnittstelle.ts`, `tests/e2e/p226.js` | Tests |

## Schlüssel

- Ausstellen und Sperren: Admin → Sicherheit, beides **große Aktionen** (Pflicht-2FA, `lib/grosse-aktion.ts`) und im Protokoll
  (Bereich „HQ-Schnittstelle“, nur Name und die ersten Zeichen).
- Der Klartext (`pphq_…`) wird **einmal** angezeigt. In der Datenbank (`hq_schluessel`) steht nur der SHA-256-Hash.
  Er gehört im HQ in die `.env` als `PREPPED_HQ_SCHLUESSEL`.
- Geprüft wird bei jedem Aufruf gegen die Datenbank, zeitkonstant gegen alle Hashes. **Sperren wirkt beim nächsten Aufruf.**
- Höchstens 10 aktive Schlüssel. Ein gesperrter Schlüssel lässt sich nicht wieder freigeben, nur ersetzen.
- Ohne, mit falschem oder gesperrtem Schlüssel: **401**, kein Hinweis, warum, keine Daten. Im Protokoll steht eine Warnung mit
  Pfad und Methode (nie der Schlüssel). Mehr als 60 Abweisungen in 15 Minuten: 429 statt 401 (`hqFalsch` in `lib/versuchsbremse.ts`).

## Wie der Aufruf bei Prepped ankommt

`/api/intern/*` ist von außen gesperrt: Der gemeinsame Eingang (`eingang/Caddyfile`, Block `(seite)`) antwortet dort für jede
Adresse mit 404. Das HQ ruft deshalb **am Eingang vorbei** direkt auf dem Server auf: `PREPPED_INTERN_URL` im HQ, Standard
`http://127.0.0.1:3020` (Port des neuen Prepped, siehe `docs/server-zwei-installationen.md`). Zusammenspiel in Prepped:

1. `proxy.ts` nimmt `api/intern/hq/` aus (kein Login-Cookie, keine IP-Bremse; alle Aufrufe kämen von derselben Adresse).
2. Die Route selbst lässt nur Aufrufe vom Server zu (`vomServer()` aus `lib/intern.ts`): Steht eine öffentliche Adresse in
   `X-Forwarded-For` oder `X-Real-IP` (so, wie Caddy sie setzt), antwortet sie 404. Das ist die zweite Sperre hinter dem Eingang.
3. Dann erst gilt der Schlüssel (`Authorization: Bearer …`).

Läuft das HQ in einem Container, ist `127.0.0.1` der Container selbst. Dann muss `PREPPED_INTERN_URL` auf die Adresse des Servers
im Docker-Netz zeigen (z. B. `http://host.docker.internal:3020`), und die App muss dort lauschen (`APP_PORT` bindet nur an
127.0.0.1 des Servers, siehe `docker-compose.yml`). Prüfen vom HQ-Container aus:
`curl -s -o /dev/null -w '%{http_code}\n' -H 'x-hq-vertrag: 2' "$PREPPED_INTERN_URL/api/intern/hq/konten"` ergibt **401** (erreichbar,
Schlüssel fehlt). 404 heißt: die Anfrage kam über den Eingang oder mit einer öffentlichen Adresse an.

## Datenschutz (nie brechen)

- **Keine Lerninhalte, Tutor-Chats, Uploads.** Das Schema des Vertrags hat keine Felder dafür; jede Antwort läuft vor dem Senden
  durch das Schema (Unbekanntes wird entfernt, Falsches ergibt 500 statt falscher Daten).
- **Konten nur Basisdaten:** ID, öffentliche Nummer, Benutzername, Rolle, Altersgruppe, Status, Schule, Plan, Zeitpunkte. Keine
  Mail-Adresse, keine Namen, keine Eltern-Mail. Plattform-Admins und Demo-Konten tauchen nicht auf.
- **Altersgruppe:** `ab14` nur mit bestätigtem „mindestens 14“ (`user.mind14 = true`), Lehrkräfte `ab18`, alles andere (auch „noch
  nicht gefragt“) `u14`. **`nutzung` ist für `u14` immer `null`** und wird für sie nicht einmal berechnet.
- **Meldungen:** nur Nummer, Art, Grund aus der Auswahlliste, Rolle der meldenden Person, Schule, Zeit, Status, Verweis. Nie der
  gemeldete Inhalt, nie `objekt_text`, nie der Freitext der meldenden Person.
- **Wünsche:** anonym, nur Wünsche an die Plattform (nicht an Kurse oder Gruppen), und nur von Lehrkräften oder von Konten mit
  bestätigtem Alter 14. Wünsche von Kindern bleiben draußen.
- **Notfall-Einsicht:** nur Rolle „Owner“ (Kopfzeile `x-hq-rolle`), Pflicht-Grund, 5 bis 120 Minuten. Prepped legt einen Eintrag in
  `hq_einsicht` an (Grund, Akteur, Frist) und schreibt eine Warnung ins Protokoll. Zurück an das HQ gehen nur Verweis und Frist.
  Die Einsicht gilt nur bis `bis` (jede Abfrage prüft die Frist), auch wenn das HQ nie „beenden“ meldet. Auf der Personenseite im
  Admin steht ein Hinweis. Angesehen wird weiter nur über „Als Nutzer ansehen“ (nur lesen, 30 Minuten, im Protokoll mit der
  Nummer der Einsicht).
- **Schutz gegen Doppelausführung:** gleiche `x-hq-anfrage` ergibt gleiche Antwort und führt nichts ein zweites Mal aus (`hq_aktion_anfrage`, 30 Tage).

## Was bewusst anders oder leer ist

Der Vertrag setzt manches voraus, das Prepped (noch) nicht hat. Es wird nichts erfunden:

- `GET /datenschutz-anfragen`: immer eine leere Liste. Prepped führt keine eigene Liste dafür (Anfragen kommen per Mail).
- `GET /umfragen`: immer leer. Prepped kennt nur feste Fragen an festen Stellen in der App (`lib/umfragen-stellen.ts`), keine frei
  angelegten Umfragen mit Auslöser und Zielgruppe. `umfrage-anlegen` prüft die Regeln des Vertrags selbst (422 bei Verstoß,
  sonst 409 „gibt es noch nicht“); `umfrage-status` antwortet 404.
- `GET /server`: Prepped sieht nur sich selbst, keine Container. `container` ist leer, `uptime30Tage` ist `null`. Auslastung aus
  den Messwerten der letzten 24 Stunden (Admin → Überwachung), Update und Backup aus dem Server-Status des Hosts.
- `GET /ki-kosten`: Kosten in Dollar mit Faktor `HQ_USD_ZU_EUR` (leer = 0,92) in Euro; `p50Ms`/`p95Ms` sind `null`, `fehlerrate`
  je Funktion ist 0 (Prepped misst das nicht je Funktion).
- Schul-Zugänge: `lizenzBis` ist das Ende der Plan-Zuweisung der Schule (`plan_zuweisung`, Ziel „schule“). Ohne Ende: `null`.
  `schul-zugang-verlaengern` ändert genau diese Zuweisung (nur nach hinten, höchstens bis 31.8.2028).
- „Aktiv“ in den Kennzahlen wie in Admin → Übersicht (letzter Login oder Sitzung benutzt, Rolle „mitglied“, keine Demo); der Verlauf
  zählt Lerntage (`lern_tag`).
- `wunsch-live`: markiert den Wunsch als erledigt; die Person und alle, die „Ich auch“ gedrückt haben, sehen es im Postfach.
- `meldung-entscheiden`: `freigeben` = „abgelehnt“ (Inhalt bleibt), `ausblenden`/`loeschen` = „ausgeblendet“ (Seite unsichtbar bzw.
  Inhalt aus der Gruppe genommen; Prepped löscht über das HQ nichts endgültig), `verwarnen` = „erledigt“, `an_admin` = bleibt offen.
- `passwort-link`: Mail mit dem Link geht an die Konto-Mail, unter 14 (oder ohne bestätigtes Alter) an die Eltern-Mail. Der Link
  ist 1 Stunde gültig und steht nie in der Antwort.

## Tests

- `DATABASE_URL=… npx tsx tests/einheit/hq-schnittstelle.ts`: braucht eine migrierte Datenbank, prüft jede Route gegen die Schemas
  des Vertrags, 401 mit Protokoll, Altersregeln, Rollen, Sperren/Entsperren, Notfall-Einsicht, Doppelausführung, Schlüssel-Sperre.
- `tests/e2e/lauf.sh 226`: der Ablauf im Browser (Schlüssel ausstellen und sperren im Admin, Aufrufe mit dem Schlüssel).
