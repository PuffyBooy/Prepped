<p align="right"><sub><a href="README.md">🇬🇧 English</a> · <b>🇦🇹 Deutsch</b></sub></p>

<p align="center">
  <img src="docs/assets/banner-de.svg" alt="Prepped: Lernplattform für Schulen in Österreich, mit KI-Tutor" width="100%">
</p>

<p align="center">
  <a href="https://prepped.at"><img src="https://img.shields.io/badge/Live-prepped.at-c6f432?style=for-the-badge&logo=googlechrome&logoColor=c6f432&labelColor=111111" alt="Live auf prepped.at"></a>
  <a href="https://puffybooy.github.io/Prepped/"><img src="https://img.shields.io/badge/Zur-Klick--Demo-111111?style=for-the-badge&logo=githubpages&logoColor=c6f432" alt="Klick-Demo"></a>
  <a href="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml"><img src="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
</p>

<p align="center"><b>Schularbeit am Freitag? Passt.</b><br>
Aus deinem eigenen Stoff werden Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist,<br>
und ein KI-Tutor hilft dir, der deinen Stoff kennt und Tipps gibt statt Lösungen.</p>

<p align="center">
  <img src="docs/screenshots/landing-hell.png" alt="Startseite von Prepped: „Schularbeit am Freitag? Passt.“ mit Lernseite, Lernkarte und Schnell-Quiz" width="100%">
</p>

**Prepped** ist eine Lernplattform für Schüler:innen und Lehrkräfte in Österreich, gebaut für den Schulalltag hier:
Schularbeit, Test, Matura. Sie läuft für alle auf **[prepped.at](https://prepped.at)** und als eigene Installation für
einzelne Schulen, zum Beispiel **sacrecoeur.prepped.at** für Sacré Coeur Wien, wo alles angefangen hat.

> **Zum Namen:** Das Repository hieß früher `SacreLernen` und heißt auf GitHub jetzt `PuffyBooy/Prepped`. Ordner am
> Server (`~/SacreLernen`), Datenbank und Container heißen bei der ersten Installation technisch weiterhin
> `SacreLernen` bzw. `sacrelernen`. Sichtbar ist überall nur der Name „Prepped“.

## 💡 Was Prepped besonders macht

| | |
|---|---|
| 📸 **Dein Stoff, kein Lehrbuch** | Hochgeladen wird, was wirklich im Unterricht dran war: Fotos vom Heft, PDFs, Word, PowerPoint, GoodNotes, Videos oder einfach Text. Prepped macht daraus Lernseite, Lernkarten, Übungen und einen Probetest. |
| 🧑‍🏫 **Ein Tutor, der nicht vorsagt** | Der KI-Tutor kennt das Thema und den Abschnitt, der gerade offen ist. Er gibt zuerst Tipps statt Lösungen, prüft ein Foto deiner Rechnung, fragt dich mündlich ab, lässt dich selbst erklären („Erklär's Mia“), prüft Latein-Übersetzungen und verlinkt Videos der Lehrkraft an der richtigen Stelle. |
| 🛠️ **Ein Tutor mit Werkzeugen** | Er sieht nach, wie viele Beispiele noch offen sind, liest dein Fehlerheft, baut Übungssets, Lernkarten und Zusammenfassungen, kennt deine nächste Prüfung, zeichnet Graphen mit Reglern und sucht im Web (mit Tageslimit). Abgehakt wird nur, wenn du es bestätigst. |
| ✅ **„Bin ich bereit?“ als Hauptfrage** | Jede Prüfung hat eine Checkliste und einen Lernplan bis zum Tag. „Heute“ zeigt, was als Nächstes kommt, wie viele Tage bleiben und was du üben solltest. Abhaken ist ein kleiner, schöner Moment, mit Absicht. |
| 🇦🇹 **Für Österreichs Schulen gemacht** | Schularbeit, Notenschlüssel nach LBVO und Notenrechner, SRDP-Schreibweise in Mathe, Matura-Wege (Mathe AHS und BHS, Deutsch, Englisch, Latein, mündliche Matura) und eine Schulsuche mit amtlichen Daten von Statistik Austria und dem BEV-Adressregister. |
| 🔒 **Datenschutz von Anfang an** | Keine fremden Schriften, Skripte oder CDNs. KI erst nach Einwilligung, unter 14 mit Zustimmung der Eltern, soziale Funktionen am Anfang aus, Tutor-Chats sieht nur die Person selbst. Anmelden mit Einmalcode per Mail oder Passkey. |

## 📷 Einblicke

<table>
<tr>
<td width="50%"><img src="docs/screenshots/heute-hell.png" alt="Startseite „Heute“ mit Countdown zur nächsten Prüfung, Tutor-Feld und nächsten Schritten"></td>
<td width="50%"><img src="docs/screenshots/tutor.png" alt="KI-Tutor erklärt die Fläche unter x² Schritt für Schritt mit Formeln"></td>
</tr>
<tr>
<td align="center"><sub><b>Heute:</b> nächste Prüfung, Tutor fragen, als Nächstes, weiterlernen, üben</sub></td>
<td align="center"><sub><b>KI-Tutor:</b> Schritt für Schritt, mit echten Formeln</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/lernseite.png" alt="Lernseite Integralrechnung mit Formeln und Checkliste"></td>
<td width="50%"><img src="docs/screenshots/uebung-oder-pruefung.png" alt="Übungsseite mit gelöster Aufgabe und Spickzettel"></td>
</tr>
<tr>
<td align="center"><sub><b>Lernseite</b> mit der Checkliste zum Thema</sub></td>
<td align="center"><sub><b>Üben</b> mit neuen Zahlen bei jedem Versuch und sofortiger Rückmeldung</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/lehrkraft-baukasten.png" alt="Baukasten für Lehrkräfte mit Bausteinen, Seite und KI-Aktionen"></td>
<td width="50%"><img src="docs/screenshots/heute-dunkel.png" alt="Startseite im dunklen Modus"></td>
</tr>
<tr>
<td align="center"><sub><b>Baukasten</b> für Lehrkräfte, mit KI-Vorschlägen</sub></td>
<td align="center"><sub><b>Dunkler Modus</b></sub></td>
</tr>
</table>

<p align="center">
  <img src="docs/screenshots/handy-heute.png" alt="Startseite am Handy" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/handy-tutor.png" alt="KI-Tutor am Handy" width="260">
  <br><sub>Am Handy, als App installierbar</sub>
</p>

## Funktionen

Eine kurze Übersicht. Alle Details stehen in **[docs/funktionen.md](docs/funktionen.md)**.

**Für Schüler:innen**

- „Heute“ mit nächster Prüfung, offenen Aufgaben und Vorschlägen
- Prüfungen mit Checkliste, Lernplan und Kalender-Abo, dazu eigene Prüfungen nur für dich
- Lernseiten, Lernkarten mit Karteikasten, Übungen mit Zufallszahlen, Probetests mit Zeitlimit und ungefährer Note
- Eigene Übungssets, Prüfungsmodus, Fehlerheft, Matura-Training
- KI-Tutor (siehe oben); gespeicherte Chats sieht nur die Person selbst
- Latein: Übersetzungs-Trainer mit antippbaren Wörtern, Satzgliedern und Musterübersetzung
- Mathematik mit Formeln in KaTeX und der SRDP-Formelsammlung
- Abgaben abhaken, Fragen an die Lehrkraft, Mitschriften hochladen, Podcasts und Hörfassungen
- Schnellsuche (`Strg+K`), Hilfe-Seite, Einführungs-Tour, hell und dunkel, als App am Handy installierbar

**Für Lehrkräfte**

- Klassen und Kurse mit Klassen-Code, Einladungslinks und Schüler-Vorschau
- Aufgabenblätter mit Frist, Schwelle in %, freiwilligen Bonus-Beispielen und Export als CSV
- Einreichungen, Rückmeldungen und Schreibaufgaben mit KI-Korrektur
- Baukasten: Material hochladen oder Text einfügen, die KI schlägt Seiten vor, „Ganze Seite mit KI verbessern“,
  Lernkarten, Übungen und Hörfassung gleich dazu
- Medienablage mit Video-Transkripten und Zeitstempeln
- Schularbeitsplan einlesen, Mitteilungen an den Kurs, Erinnerungen per Mail, Beispielkurs zum Ausprobieren
- KI-Monatsbudget pro Lehrkraft

**Für Schulen und Admins**

- Eigene Installation pro Schule mit eigener Datenbank, eigenem Auftritt und eigenen Regeln fürs Registrieren
- Admin-Zentrale: Fächer, Klassen, Kurse, Personen, Prüfungen, Postfach, Pläne und Codes, KI, Rechtstexte
- Schalter mit Tester-Gruppe: Neues zuerst ausprobieren, dann für alle freigeben
- Überwachung mit Alarmen, Sentry, Protokoll, Sicherheits-Ampel, Monatsbericht per Mail
- Updates ohne Ausfall mit Rückweg, nächtliche Backups auf die Minute genau, Testsystem mit entschärften Daten

**Gerade im Test** (zuerst für die Tester-Gruppe an): Lerngruppen, in denen Schüler:innen Stoff hochladen und die KI
ein ganzes Lernpaket baut, Challenges und Bestenlisten für alle, die mitmachen, Teilen mit Parallelklassen,
gemeinsamer Prüfungskalender, Vokabel- und Verbtrainer, Probeschularbeit, Notenrechner, Tagesziel und Einladungslinks.

## Technik

| Bereich | Eingesetzt |
|---|---|
| Web-App | [Next.js](https://nextjs.org) 16.4 (App Router), React 19.3, TypeScript 5 |
| Laufzeit | Node.js 22 oder neuer |
| Datenbank | PostgreSQL 17 mit [Drizzle ORM](https://orm.drizzle.team), über 60 Migrationen als SQL in `drizzle/` |
| Login | [Better Auth](https://www.better-auth.com): Einmalcode per Mail, Passwort (argon2id), Passkeys, freiwillige Zwei-Faktor-Anmeldung |
| KI | Anthropic SDK (Claude) mit Werkzeugen, Websuche und Batch-API für günstigere Hintergrund-Jobs; optional ElevenLabs für Hörfassungen, Transkripte und Spracheingabe |
| Editor | [Puck](https://puckeditor.com) (Baukasten) und Tiptap, rund 38 Bausteine |
| Suche nach Bedeutung | `@huggingface/transformers` mit einem kleinen Modell am eigenen Server (standardmäßig aus) |
| Formeln | KaTeX, selbst ausgeliefert (kein CDN) |
| Überwachung | Sentry (nur wenn eingerichtet, läuft über die eigene Seite) |
| Webserver | Caddy 2 (HTTPS über Let's Encrypt), gemeinsamer Eingang mit on-demand TLS, oder ein vorhandener nginx |
| Betrieb | Docker Compose: App, Worker, PostgreSQL, Weiche (Updates ohne Ausfall), Caddy; Image am Server gebaut oder fertig von GitHub (ghcr) |
| Tests | über 120 Playwright-Browser-Tests samt Layout-Prüfung, GitHub Actions, Dependabot |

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
bash scripts/deploy.sh             # bauen (oder Image von GitHub holen) und starten
bash scripts/create-admin.sh       # Admin-Account anlegen
```

- **Updates:** `scripts/auto-update-einrichten.sh` holt neue Stände des Zweigs alle 2 Minuten, sobald die Tests auf
  GitHub grün sind (und, wenn eingerichtet, das Image dort fertig ist). Die Weiche (`weiche/`) schaltet erst auf die
  neue Version um, wenn sie antwortet; die vorige bleibt für den Rückweg. Image von GitHub:
  [docs/server-image-von-github.md](docs/server-image-von-github.md).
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

**Zwei Installationen auf einem Server:** Sacré Coeur
(`~/SacreLernen`, Zweig `sacre-coeur`, Port 3010) und das neue Prepped (`~/Prepped`, Zweig `main`, Port 3020) laufen
nebeneinander, jede mit eigenen Containern, Datenbank, Backups und Auto-Update (`prepped-update@<name>`, gebaut wird
nacheinander). Alle Namen hängen an `COMPOSE_PROJECT_NAME` (`scripts/installation.sh`); ohne Angabe bleibt alles wie
bisher. Vorne sitzt der gemeinsame Eingang (`eingang/`, Caddy mit on-demand TLS, fragt `/api/intern/tls-erlaubt`).
Einrichten mit `sudo bash scripts/zweite-installation.sh`, zurück mit `--zurueck`. Anleitung (DNS, Oracle, Reihenfolge,
Prüfen): **[docs/server-zwei-installationen.md](docs/server-zwei-installationen.md)**.

## Suchmaschinen (SEO)

Prepped erzeugt `robots.txt` und `sitemap.xml` selbst (`app/robots.ts`, `app/sitemap.ts`). Indexierbar sind nur die
öffentlichen Seiten: Startseite, Funktionen, So funktioniert's, Für Schulen, Preise, FAQ, Schulsuche, Presse,
Kontakt, Demo, Hilfe und die Rechtstexte. Alles hinter dem Login bleibt privat.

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

In `tests/e2e/` liegen mehr als 120 Browser-Tests mit Playwright. Statt echter Dienste antworten Test-Server für KI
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
├── inhalte/        optionale HTML-Themen (hier leer): ein Ordner pro Fach, darin pro Thema
├── public/         Statische Dateien: Schriften, KaTeX, Icons, Formelsammlung, Service Worker
├── demo/           Klick-Demo für GitHub Pages (Nachbau ohne Server)
├── weiche/         Caddy-Weiche für Updates ohne Ausfall
├── scripts/        Installieren, Deploy, Backup, Härten, Testsystem, Hilfsprogramme
├── tests/e2e/      Playwright-Browser-Tests und Test-Server
├── docs/           Dokumentation
├── .github/        CI-Workflows und Dependabot
├── docker-compose.yml      App, PostgreSQL, Weiche, Caddy
├── docker-compose.dev.yml  Datenbank für die lokale Entwicklung
├── Dockerfile · Caddyfile · proxy.ts · next.config.ts
└── .env.example    Vorlage für die Einstellungen am Server
```

Eine ausführlichere Übersicht mit allen Datenbank-Tabellen: [docs/entwicklung.md](docs/entwicklung.md#was-wo-liegt).

## Datenschutz & Sicherheit

Prepped kommt mit möglichst wenig Daten aus und hält sie am eigenen Server in der EU:

- Keine externen Schriften, Skripte oder CDNs; strenge Sicherheits-Header mit Content-Security-Policy (Nonce).
- KI-Fragen erst nach Einwilligung; unter 14 mit Zustimmung der Eltern; Tutor-Chats sieht nur die Person selbst, mit
  einstellbarer Löschfrist.
- „Wer lernt was“ und Bestenlisten sind aus, bis man sie selbst einschaltet; Namensprüfung gegen unpassende Namen.
- Geheimnisse nur in `.env` am Server; Passwörter als argon2id-Hash, Keys und Mail-Inhalte verschlüsselt in der Datenbank.
- Row-Level-Security auf persönlichen Tabellen, Prüfung aller Eingaben und Uploads am Server, Rate-Limits, Bot-Schutz
  ohne fremde Dienste, nur HTTPS.
- „Meine Daten herunterladen“ und „Konto löschen“ unter *Mein Konto*.

Welche Dienste welche Daten bekommen (Anthropic für die KI, optional ElevenLabs, Sentry, Login mit Google/Apple),
steht in der Datenschutzerklärung. Datenschutzerklärung, Impressum und Nutzungsbedingungen werden im Admin-Panel
gepflegt. Alle technischen Einzelheiten (Rate-Limits, Header-Tabelle, Umgang mit Prompt-Injection, Schlüsselwechsel,
fail2ban): **[docs/sicherheit.md](docs/sicherheit.md)**. Sicherheitslücke gefunden? Siehe [SECURITY.md](SECURITY.md).

## Weitere Dokumentation

| Datei | Inhalt |
|---|---|
| [docs/funktionen.md](docs/funktionen.md) | alle Funktionen im Detail, Admin-Panel, Baukasten, Üben, Termine |
| [docs/betrieb.md](docs/betrieb.md) | Server einrichten, Auto-Update, Testsystem, Alltag, Backup und Wiederherstellen |
| [docs/server-zwei-installationen.md](docs/server-zwei-installationen.md) | zwei Installationen auf einem Server, gemeinsamer Eingang |
| [docs/server-image-von-github.md](docs/server-image-von-github.md) | fertiges Image von GitHub holen statt am Server bauen (einmalige Einrichtung) |
| [docs/sicherheit.md](docs/sicherheit.md) | Datenschutz, Sicherheits-Header, Rate-Limits, Härtung |
| [docs/entwicklung.md](docs/entwicklung.md) | Projektaufbau, Datenbank-Tabellen, lokal entwickeln, Tests, Klick-Demo, Technik-Entscheidungen |
| [docs/email.md](docs/email.md) | E-Mail-Versand einrichten |
| [NEUES-THEMA.md](NEUES-THEMA.md) | neues Thema als HTML-Seiten anlegen |

## ⚖️ Rechtliches

- **Betreiber:** prepped.at betreibt eine Privatperson in Wien. Impressum, Datenschutzerklärung und
  Nutzungsbedingungen stehen auf der Seite: [Impressum](https://prepped.at/impressum) ·
  [Datenschutz](https://prepped.at/datenschutz) · [Nutzungsbedingungen](https://prepped.at/nutzungsbedingungen).
  Dieses Repository enthält den Code, nicht die verbindlichen Rechtstexte.
- **Nicht amtlich:** Prepped ist ein unabhängiges Projekt und steht in keiner Verbindung zum Bildungsministerium, zur
  SRDP/Matura-Stelle oder zu einer Schule, außer eine Schule betreibt ihre eigene Installation.
- **Fremde Daten:** Schulnamen und Orte stammen von Statistik Austria („Schulen in Österreich“), Adressen aus dem
  Österreichischen Adressregister (BEV), beide unter CC BY 4.0. Die SRDP-Formelsammlung gehört ihren Rechteinhabern.
- **Mitmachen:** siehe [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 Lizenz

Alle Rechte vorbehalten. Der Quellcode ist zum Anschauen öffentlich, darf aber ohne meine schriftliche Erlaubnis nicht verwendet, kopiert, verändert oder weitergegeben werden. Fremde Bibliotheken, Schriften, Daten und Lernmaterialien behalten ihre eigenen Lizenzen. Details: [LICENSE](LICENSE).


---

<p align="center"><sub>Gebaut von <a href="https://github.com/PuffyBooy">Alexander Höbe</a> in Wien · Be prepped.</sub></p>
