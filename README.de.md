<p align="right"><sub><a href="README.md">🇬🇧 English</a> · <b>🇦🇹 Deutsch</b></sub></p>

<p align="center">
  <img src="docs/assets/banner-de.svg" alt="Prepped: selbst gehostete Lernplattform für Schulen, mit KI-Tutor" width="100%">
</p>

<p align="center">
  <a href="https://prepped.at"><img src="https://img.shields.io/badge/Live-prepped.at-ff7a59?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live auf prepped.at"></a>
  <a href="https://puffybooy.github.io/Prepped/"><img src="https://img.shields.io/badge/Zur-Klick--Demo-0f1b33?style=for-the-badge&logo=githubpages&logoColor=white" alt="Klick-Demo"></a>
  <a href="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml"><img src="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
</p>

**Prepped** ist eine Lernplattform, die eine Schule auf ihrem eigenen Server betreibt. Lernstoff, Lernkarten, Probetests und Prüfungsplanung liegen an einem Ort, und ein **KI-Tutor** beantwortet Fragen genau zu der Lerneinheit, die man gerade offen hat. Läuft auf **[prepped.at](https://prepped.at)**.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/dashboard.jpg" alt="Startseite für Schüler:innen mit den nächsten Prüfungen und Fächern"></td>
<td width="50%"><img src="docs/screenshots/lesson.jpg" alt="Interaktive Lernseite mit Übung und Knopf für den KI-Tutor"></td>
</tr>
<tr>
<td align="center"><sub>Startseite: nächste Prüfungen und Fächer auf einen Blick</sub></td>
<td align="center"><sub>Lernseite mit Zufallsübungen und KI-Tutor</sub></td>
</tr>
</table>

> **Zum Namen:** Das Repository hieß früher `SacreLernen` und heißt auf GitHub jetzt `PuffyBooy/Prepped`. Ordner am
> Server (`~/SacreLernen`), Datenbank und Container heißen technisch weiterhin `SacreLernen` bzw. `sacrelernen`.
> Sichtbar ist überall nur der Name „Prepped“.

## Was ist Prepped?

Prepped ist eine Lernseite, die eine Schule auf ihrem eigenen Server betreibt. Der Stoff ist nach
**Fach → Thema → Bereiche** gegliedert; jeder Bereich ist eine interaktive Seite, etwa der komplette Stoff,
Lernkarten, Übungen oder ein Probetest. Schüler:innen sehen, welche Prüfungen anstehen und was dafür zu lernen ist,
und können einem KI-Tutor Fragen zum Stoff stellen. Lehrkräfte verwalten Klassen und Kurse, geben Aufgabenblätter aus
und bauen Lernseiten im Browser, auf Wunsch mit KI. Entstanden ist Prepped für eine einzelne Schule (Sacré Coeur);
der [Mega-Plan](docs/plan-mega.md) beschreibt den Weg zu einer Plattform für viele Schulen auf `prepped.at`,
mit Sacré Coeur unter `sacrecoeur.prepped.at`.

## Funktionen

Eine kurze Übersicht. Alle Details stehen in **[docs/funktionen.md](docs/funktionen.md)**.

**Für Schüler:innen**

- Prüfungsübersicht mit Checkliste und Lernplan bis zum Prüfungstag
- Lernseiten, Lernkarten mit Karteikasten, Übungen mit Zufallsaufgaben, Probetests mit Zeitlimit und ungefährer Note
- Eigene Übungssets, Prüfungsmodus, Fehlerheft mit typischen Fehlern, Matura-Training
- KI-Tutor zum eigenen Stoff (mit Foto vom Heft, mündlichem Üben und „Erklär's mir“); gespeicherte Chats sieht nur die Person selbst
- Latein: Übersetzungs-Trainer mit antippbaren Wörtern, Satzgliedern und Musterübersetzung
- Mathematik mit Formeln in KaTeX und der SRDP-Formelsammlung
- Abgaben abhaken, Fragen an die Lehrkraft, Mitschriften hochladen, Podcasts und Hörfassungen, Kalender-Abo
- Schnellsuche (`Strg+K`), Hilfe-Seite, Einführungs-Tour, installierbar als App am Handy

**Für Lehrkräfte**

- Klassen und Kurse mit eigenem Klassen-Code, Einladungslinks und Schüler-Accounts
- Aufgabenblätter mit Frist, Schwelle in % und freiwilligen Bonus-Beispielen, Export als CSV
- Baukasten: Themen anlegen, Material hochladen (PDF, Fotos, Word, PowerPoint, GoodNotes, Videos), Seiten aus Bausteinen
- KI-Seitenbau aus dem eigenen Material, mit Monatsbudget pro Lehrkraft
- Schularbeitsplan einlesen, Erinnerungen per Mail, Mitteilungen an den Kurs, Beispielkurs zum Ausprobieren

**Für Admins**

- Admin-Panel für Fächer, Klassen, Kurse, Personen, Prüfungen, Postfach und Einstellungen (E-Mail, KI, Impressum)
- Zustand & Backup, Funktionstest, Überwachung mit Alarmen, Protokoll, Monatsbericht per Mail
- Updates ohne Ausfall, Rückweg zur vorigen Version und ein Testsystem mit entschärften Daten

## Technik

| Bereich | Eingesetzt |
|---|---|
| Web-App | [Next.js](https://nextjs.org) 16.4 (App Router), React 19.3, TypeScript 5 |
| Laufzeit | Node.js 22 oder neuer |
| Datenbank | PostgreSQL 17 mit [Drizzle ORM](https://orm.drizzle.team) 0.45, Migrationen als SQL in `drizzle/` |
| Login | [Better Auth](https://www.better-auth.com) 1.7, Passwörter mit argon2id, freiwillige Zwei-Faktor-Anmeldung |
| KI | Anthropic SDK (`@anthropic-ai/sdk` 1.10); optional ElevenLabs für Podcasts, Transkripte und die Spracheingabe im Tutor |
| Suche nach Bedeutung | `@huggingface/transformers` mit einem kleinen Modell am eigenen Server (standardmäßig aus) |
| Formeln | KaTeX 0.19, selbst ausgeliefert (kein CDN) |
| Webserver | Caddy 2 (HTTPS über Let's Encrypt) oder ein vorhandener nginx |
| Betrieb | Docker Compose: App, PostgreSQL, Weiche (für Updates ohne Ausfall), Caddy |
| Tests | Playwright-Browser-Tests, GitHub Actions |

Warum es so gebaut ist, steht in [docs/entwicklung.md](docs/entwicklung.md#warum-es-so-gebaut-ist).

## Schnellstart (lokal entwickeln)

Du brauchst Node.js 22 (oder neuer), Docker und Git.

```bash
git clone https://github.com/PuffyBooy/Prepped.git
cd Prepped && npm install
docker compose -f docker-compose.dev.yml up -d   # Entwicklungs-Datenbank
```

Lege eine Datei `.env.local` an:

```
DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen
BETTER_AUTH_SECRET=irgendein-langer-text-nur-fuer-lokal-1234567890
BETTER_AUTH_URL=http://localhost:3000
```

Tabellen anlegen, Admin erstellen und starten (die Skripte lesen `.env.local` nicht selbst):

```bash
DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen npm run db:migrate
DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen ADMIN_BENUTZERNAME=admin ADMIN_PASSWORT=admin12345 npm run admin:erstellen
npm run dev
```

Dann <http://localhost:3000> öffnen. KI-Key und E-Mail trägst du im Admin-Panel ein (*Admin → Einstellungen*).

| Befehl | Zweck |
|---|---|
| `npm run typecheck` | TypeScript prüfen |
| `npm run lint` | Code-Stil prüfen |
| `npm run build` | Produktions-Build testen |
| `npm run db:generate` | nach einer Änderung in `lib/db/schema.ts` eine neue Migration erzeugen |

Mehr dazu, die Datenbank-Tabellen und die Klick-Demo: [docs/entwicklung.md](docs/entwicklung.md).

## Betrieb / Server

Prepped läuft auf einem Linux-Server (Ubuntu 22.04/24.04 oder Oracle Linux) mit Docker. Nötig sind eine Domain und
HTTPS; 1 CPU und 1–2 GB RAM reichen. Die Einstellungen in `.env` (Domain, Datenbank-Passwort, Login-Geheimnis)
erzeugt `scripts/install.sh`, die Vorlage mit Erklärungen ist [.env.example](.env.example). Alles Weitere
(KI, E-Mail, Impressum) wird im Browser eingestellt.

```bash
git clone -b main https://github.com/PuffyBooy/Prepped.git ~/SacreLernen && cd ~/SacreLernen
sudo bash scripts/install.sh       # Docker, Firewall, .env
bash scripts/deploy.sh             # bauen und starten
bash scripts/create-admin.sh       # Admin-Account anlegen
```

- **Updates:** `scripts/auto-update-einrichten.sh` holt neue Stände von `main` alle 2 Minuten. Die Weiche (`weiche/`)
  schaltet erst auf die neue Version um, wenn sie antwortet; die vorige bleibt für den Rückweg.
- **Testsystem:** `scripts/testsystem.sh` startet eine abgeschottete Kopie mit entschärften Daten unter `test.<domain>`.
- **Backups:** nächtlich, lückenlos auf die Minute (WAL-Archiv), optional verschlüsselt mit restic auf einen zweiten
  Server; abholen mit `scripts/backup-abholen.sh`, zurückspielen mit `scripts/restore.sh` oder `scripts/sicherung.sh`.
- **Härten:** `scripts/haerten.sh` richtet automatische Sicherheitsupdates und fail2ban ein.
- **nginx schon vorhanden?** `scripts/nginx-einrichten.sh` legt eine eigene Seite dafür an.

Die vollständige Anleitung Schritt für Schritt, der Alltag mit allen Befehlen und alles zu Backups:
**[docs/betrieb.md](docs/betrieb.md)**. E-Mail einrichten: [docs/email.md](docs/email.md).

## Betrieb: Worker und zwei Installationen

Seite und Hintergrund-Arbeit laufen in zwei Containern aus demselben Image: `app` (`PREPPED_ROLLE=web`) zeigt nur die
Seite, `worker` (`PREPPED_ROLLE=worker`) verarbeitet PDFs, Videos, Transkripte, KI-Seitenbau und den Zeitplan. Damit die
Seite bei großen Uploads flüssig bleibt, bekommt der Worker höchstens eine halbe CPU und weniger Rechenzeit
(`WORKER_CPUS`, `WORKER_MEM`, `APP_MEM` in `.env`, siehe `.env.example`). Gleichzeitige Jobs und Zeitlimits:
*Admin → Einstellungen → Hintergrund*. Logs: `docker compose logs --tail 100 worker`. Ohne `PREPPED_ROLLE` (lokal, Tests,
Testsystem) läuft wie früher alles in einem Prozess. Details: [docs/entwicklung.md](docs/entwicklung.md).

Das Auto-Update (`scripts/auto-update.sh`) holt den Zweig, der am Server ausgecheckt ist (oder `AUTO_UPDATE_ZWEIG`).

**Zwei Installationen auf einem Server** (Etappe 0b des [Mega-Plans](docs/plan-mega.md)): Sacré Coeur
(`~/SacreLernen`, Zweig `sacre-coeur`, Port 3010) und das neue Prepped (`~/Prepped`, Zweig `main`, Port 3020) laufen
nebeneinander, jede mit eigenen Containern, Datenbank, Backups und Auto-Update (`prepped-update@<name>`, gebaut wird
nacheinander). Alle Namen hängen an `COMPOSE_PROJECT_NAME` (`scripts/installation.sh`); ohne Angabe bleibt alles wie
bisher. Vorne sitzt der gemeinsame Eingang (`eingang/`, Caddy mit on-demand TLS, fragt `/api/intern/tls-erlaubt`).
Einrichten mit `sudo bash scripts/zweite-installation.sh`, zurück mit `--zurueck`. Anleitung (DNS, Oracle, Reihenfolge,
Prüfen): **[docs/server-zwei-installationen.md](docs/server-zwei-installationen.md)**.

## Suchmaschinen (SEO)

Prepped erzeugt `robots.txt` und `sitemap.xml` selbst (`app/robots.ts`, `app/sitemap.ts`). Indexierbar sind nur die
öffentlichen Seiten: Startseite, Demo, Hilfe, Datenschutz und Impressum. Alles hinter dem Login bleibt privat.

- Die Basis-Adresse für Metadaten und absolute Links kommt aus `BETTER_AUTH_URL`.
- Für die Vorschau beim Teilen gibt es ein Open-Graph-Bild (`app/opengraph-image.tsx`), die Startseite enthält
  strukturierte Daten (JSON-LD).
- `GOOGLE_SITE_VERIFICATION` in der `.env` setzt den Bestätigungs-Code für die Google Search Console.
- `SUCHMASCHINEN=aus` in der `.env` sperrt die Indexierung vollständig.
- Hosts, die mit `sacrecoeur.`, `test.` oder `test-sc.` beginnen, werden automatisch gesperrt: `robots.txt` liefert
  `Disallow: /`, jede Antwort trägt `X-Robots-Tag: noindex`.

### Google Search Console einrichten

1. In der [Search Console](https://search.google.com/search-console) eine **Domain-Property** für die Domain anlegen.
2. Den angezeigten **DNS-TXT-Eintrag** beim Domain-Anbieter eintragen (oder `GOOGLE_SITE_VERIFICATION` setzen und neu
   deployen) und bestätigen.
3. Unter *Sitemaps* `https://<domain>/sitemap.xml` einreichen.
4. Mit der **URL-Prüfung** die Startseite prüfen und *Indexierung beantragen*.
5. Optional die Property in die [Bing Webmaster Tools](https://www.bing.com/webmasters) importieren.

## Tests

In `tests/e2e/` liegen mehr als 50 Browser-Tests mit Playwright. Statt echter Dienste antworten Test-Server für KI
(`mock.js`), ElevenLabs (`eleven.js`) und Mail (`smtp.js`); es braucht keine Schlüssel.

```bash
npm install --no-save playwright && npx playwright install chromium
TEST_DATABASE_URL=postgres://sl:sl@localhost:5432/sl_test tests/e2e/lauf.sh --frisch
```

`--frisch` setzt die Testdatenbank und `uploads/` auf die Grunddaten zurück und **löscht alles darin**. Nur mit einer
eigenen Testdatenbank verwenden. Lokal werden zusätzlich PostgreSQL, `ffmpeg` und Ghostscript gebraucht.

Auf GitHub läuft der Workflow [Tests](.github/workflows/tests.yml) bei jedem Pull Request und jedem Push auf `main`:
Typprüfung, Lint ohne Warnungen und `npm audit` (ab „hoch“), daneben die Browser-Tests gegen die gebaute App mit
PostgreSQL 17 – in bis zu 4 Teilen gleichzeitig, bei Pull Requests nur die von der Änderung betroffenen (Label
`alle-tests` erzwingt alle). Bei Fehlern hängen die Logs als *test-logs-teil-N* am Lauf. Dependabot hält Pakete aktuell.
Details: [docs/entwicklung.md](docs/entwicklung.md#browser-tests).

## Neue Inhalte

Am einfachsten im Browser: *Unterricht → Mein Stoff* (siehe [Baukasten](docs/funktionen.md#baukasten-stoff-im-browser-bauen)).
Fertige HTML-Seiten kommen als Ordner nach `inhalte/<fach>/<thema>/<bereich>/`; wie das geht, steht in
**[NEUES-THEMA.md](NEUES-THEMA.md)**. Gestaltungsregeln: [docs/inhalt-design.md](docs/inhalt-design.md),
Format des Übersetzungs-Trainers: [docs/uebersetzung-format.md](docs/uebersetzung-format.md).

## Projektstruktur

```
├── app/            Seiten und Server-Routen (Next.js App Router)
├── components/     Bausteine der Oberfläche (Kopfzeile, Tutor, Navigation, Seiten-Bausteine)
├── lib/            Logik: Datenbank, Login, Inhalte, KI, Jobs, Sicherheit
├── drizzle/        Datenbank-Migrationen (SQL), laufen beim Deploy
├── inhalte/        Lerninhalte als HTML: ein Ordner pro Fach, darin pro Thema
├── vorlagen/       Vorlagen für neue Themen-Seiten
├── public/         Statische Dateien: Schriften, KaTeX, Icons, Formelsammlung, Service Worker
├── demo/           Klick-Demo für GitHub Pages (Nachbau ohne Server)
├── weiche/         Caddy-Weiche für Updates ohne Ausfall
├── scripts/        Installieren, Deploy, Backup, Härten, Testsystem, Hilfsprogramme
├── tests/e2e/      Playwright-Browser-Tests und Test-Server
├── docs/           Dokumentation und Pläne
├── .github/        CI-Workflows und Dependabot
├── docker-compose.yml      App, PostgreSQL, Weiche, Caddy
├── docker-compose.dev.yml  Datenbank für die lokale Entwicklung
├── Dockerfile · Caddyfile · proxy.ts · next.config.ts
└── .env.example    Vorlage für die Einstellungen am Server
```

Eine ausführlichere Übersicht mit allen Datenbank-Tabellen: [docs/entwicklung.md](docs/entwicklung.md#was-wo-liegt).

## Datenschutz & Sicherheit

Prepped ist darauf ausgelegt, mit möglichst wenig Daten auszukommen und sie am eigenen Server zu halten:

- Keine externen Schriften, Skripte oder CDNs; strenge Sicherheits-Header mit Content-Security-Policy (Nonce).
- Datenschutzerklärung und Impressum werden im Admin-Panel gepflegt; „Meine Daten herunterladen“ und „Konto löschen“
  unter *Mein Konto*.
- KI-Fragen gehen erst nach Einwilligung an Anthropic (USA); Tutor-Chats sieht nur die Person selbst, mit einstellbarer
  Löschfrist.
- Geheimnisse nur in `.env` am Server; Passwörter als argon2id-Hash, Keys und Mail-Inhalte verschlüsselt in der Datenbank.
- Row-Level-Security auf persönlichen Tabellen, Prüfung aller Eingaben und Uploads am Server, Rate-Limits, Bot-Schutz
  ohne fremde Dienste, nur HTTPS.

Alle Einzelheiten (Rate-Limits, Header-Tabelle, Umgang mit Prompt-Injection, Schlüsselwechsel, fail2ban):
**[docs/sicherheit.md](docs/sicherheit.md)**.

## Weitere Dokumentation

| Datei | Inhalt |
|---|---|
| [docs/funktionen.md](docs/funktionen.md) | alle Funktionen im Detail, Admin-Panel, Baukasten, Üben, Termine |
| [docs/betrieb.md](docs/betrieb.md) | Server einrichten, Auto-Update, Testsystem, Alltag, Backup und Wiederherstellen |
| [docs/server-zwei-installationen.md](docs/server-zwei-installationen.md) | zwei Installationen auf einem Server, gemeinsamer Eingang |
| [docs/sicherheit.md](docs/sicherheit.md) | Datenschutz, Sicherheits-Header, Rate-Limits, Härtung |
| [docs/entwicklung.md](docs/entwicklung.md) | Projektaufbau, Datenbank-Tabellen, lokal entwickeln, Tests, Klick-Demo, Technik-Entscheidungen |
| [docs/email.md](docs/email.md) | E-Mail-Versand einrichten |
| [NEUES-THEMA.md](NEUES-THEMA.md) | neues Thema als HTML-Seiten anlegen |
| [docs/plan-mega.md](docs/plan-mega.md) | Plan: Prepped für alle Schulen |
| [docs/umbau-plan.md](docs/umbau-plan.md), [docs/plattform-plan.md](docs/plattform-plan.md) | frühere Pläne |

## 📄 Lizenz

Alle Rechte vorbehalten. Der Quellcode ist zum Anschauen öffentlich, darf aber ohne meine schriftliche Erlaubnis nicht verwendet, kopiert, verändert oder weitergegeben werden. Fremde Bibliotheken, Schriften und Lernmaterialien behalten ihre eigenen Lizenzen. Details: [LICENSE](LICENSE).


---

<p align="center"><sub>Gebaut von <a href="https://github.com/PuffyBooy">Alexander Höbe</a> in Wien</sub></p>
