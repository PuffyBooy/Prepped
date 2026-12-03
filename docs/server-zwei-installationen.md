# Zwei Installationen auf einem Server

Sacré Coeur und das neue Prepped laufen auf demselben Server nebeneinander – jede als eigene Installation mit eigenen
Containern, eigener Datenbank, eigenen Geheimnissen, Backups und eigenem Auto-Update. Vorne sitzt **ein** gemeinsamer
Eingang (Caddy auf Port 80/443), der die Anfragen nach Adresse verteilt (Etappe 0b).

```
                Internet :80/:443
                       │
        ┌──────────────┴──────────────┐
        │ Eingang (~/eingang, Caddy)   │  Zertifikate „on demand“, nur für erlaubte Adressen
        └──────┬───────────────┬──────┘
 später Schulen  │               │ sacrecoeur.prepped.at, test-sc.prepped.at,
 (test.prepped.at│               │ prepped.at (bis zum Umschalten in Etappe 0c)
  → 3030)        │               │
        127.0.0.1:3020    127.0.0.1:3010 (Testsystem 3011)
     ┌───────────────┐   ┌──────────────────┐
     │ ~/Prepped      │   │ ~/SacreLernen     │
     │ Zweig main     │   │ Zweig sacre-coeur │
     │ „prepped“      │   │ „sacrelernen“     │
     └───────────────┘   └──────────────────┘
```

## Inhalt

- [Was wie heißt](#was-wie-heißt)
- [Vorher: DNS und Oracle](#vorher-dns-und-oracle)
- [Reihenfolge](#reihenfolge)
- [Prüfen](#prüfen)
- [Zurückrollen](#zurückrollen)
- [Arbeitsspeicher](#arbeitsspeicher)
- [Etappe 0c: Sacré Coeur zieht nach sacrecoeur.prepped.at](#etappe-0c-sacré-coeur-zieht-nach-sacrecoeurpreppedat)

## Was wie heißt

Alles, was es auf dem Server nur einmal geben darf, hängt am Namen der Installation (`COMPOSE_PROJECT_NAME` in der
`.env`, sonst der Ordnername klein geschrieben – siehe `scripts/installation.sh`):

| | Sacré Coeur (`~/SacreLernen`) | neues Prepped (`~/Prepped`) |
|---|---|---|
| Name der Installation | `sacrelernen` (kein Eintrag in der `.env` nötig) | `prepped` (`COMPOSE_PROJECT_NAME=prepped`) |
| Container, Volumes | `sacrelernen-…`, `sacrelernen_…` (wie bisher) | `prepped-…`, `prepped_…` |
| Image | `sacrelernen-app` (wie bisher) | `prepped-app` |
| Port (nur 127.0.0.1) | 3010 | 3020 |
| Auto-Update | `prepped-update@sacrelernen` (Zweig `sacre-coeur`) | `prepped-update@prepped` (Zweig `main`) |
| Testsystem | Projekt `sacrelernen-test`, Port 3011, `test-sc.prepped.at` | Projekt `prepped-test`, Port 3030, `test.prepped.at` (ab 0c) |
| Test-Zweig („Test-Zweig ansehen“) | `test-sc` | `test` |
| Backups (in `backups/`) | `sacrelernen-….dump`, `mitschriften-….tar.gz` (wie bisher) | `prepped-….dump`, `prepped-mitschriften-….tar.gz` |
| Verschlüsselte Sicherung | `<zielordner>/verschluesselt` (wie bisher) | `<zielordner>/verschluesselt-prepped` |
| Adresse | `prepped.at` → ab 0c `sacrecoeur.prepped.at` | `test.prepped.at` → ab 0c `prepped.at` |

Ohne neue Einträge in der `.env` verhält sich Sacré Coeur genau wie vorher: alte Backups, „Zurück zur vorigen
Version“ und die Sicherung am zweiten Server finden alles wieder. Der einzige neue Eintrag in Sacré Coeurs `.env`
(macht das Skript): `TEST_PORT=3011` und `TEST_DOMAIN=test-sc.prepped.at`, weil 3020 jetzt dem neuen Prepped gehört.

Gebaut wird nie gleichzeitig (1 CPU): Beide Auto-Updates teilen sich die Sperre `~/.prepped-bauen.lock`. Baut gerade
die eine, kommt die andere zwei Minuten später dran.
Noch besser: gar nicht am Server bauen, sondern das fertige Image von GitHub holen –
[server-image-von-github.md](server-image-von-github.md).

## Vorher: DNS und Oracle

**DNS** (beim Domain-Anbieter): ein A-Record für alle Subdomains auf die IP des Servers:

| Name | Typ | Wert |
|---|---|---|
| `*.prepped.at` | A | IP des Servers (dieselbe wie bei `prepped.at`) |

Damit zeigen `sacrecoeur.`, `test.`, `test-sc.`, `www.` und später die Schulen auf den Server. Ein schon vorhandener
eigener Eintrag (z. B. für `www`) hat Vorrang und darf bleiben, wenn er auf dieselbe IP zeigt. Prüfen:

```bash
getent hosts prepped.at sacrecoeur.prepped.at irgendwas.prepped.at
```

Alle drei sollen dieselbe IP zeigen. (`*.prepped.at` deckt nur eine Ebene ab – darum heißt das Testsystem von
Sacré Coeur `test-sc.prepped.at` und nicht `test.sacrecoeur.prepped.at`.)

**Oracle Cloud – Security List**: Ports 80 und 443 sind für Sacré Coeur schon offen. Zur Sicherheit nachsehen unter
*Networking → Virtual Cloud Networks → (dein VCN) → Security Lists → Default Security List → Ingress Rules*:

| Quelle | Protokoll | Ziel-Port |
|---|---|---|
| `0.0.0.0/0` | TCP | 80 |
| `0.0.0.0/0` | TCP | 443 |
| `0.0.0.0/0` | UDP | 443 (optional, HTTP/3) |

Auf dem Server selbst (iptables/ufw) ändert sich nichts: Der Eingang nimmt dieselben Ports wie bisher die Caddy von
Sacré Coeur.

## Reihenfolge

1. **Pull Request „Zwei Installationen“ auf `sacre-coeur`** einspielen (dieselben Namens-Änderungen wie auf `main`,
   ohne den Eingang). Das Auto-Update von Sacré Coeur holt ihn von selbst. Prüfen:
   `ls ~/SacreLernen/scripts/installation.sh`
2. **Pull Request auf `main`** zusammenführen (bringt Eingang, ask-Endpunkt und `scripts/zweite-installation.sh`).
3. **DNS** wie oben (darf auch später kommen – dann bekommen die neuen Adressen erst danach ein Zertifikat).
4. **Am Server**:

   ```bash
   cd ~/SacreLernen && git pull
   sudo bash scripts/zweite-installation.sh
   ```

   Das Skript prüft den Server, holt `~/Prepped` (Zweig `main`), legt dessen `.env` mit eigenen Geheimnissen an
   (nichts aus Sacré Coeur), baut und startet es, bietet an, den Admin anzulegen, richtet das Auto-Update für beide ein
   (übernimmt den alten Dienst `prepped-update`) und zum Schluss den Eingang. **Bevor** die Caddy von Sacré Coeur
   gestoppt wird, fragt es nach. Beim Umstieg ist die Seite etwa 10 Sekunden weg; die Zertifikate der alten Caddy
   werden kopiert (keine neuen Let's-Encrypt-Anfragen für `prepped.at`). Klappt `https://prepped.at` danach nicht,
   geht es von selbst zurück.

   Mehrmals ausführen schadet nicht: Was schon da ist, bleibt (keine neuen Passwörter, keine neue Datenbank). Später
   umsteigen: `sudo bash ~/Prepped/scripts/zweite-installation.sh --umsteigen`. Alle Möglichkeiten: `--hilfe`.

5. **Admin des neuen Prepped**, falls nicht im Skript angelegt: `cd ~/Prepped && bash scripts/create-admin.sh`, dann
   `https://test.prepped.at/login`. E-Mail, KI-Key usw. im Admin des neuen Prepped eigens eintragen.
6. **Backup auf einen zweiten Server** im Admin des neuen Prepped eigens einschalten. Derselbe Zielordner wie bei
   Sacré Coeur geht: Die Dateien heißen `prepped-…`, die verschlüsselte Sicherung liegt in `verschluesselt-prepped`.
   Backups zu Hause abholen: `PRAEFIX=prepped QUELLE=Prepped/backups/ ZIEL=~/prepped-backups-neu bash backup-abholen.sh`.

Was wohin geht, steht in `~/eingang/.env`:

```bash
BASIS_DOMAIN=prepped.at
HAUPT_ZIEL=sc        # prepped.at → Sacré Coeur; „prepped“ = neues Prepped (Umschalten in Etappe 0c)
SC_PORT=3010
SC_TEST_PORT=3011
PREPPED_PORT=3020
PREPPED_TEST_PORT=3030   # optional (Standard): test.prepped.at → Testsystem des neuen Prepped, sobald HAUPT_ZIEL=prepped
```

Nach einer Änderung: `cd ~/eingang && docker compose up -d`.

`test.prepped.at` geht bei `HAUPT_ZIEL=prepped` auf das Testsystem des neuen Prepped (Port 3030, Admin → Updates →
Testsystem), vorher (`HAUPT_ZIEL=sc`) noch auf das neue Prepped selbst. Ist das Testsystem aus, kommt dort eine kurze
Meldung. Das Testsystem kann einem Zweig folgen (Admin → Updates → „Test-Zweig ansehen“: `test` beim neuen Prepped,
`test-sc` bei Sacré Coeur) – siehe [betrieb.md](betrieb.md#automatisch-aktualisieren-bei-jedem-push-auf-github).

**Eingang nach einer Änderung an `eingang/` auf main aktualisieren** (das Skript kopiert `Caddyfile` und
`docker-compose.yml` nach `~/eingang`, prüft sie und startet den Eingang neu – etwa 2 Sekunden Pause):

```bash
sudo bash ~/Prepped/scripts/zweite-installation.sh
```

## Prüfen

```bash
curl -sI https://prepped.at | head -1                 # 200 – Sacré Coeur (bis 0c)
curl -sI https://sacrecoeur.prepped.at | head -1      # 200 – Sacré Coeur
curl -sI https://test.prepped.at | head -1            # 200 – neues Prepped (bzw. 307 zur Anmeldung)
curl -sI https://www.prepped.at | grep -i location    # https://prepped.at/
curl -sI http://prepped.at | head -1                  # 308 → https
curl -s -o /dev/null -w '%{http_code}\n' https://test.prepped.at/api/intern/tls-erlaubt?domain=prepped.at   # 404 (von außen)

# Zertifikats-Prüfung direkt am Server (200 = erlaubt, 404 = nicht)
curl -s -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:3020/api/intern/tls-erlaubt?domain=sacrecoeur.prepped.at'   # 200
curl -s -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:3020/api/intern/tls-erlaubt?domain=fremd.example.com'       # 404

cd ~/SacreLernen && docker compose ps     # db, app, worker, weiche – KEIN caddy mehr
cd ~/Prepped && docker compose ps         # db, app, worker, weiche (Container prepped-…)
cd ~/eingang && docker compose ps && docker compose logs --tail 30
systemctl list-timers 'prepped-update@*'  # zwei Timer
journalctl -u prepped-update@prepped -n 30
journalctl -u prepped-update@sacrelernen -n 30
free -h                                   # Arbeitsspeicher
```

`sacrecoeur.prepped.at` zeigt die Seite schon, **anmelden** geht dort aber erst nach dem SC-Pull-Request aus
Etappe 0c (Login-Cookie und erlaubte Adressen, siehe unten). Bis dahin melden sich alle weiter auf `prepped.at` an.

## Zurückrollen

```bash
sudo bash ~/Prepped/scripts/zweite-installation.sh --zurueck
```

Hält den Eingang an, stellt in `~/SacreLernen/.env` wieder `COMPOSE_PROFILES=caddy` ein und startet die Caddy von
Sacré Coeur (mit ihren ursprünglichen Zertifikaten). Fragt, ob auch das neue Prepped angehalten werden soll (die Daten
bleiben). Von Hand geht es so:

```bash
cd ~/eingang && docker compose down
cd ~/SacreLernen && sed -i 's/^COMPOSE_PROFILES=.*/COMPOSE_PROFILES=caddy/' .env && docker compose up -d caddy
```

Wieder vor: `sudo bash ~/Prepped/scripts/zweite-installation.sh --umsteigen`.

Das neue Prepped ganz entfernen (löscht seine Datenbank!): `sudo bash ~/Prepped/scripts/auto-update-einrichten.sh aus`,
dann `cd ~/Prepped && docker compose down -v` und den Ordner löschen.

## Arbeitsspeicher

Der Server hat 5,8 GB und 1 CPU. Grobe Schätzung ohne Last: 2,5–3,5 GB für beide; beim Bauen kurz +1,5 GB (nie beide
gleichzeitig). Das Skript legt auf Wunsch 2 GB Swap an, falls keiner da ist.

| Container | Sacré Coeur | neues Prepped (`~/Prepped/.env`) |
|---|---|---|
| app | `APP_MEM` 1500m (Standard) | `APP_MEM=768m` |
| worker | `WORKER_MEM` 1500m, `WORKER_CPUS` 0.5 | `WORKER_MEM=1g`, `WORKER_CPUS=0.5` |
| db, weiche | ohne feste Grenze | ohne feste Grenze |
| Eingang | – | 256 MB |

Die Grenzen sind Obergrenzen, keine Reservierung. Bekommt das neue Prepped mehr zu tun, in seiner `.env` erhöhen und
`cd ~/Prepped && bash scripts/deploy.sh`. Admin → System zeigt den freien Speicher.

## Etappe 0c: Sacré Coeur zieht nach sacrecoeur.prepped.at

Ziel: `prepped.at` gehört danach dem neuen Prepped, Sacré Coeur läuft unter `sacrecoeur.prepped.at` – ohne dass
jemand abgemeldet wird oder alte Links ins Leere gehen.

### Was dazugekommen ist

**Sacré Coeur** (Pull Request auf `sacre-coeur`):

- `COOKIE_DOMAIN=prepped.at` in der `.env`: Das Login-Cookie heißt ab dann `sc.session_token` und gilt für
  `prepped.at` samt Unteradressen – also auch für `sacrecoeur.prepped.at`. Das alte Cookie (`better-auth.…`, nur für
  `prepped.at`) wird beim nächsten Seitenaufruf einmal übernommen und gelöscht (`proxy.ts`); niemand fliegt raus.
  Leer = wie bisher (`lib/login-cookie.ts`).
- Anmelden geht auch von `sacrecoeur.<basis>` und `test-sc.<basis>` aus (`trustedOrigins`, aus `COOKIE_DOMAIN` bzw.
  `BASIS_DOMAIN` abgeleitet).
- `POST /api/intern/konto-da` (`app/api/intern/konto-da/route.ts`): beantwortet dem neuen Prepped nur „gibt es diesen
  Benutzernamen / diese E-Mail?“ mit `{ "da": true|false }`. Nur mit `INTERN_GEHEIMNIS` und nur aus dem Docker-Netz
  `prepped-intern` – sonst 404. Jede Antwort dauert mindestens 300 ms (ja und nein gleich), Bremse 20 pro IP und 300
  gesamt in 15 Minuten, im Protokoll steht statt des Namens nur ein Kennwert.
- `/login?name=…` füllt den Benutzernamen vor (nur das Feld, höchstens 200 Zeichen).
- Vorgabe für den Seitenbau ist das mittlere Modell statt des größten (Tutor und Fragen: kleines Modell wie bisher).
  Wurde im Admin schon einmal gespeichert, gilt das Gespeicherte – dann unter *Admin → System → KI → Modell für den
  Seitenbau* umstellen.

**Neues Prepped** (Pull Request auf `main`):

- Anmelden mit einem Namen, den es hier nicht gibt: Der Server fragt Sacré Coeur (`SC_INTERN_URL`, 2 Sekunden
  Zeitlimit). Sagt es „ja“, geht es weiter auf `https://sacrecoeur.prepped.at/login?name=…` – **nur** der Name ist
  vorausgefüllt. Das Passwort wird hier dafür weder geprüft noch gespeichert noch weitergegeben; es geht nie zwischen
  den Installationen hin und her. Jeder Fehler (Sacré Coeur weg, zu langsam, gebremst) = ganz normal „stimmt nicht“.
- Dezent auf der Login-Seite: „Sacré Coeur? Hier anmelden“.
- Altlasten auf `prepped.at` (alles nur mit `SC_DOMAIN`):
  - `sw.js` hat einen neuen Speicher-Namen und leert beim Aktivieren jeden anderen – auch den, den der Service Worker
    von Sacré Coeur unter derselben Adresse angelegt hat. (Ohne Einwilligung meldet das Cookie-Banner ihn ganz ab.)
  - Alte Links aus Mails von Sacré Coeur gehen mit gleichem Pfad und gleicher Query dorthin – aber nur, wenn das neue
    Prepped sie nicht selbst kennt: `/einladung/<token>` (Token nicht in der eigenen Datenbank), `/passwort-neu?token=…`
    (Token nicht in der eigenen Datenbank), `/email-bestaetigen?token=…` (nicht mit dem eigenen Geheimnis
    unterschrieben). Lesezeichen auf `/<fach>/<thema>…` gehen dorthin, wenn es das Fach hier nicht gibt (sonst wie
    immer zur Anmeldung hier).
  - Wer hier nicht angemeldet ist, aber ein Login-Cookie von Sacré Coeur mitbringt (`sc.…` oder das alte
    `better-auth.…`), kommt beim Öffnen einer Seite gleich zu `sacrecoeur.prepped.at` – nicht bei API-Aufrufen, nicht
    auf Anmelden/Registrieren/Passwort/Datenschutz, nicht wenn man hier angemeldet ist. Das alte Cookie wird dabei
    gelöscht.
- Das eigene Login-Cookie heißt jetzt `prepped.session_token` (einmal neu anmelden auf `test.prepped.at`).

**Beide**: `docker-compose.intern.yml` hängt die App ins Netz `prepped-intern` (eingeschaltet über
`COMPOSE_FILE=docker-compose.yml:docker-compose.intern.yml` in der `.env`; ohne die Zeile ändert sich nichts, und das
Netz muss es nicht geben). `scripts/deploy.sh` legt das Netz an, falls es fehlt. Das Testsystem macht beim
gemeinsamen Login nicht mit (eigenes Cookie, keine Abfrage).

**Abwägung (so gewollt)**: Wer auf `prepped.at` viele Namen durchprobiert, kann erfahren, welche es bei Sacré Coeur
gibt (er wird dann weitergeleitet). Klein gehalten durch den Bot-Schutz vor jedem Anmeldeversuch, die Bremse beim
Anmelden (30 pro IP in 5 Minuten), eine eigene Bremse für die Frage (10 pro IP, 200 gesamt in 15 Minuten – danach
einfach „stimmt nicht“) und die Bremse bei Sacré Coeur. Ob es einen Namen im neuen Prepped gibt, verrät die Antwort
nicht: „gibt es nirgends“ und „falsches Passwort“ sind gleich, und der Schritt dauert in beiden Fällen gleich lang.

### Reihenfolge

1. **Pull Request auf `sacre-coeur`** zusammenführen. Das Auto-Update von Sacré Coeur holt ihn; ohne neue Einträge in
   der `.env` ändert sich am Verhalten nichts. Prüfen: `ls ~/SacreLernen/docker-compose.intern.yml`
2. **Pull Request auf `main`** zusammenführen (Auto-Update des neuen Prepped). Prüfen:
   `ls ~/Prepped/docker-compose.intern.yml`. Danach einmal neu anmelden auf `test.prepped.at` (neuer Cookie-Name).
3. **Vorbereiten** (Schritt a):

   ```bash
   sudo bash ~/Prepped/scripts/zweite-installation.sh --vorbereiten
   ```

   Sichert beide `.env` (`.env.vor-vorbereiten-<zeit>`), legt das Netz `prepped-intern` an, erzeugt ein neues
   gemeinsames Geheimnis und schreibt es in **beide** `.env` (`INTERN_GEHEIMNIS` – die einzige Ausnahme von „nichts
   übertragen“: es wird nur dafür erzeugt), setzt bei Sacré Coeur `COOKIE_DOMAIN=prepped.at`, beim neuen Prepped
   `SC_INTERN_URL=http://sacrelernen-app-1:3000`, bei beiden `COMPOSE_FILE`. Beide Apps starten kurz neu. Die Adressen
   bleiben, wie sie sind; eingeschaltet wird beim neuen Prepped noch nichts.
4. **Ein paar Tage warten** (am besten eine Schulwoche): Wer sich in der Zeit anmeldet oder die Seite öffnet, hat das
   neue Cookie und bleibt nach dem Umschalten angemeldet. Wer nicht da war, muss sich danach einmal neu anmelden.
5. **Umschalten** (Schritt b):

   ```bash
   sudo bash ~/Prepped/scripts/zweite-installation.sh --umschalten
   ```

   Prüft zuerst, ob `https://sacrecoeur.prepped.at` antwortet, sichert beide Datenbanken (`scripts/backup.sh`) und alle
   drei `.env` (`.env.vor-umschalten-<zeit>`, Merkzettel `~/eingang/.vor-umschalten`), dann: Sacré Coeur
   `DOMAIN=sacrecoeur.prepped.at`, neues Prepped `DOMAIN=prepped.at` und `SC_DOMAIN=sacrecoeur.prepped.at`, Eingang
   `HAUPT_ZIEL=prepped`. Etwa eine Minute ist die Seite kurz weg. Zeigt `https://prepped.at/login` danach nicht das neue
   Prepped, geht es von selbst zurück.
6. Nach etwa 4 Wochen kann das Cookie von Sacré Coeur wieder auf `sacrecoeur.prepped.at` beschränkt werden (offen,
   kommt mit einem eigenen kleinen Pull Request – bis dahin `COOKIE_DOMAIN` stehen lassen).

### Prüfen

```bash
# nach dem Vorbereiten (Adressen wie vorher)
cd ~/SacreLernen && grep -E '^(COOKIE_DOMAIN|INTERN_GEHEIMNIS|COMPOSE_FILE)=' .env | sed 's/GEHEIMNIS=.*/GEHEIMNIS=…/'
docker network inspect prepped-intern -f '{{range .Containers}}{{.Name}} {{end}}'   # sacrelernen-app-1 prepped-app-1 …
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://sacrecoeur.prepped.at/api/intern/konto-da   # 404 (von außen)

# nach dem Umschalten
curl -s https://prepped.at/login | grep -o 'https://sacrecoeur.prepped.at/login'   # Link da = neues Prepped
curl -sI https://sacrecoeur.prepped.at/login | head -1                              # 200 – Sacré Coeur
curl -sI 'https://prepped.at/einladung/gibt-es-hier-nicht-1234567' | grep -i location   # → https://sacrecoeur.prepped.at/einladung/…
curl -sI https://prepped.at/api/gesund | head -1                                    # 200
cd ~/eingang && grep HAUPT_ZIEL .env                                                # HAUPT_ZIEL=prepped
```

Im Browser: auf `https://prepped.at/login` mit einem Sacré-Coeur-Benutzernamen und beliebigem Passwort anmelden →
landet auf `https://sacrecoeur.prepped.at/login` mit vorausgefülltem Namen. Wer vorher bei Sacré Coeur angemeldet war,
ist auf `https://sacrecoeur.prepped.at` weiter angemeldet und kommt von `https://prepped.at` direkt dorthin.
Im Protokoll von Sacré Coeur (Admin → Protokoll, Bereich Anmeldung) stehen die Abfragen als „Konto-Abfrage vom
neuen Prepped (Name #…)“.

### Zurück

Umschalten rückgängig (Adressen und `HAUPT_ZIEL` wie vorher; das Vorbereiten bleibt, es schadet nicht):

```bash
sudo bash ~/Prepped/scripts/zweite-installation.sh --zurueckschalten
```

Von Hand: in `~/SacreLernen/.env` `DOMAIN=prepped.at`, in `~/Prepped/.env` `DOMAIN=test.prepped.at` und `SC_DOMAIN=`,
in `~/eingang/.env` `HAUPT_ZIEL=sc`; dann `cd ~/SacreLernen && docker compose up -d`, `cd ~/Prepped && docker compose
up -d`, `cd ~/eingang && docker compose up -d`. Vorbereiten rückgängig: die Kopie `.env.vor-vorbereiten-<zeit>`
zurück nach `.env` (in beiden Ordnern) und jeweils `docker compose up -d`. Daten zurück (selten nötig):
`bash scripts/restore.sh` mit der Sicherung vom Umschalten in `backups/`.

Danach noch offen: Schul-Subdomains in Etappe 2
(der ask-Endpunkt hat dafür schon die Stelle `schulSubdomainErlaubt`).
