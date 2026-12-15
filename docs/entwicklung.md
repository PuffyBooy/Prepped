# Entwicklung: Aufbau, lokal starten, Tests, Demo

[← zurück zur README](../README.de.md)

Für alle, die am Code arbeiten: wo was liegt, die Datenbank-Tabellen, lokal entwickeln, Browser-Tests,
die Klick-Demo und warum Prepped technisch so gebaut ist.

## Inhalt

1. [Was wo liegt](#was-wo-liegt)
2. [Lokal entwickeln](#lokal-entwickeln)
3. [Klick-Demo auf GitHub Pages](#klick-demo-auf-github-pages)
4. [Warum es so gebaut ist](#warum-es-so-gebaut-ist)

---

## Was wo liegt

```
Prepped/
├── inhalte/              ← optionale HTML-Themen (im Repository leer): ein Ordner pro Fach, darin pro Thema
├── demo/                 ← Klick-Demo für GitHub Pages (Nachbau zum Anschauen, ohne Server)
├── app/                  ← die Seiten der Webseite (Next.js)
│   ├── login/ registrieren/ konto/
│   ├── [fach]/           ← ein Fach: nächste Prüfungen + alle Themen (nach Datum)
│   ├── pruefungen/       ← alle Prüfungen und die Seite einer Prüfung („Das kommt dran“)
│   ├── suche/            ← Suche über Fächer, Themen, Prüfungen und Seitentexte
│   ├── wuensche/         ← Wunsch-Box: Stoff wünschen, „Ich auch“, erledigte Wünsche
│   ├── fragen/           ← Fragen für den Lehrer (mit großer „Herzeigen“-Ansicht)
│   ├── mitschriften/     ← Mitschriften hochladen (nur der Admin sieht sie)
│   ├── chats/            ← Meine Tutor-Chats (gespeicherte Gespräche, nur die eigenen)
│   ├── merkzettel/       ← Merkzettel (liegt nur im Browser)
│   ├── [fach]/[thema]/   ← Bereiche eines Themas als Kacheln
│   ├── [fach]/[thema]/[bereich]/ ← die Seite eines Bereichs mit Kopfzeile und Tutor
│   ├── admin/            ← Admin-Bereich: Fächer, Klassen, Kurse, Personen … (lib/admin-menue.ts)
│   └── api/              ← Server-Routen: Login, Themen-Dateien, KI-Tutor, Mitschriften (Upload/Download)
├── components/           ← Bausteine: Kopfzeile, Tutor-Chat, Hell/Dunkel-Knopf …
├── lib/                  ← Logik: Datenbank, Login, Inhalte einlesen, Tutor
├── drizzle/              ← Datenbank-Migrationen (werden beim Deploy ausgeführt)
├── scripts/              ← install.sh, deploy.sh, create-admin.sh, backup.sh, restore.sh
├── docker-compose.yml    ← App + PostgreSQL + Caddy (HTTPS)
├── Caddyfile             ← Webserver-Einstellungen
├── .env.example          ← Vorlage für die Einstellungen (mit Erklärungen)
└── NEUES-THEMA.md        ← Anleitung: HTML-Thema in inhalte/ anlegen
```

### Datenbank-Tabellen

| Tabelle | Inhalt |
|---|---|
| `user`, `session`, `account` | Accounts (mit Vor- und Nachname und fester Nummer #1001 …), Logins (Session-Cookies), Passwort-Hashes. Verwaltet von der Login-Bibliothek. |
| `rate_limit`, `login_fehlversuch` | Zähler für das Login-Limit (gegen Passwort-Raten) |
| `einstellung` | Klassen-Code und Tutor-Tageslimit |
| `tutor_freischaltung` | Mehr Tutor-Fragen für einzelne Personen: eigenes Tageslimit und Extra-Fragen für heute |
| `thema_sichtbarkeit` | Dein Admin-Schalter „sichtbar/unsichtbar“ pro Thema |
| `pruefung` | Im Admin angelegte Prüfungen: Fach, Art, Titel, Datum, Themen, Notiz |
| `pruefung_klasse` | Für welche Klassen eine Prüfung gilt (keine Zeile = für alle) |
| `wunsch`, `wunsch_stimme` | Stoff-Wünsche (Text, wofür, von wem, Status, Antwort des Admins) und die „Ich auch“-Stimmen |
| `seitenaufruf` | Wer hat wann welches Thema geöffnet (Statistik) |
| `besuch` | Besucherstatistik – nur mit Einwilligung im Cookie-Banner, ohne IP, 14 Monate |
| `tutor_frage` | Eine Zeile pro KI-Frage: wer, wann, welches Thema, wie viele Tokens (für Limit und Statistik), ohne Text. |
| `tutor_chat`, `tutor_nachricht` | Gespeicherte Tutor-Gespräche. **Nur die Person selbst sieht sie** (nicht im Admin-Bereich), löschbar, nach 6 Monaten automatisch gelöscht. Fotos werden nie gespeichert. |
| `klasse`, `klassen_mitglied` | Klassen (Name, Schuljahr, Code) und wer darin Schüler bzw. Lehrkraft ist |
| `aufgabenblatt` | Aufgabenblätter einer Klasse: Titel, Eingabe, erkannte Beispiele, freiwillige Bonus-Stufen (`bonus`: Belohnung + Beispiele), Frist, was nach der Frist gilt, Schwelle in % |
| `abgabe`, `abgabe_frage`, `abgabe_kommentar` | Abgehakte Beispiele (mit „verspätet“), Fragen zu einzelnen Beispielen und Kommentare zum Blatt |
| `protokoll` | Protokoll für den Admin (was, wer, wann, gekürzte IP), 1 Jahr |
| `mail_ausgang` | Warteschlange der E-Mails (mit Versuchen und Fehler), verschickte nach 30 Tagen gelöscht |
| `kurs`, `kurs_klasse`, `kurs_lehrkraft`, `kurs_thema` | Kurse, ihre Klassen und Lehrkräfte, zugewiesener Stoff |
| `thema_info` | Wem ein Thema gehört, ob es alle sehen dürfen |
| `abgabe_datei` | Hochgeladene Fotos/PDFs zu Aufgabenblättern (Dateien im Upload-Ordner) |
| `einladung` | Einladungen: Link-Token und Zugangscode, Rolle, Klasse, E-Mail (falls verschickt), Gültigkeit, Nutzungen |
| `demo_welt` | Demo zum Ausprobieren: eine Zeile pro laufender Demo (Lehrkraft, Schüler:in, Ablaufzeit). Demo-Nutzer, -Klassen und -Kurse tragen die Nummer in `demo_welt`; nach 2 Stunden wird alles gelöscht. |
| `lehrer_frage` | „Fragen für den Lehrer“: Text, Fach/Thema, offen/geklärt, von wem (nur Admin sieht Namen) |
| `mitschrift` | Hochgeladene Mitschriften (Einreichungen): Dateiname, Größe, Kurs, Fach/Thema, Notiz, von wem, Status, Rückmeldung der Lehrkraft. Die Dateien selbst liegen im Docker-Volume `mitschriften`. |
| `fach_info`, `stoff_thema` | Im Browser angelegte Fächer und Themen (Baukasten) |
| `stoff_seite`, `stoff_seite_version` | Lernseiten aus Bausteinen (JSON) und ihre früheren Fassungen (die letzten 30) |
| `material` | Material der Lehrkräfte: Dateien, Videos, YouTube/Vimeo-Links, ausgelesener Text für die KI (Dateien unter `uploads/material`) |
| `webbild` | Freie Bilder aus dem Internet (Schalter `freie_bilder`, `lib/freie-bilder.ts`): Lizenz-Schnappschuss zu einem Material (Quelle, Dateiseite, Titel, Urheber, Lizenz, Abrufzeit, Original-Adresse, Fingerabdruck, Suchbegriff, KI-Prüfung, vom Admin gesperrt) |
| `erinnerung_versand` | Welche Erinnerungs-Mail an wen ging (damit keine doppelt kommt), 60 Tage |
| `mail_abmeldung` | Erinnerungen, die jemand unter „Mein Konto“ abbestellt hat |
| `umfrage_antwort`, `umfrage_gezeigt` | Aktives Feedback (`lib/umfragen.ts`): Antworten auf die kurzen Fragen (Stelle, Wert, Chips, freiwilliger Text, Fach, Rolle, Schule; 24 Monate, Text 12) und wann jemand wo zuletzt gefragt/weggeklickt hat (13 Monate). Auswertung unter *Admin → Postfach → Umfragen* |
| `ki_auftrag`, `ki_nutzung` | KI-Seitenbau: Aufträge (30 Tage) und Kosten pro Anfrage (für das Monatsbudget, 13 Monate) |
| `uebungsset`, `uebungs_versuch` | Eigene Übungssets der Schüler:innen (Themen, Übungsarten, Aufgaben als Bausteine) und Ergebnisse im Prüfungsmodus. Nur die Person selbst (Row Level Security). |
| `fehlerheft` | Falsch beantwortete Aufgaben (aus Sets und Lernseiten) mit der eigenen Antwort, zum gezielten Wiederholen; Wiederholungs-Stufe und nächster Termin fürs Fehler-Training (`lib/fehler-training.ts`). Nur die Person selbst. |
| `erklaer_versuch` | „Erklär's mir zurück“ (`lib/erklaer-zurueck.ts`): eigene Erklärung eines Themas, Abdeckung 0–100 und Rückmeldung der KI (sitzt, Lücken, Fehler, Nachfrage; 2. Runde in derselben Zeile). Nur die Person selbst (RLS). Text und Rückmeldung nach 6 Monaten geleert, Abdeckung und Datum bleiben (Verlauf, Wissenslandkarte über `besteAbdeckung`). |
| `lernraum`, `lernraum_mitglied`, `lernraum_antwort`, `lernraum_ergebnis` | „Gemeinsam lernen“ (Schalter `gemeinsam_lernen`, `lib/lernraum.ts`, `lib/lernraum-spiel.ts`, Seite `/r/<code>`): Raum mit Code XXX-XXX (24 h gültig, höchstens 4 Personen), Mitglieder (anklopfen → reinlassen/ablehnen/entfernen, nur Vorname sichtbar), Antworten je Schritt, Ergebnisse von „Kopf an Kopf“ (Start-Niveau, 30 Tage). RLS: Raum und Mitglieder sehen nur Leute im Raum (`prepped_im_raum`), Antworten/Ergebnisse nur die Person selbst. Räume 24 h nach Ablauf gelöscht (`lernraeumeAufraeumen` in `lib/aufraeumen.ts`). |
| `unklar_markierung` | „Unklar?“ markieren (Schalter `unklar_markieren`, `lib/unklar.ts`): welche Bausteine einer Lernseite eine Person als unklar markiert hat – eine Zeile pro Person/Seite/Baustein, kein Text. Nur die Person selbst (RLS); Bearbeiter:innen der Seite sehen im Baukasten nur die Anzahl ohne Namen und setzen sie mit „Erledigt“ zurück (beides mit `alsSystem()` nach der Rechteprüfung). Nach 12 Monaten gelöscht (`lib/aufraeumen.ts`). |
| `thema_voraussetzung` | Wissenslandkarte: welches Thema welches andere vorher braucht (`thema_id`, `braucht_id`, Herkunft „hand“/„ki“, wer, wann) |
| `podcast` | Ein Podcast pro Thema: Skript mit Zeitmarken, MP3 unter `uploads/podcasts`, Status, wer ihn erstellt hat |

---

## Lokal entwickeln

Damit kannst du die Seite auf deinem eigenen Computer ausprobieren und ändern.

**Du brauchst:** [Node.js 22](https://nodejs.org) (oder neuer), [Docker Desktop](https://www.docker.com/products/docker-desktop/) und Git.

1. Projekt holen und Pakete installieren:

   ```bash
   git clone https://github.com/PuffyBooy/Prepped.git
   ```

   ```bash
   cd Prepped && npm install
   ```

2. Datenbank für die Entwicklung starten (läuft in Docker, nur auf deinem Computer):

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

3. Eine Datei `.env.local` im Projektordner anlegen mit diesem Inhalt:

   ```
   DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen
   BETTER_AUTH_SECRET=irgendein-langer-text-nur-fuer-lokal-1234567890
   BETTER_AUTH_URL=http://localhost:3000
   # KI-Key und E-Mail trägst du danach im Admin-Panel ein (Admin → Einstellungen → KI bzw. E-Mail)
   ```

4. Tabellen anlegen und einen Admin erstellen. Die Skripte lesen `.env.local` nicht von selbst,
   deshalb steht `DATABASE_URL` hier direkt vor dem Befehl:

   ```bash
   DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen npm run db:migrate
   ```

   ```bash
   DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen ADMIN_BENUTZERNAME=admin ADMIN_PASSWORT=admin12345 npm run admin:erstellen
   ```

5. Entwicklungs-Server starten:

   ```bash
   npm run dev
   ```

   Dann <http://localhost:3000> öffnen. Änderungen am Code sind sofort sichtbar.

**Nützliche Befehle:**

| Befehl | Was er macht |
|---|---|
| `npm run typecheck` | TypeScript auf Fehler prüfen |
| `npm run lint` | Code-Stil prüfen |
| `npm run build` | Produktions-Build testen |
| `npm run db:generate` | Nach einer Änderung in `lib/db/schema.ts`: neue Migration erzeugen (dann committen) |

### Browser-Tests

Unter `tests/e2e/` liegen rund 120 Browser-Tests (Playwright, `pNN.js`), dazu drei Test-Server, die statt der echten Dienste
antworten: `mock.js` (KI), `eleven.js` (ElevenLabs) und `smtp.js` (Mail). Es geht nichts an echte Dienste und
es braucht keine Schlüssel.

**Auf GitHub** laufen sie bei jedem Pull Request und jedem Push auf `main`, `sacre-coeur` und `test` von selbst
(*Actions → Tests*), zusammen mit Typprüfung und Lint. Schlägt etwas fehl, hängen die Logs als *test-logs-teil-N* am Lauf.

So wählt die CI aus (`tests/e2e/auswahl.mjs`, die Begründung steht in der Zusammenfassung des Laufs unter *Auswahl*):

- **Push und „Run workflow“:** immer alle Tests.
- **Pull Request:** nur die betroffenen Tests. Nur Doku und Dateien, die die App nicht benutzt (`*.md`, `docs/`, `demo/`,
  Server-Skripte …) → gar keine Browser-Tests. Ein geänderter Test `tests/e2e/pNN.js` → dieser Test. Geänderter Code →
  über die Imports bis zu den Seiten unter `app/` und deren Adressen (z. B. `/admin/kurse`) → alle Tests, die diese
  Adresse aufrufen.
- **Sicherheitsnetz – dann laufen alle:** Pakete, Migrationen, Next-/TS-Einstellungen, `proxy.ts`, `instrumentation`,
  Test-Server und Grunddaten, `inhalte/`, `public/`, alles, was das Root-Layout `app/layout.tsx` (auch über Umwege)
  importiert, die Startseite, Dateien, die über 40 % der Tests treffen würden, und Code, der keiner Seite zuzuordnen ist.
- **Alle erzwingen:** Label `alle-tests` an den Pull Request hängen (startet einen neuen Lauf).
- Die Tests laufen in bis zu **4 Teilen** nebeneinander (*Browser-Tests (Teil 1/4)* …), jeder mit eigener Datenbank.
  Verteilt wird nach Laufzeit (`tests/e2e/dauer.json`, Sekunden pro Test; ein neuer Test zählt mit 30 s – nach ein
  paar Läufen dort eintragen). Zusammengefasst berichtet der Job **Tests fertig**: grün, wenn alles grün ist oder keine
  Browser-Tests nötig waren. Diesen Namen verlangt der Branch-Schutz.
- `p114` prüft das Layout wichtiger Seiten in mehreren Breiten (kein waagrechtes Scrollen, nichts ragt heraus, keine
  überlappenden Klick-Ziele) und vergleicht einige Seiten mit Referenzbildern in `tests/e2e/bilder/p114/`.
- Jeder Teil fängt mit frischen Grunddaten an. Ein Test darf sich also **nicht auf Daten aus einem früheren Test**
  verlassen – nur auf die Grunddaten in `tests/e2e/basis/`.

Ausprobieren, was die Auswahl für einen Zweig wählen würde:

```bash
node tests/e2e/auswahl.mjs --basis origin/main --kopf HEAD
```

**Lokal** (braucht PostgreSQL, `ffmpeg`, Ghostscript und Playwright mit Chromium):

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
TEST_DATABASE_URL=postgres://sl:sl@localhost:5432/sl_test tests/e2e/lauf.sh --frisch
```

- `--frisch` setzt die Testdatenbank und den Ordner `uploads/` auf die Grunddaten zurück (`tests/e2e/basis/`).
  **Löscht dabei alles darin** – nur mit einer eigenen Testdatenbank verwenden, nie mit echten Daten.
- Einzelne Tests: Nummern anhängen, z. B. `tests/e2e/lauf.sh --ohne-build 11 50`.
- Nur ein Teil wie in der CI: `--teil K/N`, z. B. `tests/e2e/lauf.sh --frisch --teil 2/4` (Teil 2 von 4 aller Tests)
  oder mit Nummern `tests/e2e/lauf.sh --teil 1/2 11 17 50`.
- Brauchen neue Tests andere Grunddaten: Testdatenbank anpassen, dann `tests/e2e/basis-sichern.sh` (schreibt
  `tests/e2e/basis/daten.sql` und die zugehörigen Dateien).
- Die Geheimnisse in den Grunddaten sind Testwerte, verschlüsselt mit dem Test-Schlüssel aus `lauf.sh`.

---

## Klick-Demo auf GitHub Pages

Zusätzlich zur echten Seite gibt es eine **Klick-Demo**: einen Nachbau zum Anschauen und
Ausprobieren, der ohne Server auf GitHub Pages läuft.

- Gleicher Look (dieselbe `app/globals.css`), gleiche Seiten: Login, Registrieren, Fächer,
  Themen mit Übungen, Tutor-Chat, Konto, Admin-Bereich mit Statistik.
- **Alles nur zum Schein:** Login mit beliebigem Namen (mit `admin` sieht man den Admin-Bereich),
  Klassen-Code `demo`, alle Daten liegen nur im eigenen Browser. Der Tutor antwortet mit
  **festen Beispieltexten, nicht mit echter KI** (ein API-Key darf nie auf eine öffentliche Seite).
- **Die Demo ist öffentlich.** Deshalb sind dort standardmäßig **keine echten Themen** drin, nur
  das erfundene Beispiel `demo/inhalte/mathe/prozentrechnung/`. Ein echtes Thema kommt nur
  in die Demo, wenn in seiner `thema.json` `"demo": true` steht.
- Sie wird bei jedem Push auf `main` automatisch neu gebaut (`.github/workflows/demo.yml`).
  Adresse danach: **<https://puffybooy.github.io/Prepped/>** (seit der Umbenennung des Repositorys; vorher `…/SacreLernen/`)

### Einmalig einrichten

1. **Pull Request zusammenführen** (die Demo wird nur von `main` veröffentlicht).
2. GitHub → *Settings* → *General* → **Default branch** auf `main` stellen.
   (GitHub Pages veröffentlicht standardmäßig nur vom Standard-Branch.)
3. GitHub → *Settings* → *Pages* → *Build and deployment* → **Source: GitHub Actions**.
   - Bei einem **privaten** Repository geht das nur mit einem bezahlten Konto (GitHub Pro).
     Ohne das zeigt GitHub hier einen Hinweis zum Upgrade. Die Alternative wäre, das Repository
     öffentlich zu machen.
   - Auch mit GitHub Pro ist die Pages-Seite für alle im Internet sichtbar.
4. GitHub → *Actions* → **Demo-Seite** → *Run workflow* (oder einfach den nächsten Push abwarten).

### Lokal anschauen

```bash
node scripts/demo-bauen.mjs
```

```bash
cd demo-dist && python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen.

### Wichtig beim Weiterbauen

Die Demo ist ein **eigener Nachbau** (`demo/demo.js`). Wenn sich an der echten Seite etwas
Sichtbares ändert (neue Seite, neuer Knopf), wird die Demo nicht automatisch mitgeändert.
Am einfachsten sagst du Claude dann: „Zieh die Änderung auch in die Demo nach.“

---

## Warum es so gebaut ist

- **Next.js (TypeScript):** Seiten und Server-Routen in einem Projekt. Alles, was geheim
  bleiben muss (API-Key, Datenbank), läuft nur auf dem Server.
- **PostgreSQL + Drizzle ORM:** eine eigene, normale Datenbank. Drizzle beschreibt die Tabellen
  in TypeScript (`lib/db/schema.ts`), und die Migrationen in `drizzle/` sind lesbares SQL.
- **Better Auth (Login):** eine etablierte, gepflegte Bibliothek statt selbst geschriebenem Login.
  Passwörter werden mit **argon2id** gehasht. Sessions liegen in der Datenbank, der Browser
  bekommt nur ein `httpOnly`-`Secure`-Cookie, an das JavaScript nicht herankommt. Plugins (`lib/auth.ts`): Code per
  Mail (`emailOTP`), Passkeys (`@better-auth/passkey`), Zwei-Faktor (`twoFactor`), Benutzername und Admin.
- **Login-Limit doppelt:** pro IP-Adresse (großzügig, weil im Schul-WLAN alle dieselbe IP haben)
  und pro Benutzername (nach 5 falschen Passwörtern 15 Minuten Pause).
- **Login mit Benutzername oder E-Mail:** Hauptweg ist ein 6-stelliger Code per Mail, daneben Passwort und Passkey
  (`app/login/LoginFormular.tsx`). Jeder Account hat eine E-Mail-Adresse, über die Bestätigung, „Passwort vergessen?“
  und Erinnerungen laufen.
- **Baukasten mit Puck und Tiptap:** Der Seiten-Editor (`app/baukasten/`) baut auf Puck (`@puckeditor/core`) auf,
  Textfelder darin auf Tiptap (`components/baukasten/TextEditor.tsx`); gespeichert wird weiter Markdown.
- **Fehler-Sammler mit dem Sentry-SDK** (`@sentry/nextjs`, nur mit DSN): Details in
  [betrieb.md](betrieb.md#fehler-sammler-sentry-oder-glitchtip).
- **Bereich-Seiten im iframe:** Jede Seite bringt eigene Styles und Skripte mit. Im iframe
  können die die restliche Seite nicht stören, und die Seite funktioniert genau wie als einzelne
  Datei. Die HTML-Dateien werden nur an eingeloggte Nutzer ausgeliefert
  (`app/api/inhalt/…`).
- **KI-Tutor über eine Server-Route:** Der Browser spricht nur mit `/api/tutor`. Erst der Server
  fragt Anthropic, der API-Key kommt also nie in den Browser. Der Text aller Bereiche des Themas
  wird automatisch aus den HTML-Dateien ausgelesen und mitgeschickt, so kennt der Tutor überall
  den ganzen Stoff. Mit „Prompt-Caching“ wird das bei Anthropic zwischengespeichert, das spart Kosten.
- **KI günstiger** (Admin → KI):
  - *Zwischenspeicher (Prompt-Caching)* nur dort, wo derselbe Anfang wirklich mehrmals kommt – das Merken selbst kostet
    extra (1,25× für 5 Minuten, 2× für eine Stunde), ein Treffer nur 2,5–10 % (Opus/Sonnet 5.5: 5 %):
    Tutor (Anweisung + Lernstoff), „Gleich dazu“ beim Seitenbau (das Material eine Stunde, Lernkarten und Übungen lesen es
    billig; die Liste der anderen Seiten und der Auftrag stehen dahinter), Übungssets (Lernstoff 5 Minuten – eine Klasse übt
    vor der Prüfung dasselbe Thema; das persönliche Fehlerheft steht dahinter). Kurze Anweisungen (Bewerten, Korrigieren)
    liegen unter der Mindestlänge von 512 Tokens und werden nicht markiert.
  - *Stapel (Batch-Schnittstelle)* für Arbeit, die nicht eilt: Mitschriften abschreiben kostet die Hälfte, dauert dafür
    meist Minuten (garantiert 24 Stunden). Der Job wartet ohne Fehlversuch (`SpaeterNachsehen` in `lib/jobs.ts`,
    `lib/ki-stapel.ts`); klappt der Stapel nicht, wird direkt gefragt. Schalter „Nicht eilige Arbeit zum halben Preis“.
    PDF-Aufbereitung bleibt direkt, weil Lehrkräfte darauf warten.
  - *Prüflauf*: feste, kleine Probe-Aufträge an Tutor- und Seitenbau-Modell (`lib/ki-pruefung.ts`) – nach einem
    Modellwechsel sieht man sofort, ob die Antworten noch passen. Ergebnis mit Dauer und Kosten.
  - Kosten (`kostenMikro` in `lib/ki-bau.ts`) rechnen Zwischenspeicher je Modell und den Stapel-Rabatt mit.
- **Suche nach Bedeutung** (Admin → KI, standardmäßig aus; `lib/bedeutung.ts`): Die Suche (`/suche`, „Passt vom Sinn her“)
  und der allgemeine Tutor finden Lernstoff auch nach dem Sinn („Warum sehen Kinder ihren Eltern ähnlich?“ → Genetik).
  - Ein kleines mehrsprachiges Modell (`Xenova/multilingual-e5-small`, ca. 130 MB, `@huggingface/transformers`) rechnet am
    eigenen Server zu jedem Abschnitt (~700 Zeichen) einen Vektor (384 Zahlen, Tabelle `einbettung`). Es geht kein Text an
    einen fremden Dienst; nur das Modell wird beim ersten Einschalten einmal von huggingface.co geladen und in
    `uploads/.modelle` gespeichert (übersteht Updates, ist von Backups ausgenommen).
  - Kein pgvector: für eine Schule (einige tausend Abschnitte) reicht der Vergleich im Speicher (wenige Millisekunden),
    und die Datenbank braucht keine Erweiterung.
  - Bewertet wird, wie weit ein Abschnitt über dem Durchschnitt für die Frage liegt (z-Wert): ab 2,5 beim besten Treffer,
    weitere bis 0,8 darunter. Gezeigt wird nur Stoff, den die Person sehen darf.
  - Der Index wird stündlich nachgeführt (Job „bedeutung“, nur geänderte Abschnitte). Gerechnet wird in einem eigenen
    Prozess (`scripts/bedeutung-rechner.mjs`): Die Webseite bleibt schlank (gemessen ~200 MB), der Rechner braucht beim
    Aufbauen bis ~700 MB (Zweierstapel, Abschnitte höchstens 700 Zeichen, nach 128 Abschnitten frisch gestartet, weil der
    Speicher der Rechenbibliothek sonst zersplittert und bis über 1 GB wächst) und beendet sich nach 10 Minuten ohne Arbeit.
    Empfohlen ab 2 GB Arbeitsspeicher am Server; 660 Abschnitte dauern ~30 Sekunden.
  - Bei `npm ci` keine Grafikkarten-Treiber laden: `npm_config_onnxruntime_node_install_cuda=skip` (Dockerfile und CI setzen das).
- **Seite und Worker getrennt** (`docker-compose.yml`, `lib/job-einstellungen.ts`): Dasselbe Image läuft zweimal.
  - `app` (`PREPPED_ROLLE=web`) zeigt nur die Seite. Hintergrund-Jobs (PDFs aufbereiten, Videos verkleinern, Transkripte,
    KI-Seitenbau, Podcasts) werden dort nur eingereiht; `pg_notify('prepped_jobs')` weckt den Worker sofort.
  - `worker` (`PREPPED_ROLLE=worker`, kein Port, nicht an der Weiche) lauscht darauf (`LISTEN`, zur Sicherheit zusätzlich alle
    15 s), arbeitet die Jobs ab und führt den Zeitplan aus (Mails, Erinnerungen, Aufräumen, Alarme) – der läuft so genau an
    einer Stelle. Alle 30 s schreibt er ein Lebenszeichen; Admin → Hintergrund zeigt es, ist er über 5 Minuten still,
    steht oben im Admin ein Hinweis und es kommt ein Alarm („Worker meldet sich nicht“).
  - Grenzen für einen Server mit 1 CPU: Worker höchstens eine halbe CPU (`WORKER_CPUS`, Standard 0.5) und bei Gedränge ein
    Viertel der Rechenzeit der Seite (`cpu_shares` 256 gegen 1024), je 1,5 GB Arbeitsspeicher (`WORKER_MEM`, `APP_MEM`).
    Kindprozesse (Ghostscript, ffmpeg) laufen zusätzlich mit `nice`. Wie viele Jobs gleichzeitig laufen (Standard 1, höchstens 4)
    und wie lange ein Job dauern darf (20 min, Transkript und Video verkleinern 4 h): Admin → Einstellungen → Hintergrund.
    Nach dem Zeitlimit wird der Job abgebrochen und als Fehler markiert, ohne Wiederholung.
  - Logs des Workers: `docker compose logs --tail 100 worker` (laufend mitlesen: `-f`). Neu starten: `docker compose up -d worker`.
  - `scripts/deploy.sh` erneuert den Worker nach der Seite; ein gerade laufender Job startet danach von vorne.
    Ohne `PREPPED_ROLLE` (lokal, Tests, Testsystem) läuft wie früher alles in einem Prozess.
- **Caddy:** holt automatisch HTTPS-Zertifikate von Let's Encrypt und erneuert sie.
