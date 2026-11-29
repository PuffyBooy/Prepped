# Zwei Installationen auf einem Server

Sacré Coeur und das neue Prepped laufen auf demselben Server nebeneinander – jede als eigene Installation mit eigenen
Containern, eigener Datenbank, eigenen Geheimnissen, Backups und eigenem Auto-Update. Vorne sitzt **ein** gemeinsamer
Eingang (Caddy auf Port 80/443), der die Anfragen nach Adresse verteilt. Hintergrund: [plan-mega.md](plan-mega.md),
Abschnitt 5 (Etappe 0b).

```
                Internet :80/:443
                       │
        ┌──────────────┴──────────────┐
        │ Eingang (~/eingang, Caddy)   │  Zertifikate „on demand“, nur für erlaubte Adressen
        └──────┬───────────────┬──────┘
 test.prepped.at,│               │ sacrecoeur.prepped.at, test-sc.prepped.at,
 später Schulen  │               │ prepped.at (bis zum Umschalten in Etappe 0c)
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
- [Was in Etappe 0c kommt](#was-in-etappe-0c-kommt)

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
| Testsystem | Projekt `sacrelernen-test`, Port 3011, `test-sc.prepped.at` | Projekt `prepped-test`, Port 3030 |
| Backups (in `backups/`) | `sacrelernen-….dump`, `mitschriften-….tar.gz` (wie bisher) | `prepped-….dump`, `prepped-mitschriften-….tar.gz` |
| Verschlüsselte Sicherung | `<zielordner>/verschluesselt` (wie bisher) | `<zielordner>/verschluesselt-prepped` |
| Adresse | `prepped.at` → ab 0c `sacrecoeur.prepped.at` | `test.prepped.at` → ab 0c `prepped.at` |

Ohne neue Einträge in der `.env` verhält sich Sacré Coeur genau wie vorher: alte Backups, „Zurück zur vorigen
Version“ und die Sicherung am zweiten Server finden alles wieder. Der einzige neue Eintrag in Sacré Coeurs `.env`
(macht das Skript): `TEST_PORT=3011` und `TEST_DOMAIN=test-sc.prepped.at`, weil 3020 jetzt dem neuen Prepped gehört.

Gebaut wird nie gleichzeitig (1 CPU): Beide Auto-Updates teilen sich die Sperre `~/.prepped-bauen.lock`. Baut gerade
die eine, kommt die andere zwei Minuten später dran.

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
```

Nach einer Änderung: `cd ~/eingang && docker compose up -d`.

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
Etappe 0c (Login-Cookie und erlaubte Adressen). Bis dahin melden sich alle weiter auf `prepped.at` an.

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

## Was in Etappe 0c kommt

- **SC-Pull-Request**: Login-Cookie mit `Domain=prepped.at` und eigenem Präfix (`sc`), `trustedOrigins` um
  `sacrecoeur.prepped.at` ergänzt, interner Endpunkt für die Konto-Abfrage.
- **Umschalten**: in `~/SacreLernen/.env` `DOMAIN=sacrecoeur.prepped.at`, in `~/Prepped/.env` `DOMAIN=prepped.at`,
  in `~/eingang/.env` `HAUPT_ZIEL=prepped` – dann zeigt `prepped.at` auf das neue Prepped.
- Das neue Prepped kümmert sich um Altlasten auf `prepped.at` (alter Service Worker, alte Mail-Links → weiter zu
  `sacrecoeur.prepped.at`) und den gemeinsamen Login.
- Cookie-Präfix pro Installation (`cookiePrefix` in Better Auth).
- Danach: `test.prepped.at` auf das Testsystem des neuen Prepped (Eingang), Schul-Subdomains in Etappe 2
  (der ask-Endpunkt hat dafür schon die Stelle `schulSubdomainErlaubt`).
