# Datenschutz und Sicherheit

[← zurück zur README](../README.de.md)

## Überblick

Datenschutzerklärung (`/datenschutz`) und Impressum (`/impressum`) mit Angaben aus
*Admin → Einstellungen → Impressum & Datenschutz* (je nach Betreiber: Privatperson, Verein mit ZVR-Zahl, Unternehmen mit
Firmenbuch/UID, Schule mit Schulkennzahl und Schulerhalter; Blattlinie, Datenschutzbeauftragte:r), Einwilligung vor der
ersten KI-Frage (Übermittlung an Anthropic, USA; neu gefragt nur, wenn sich bei der KI etwas ändert),
„Meine Daten herunterladen“ und „Konto löschen“ unter *Mein Konto*, einstellbare Löschfrist für Chats, Statistik nach
30 Tagen ohne Personenbezug, keine externen Schriften/CDNs, strenge Sicherheits-Header (CSP). Server: `scripts/haerten.sh`
(automatische Sicherheitsupdates, fail2ban), Backups vom Heimserver abholen: `scripts/backup-abholen.sh`.

Wie der Server gehärtet wird (`scripts/haerten.sh`) und wie Backups funktionieren, steht in [betrieb.md](betrieb.md).

Verbindlich ist die Datenschutzerklärung in der App (`/datenschutz`, Code: `app/datenschutz/page.tsx`). Diese Seite
erklärt die Technik dahinter; bei Abweichungen gilt die Datenschutzerklärung.

---

## Im Detail

- **Gespeichert wird** (Tabellen in `lib/db/schema.ts`, vollständig im Export „Meine Daten“, `lib/meine-daten.ts`):
  Benutzername, Name, E-Mail-Adresse, Passwort-Hash, Zeitpunkt der Registrierung und des letzten Logins, Schule und
  Klassen, angemeldete Geräte (Sitzungen mit IP-Adresse und Browser), Passkeys, Zwei-Faktor, Plan und eingelöste Codes,
  bei unter 14 die E-Mail-Adresse der Eltern (kein Geburtsdatum), welche Themen wann geöffnet wurden, wie viele
  Tutor-Fragen pro Tag, Antworten auf die kurzen Fragen. Dazu, was man selbst anlegt: Übungssets und Versuche,
  Fehlerheft, Schreibaufgaben, Vokabel-Stand, Probeschularbeiten, Notenrechner, Challenge-Ergebnisse.
  Darauf weist die Registrierung hin.
- **Tutor-Gespräche** werden gespeichert, damit man sie später nachlesen kann (Konto-Menü →
  „Meine Tutor-Chats“). Sie sind nur für die Person selbst sichtbar, auch im Admin-Bereich
  nicht. Jede und jeder kann sie löschen, nach 6 Monaten ohne neue Nachricht werden sie
  automatisch gelöscht, und mit dem Account sowieso. Fotos gehen nur an Anthropic und werden
  nirgends gespeichert. (Technisch kann jemand mit Zugriff auf die Datenbank sie lesen; das
  ist nur der Server-Betreiber.)
- **Fragen für den Lehrer** und **Mitschriften:** Die Klasse sieht bei Fragen keine Namen, der
  Admin schon. Hochgeladene Mitschriften sieht nur der Admin. Ein gelöschter Account lässt
  seine Fragen und Dateien ohne Namen zurück.
- **Merkzettel und Lernkarten-Fortschritt** liegen nur im Browser (localStorage), nicht am Server. Dazu die Texte aus der **Wunsch-Box**: Der Admin sieht, von
  wem ein Wunsch ist, die anderen nur den Text. Wird ein Account gelöscht, bleibt sein Wunsch ohne
  Namen stehen. Ergebnisse von **Probetests** (Bereich `probetest`) werden im Browser ausgewertet; zum Server kommt
  nur das Ergebnis einer Challenge (`challenge_ergebnis`).
- **Tutor-Fragen** gehen an Anthropic (USA). Im Chat steht deshalb der Hinweis, keine persönlichen
  Daten einzugeben. Laut Anthropic werden API-Daten nicht zum Training verwendet.
- **Andere Dienste** bekommen Daten nur, wenn sie genutzt bzw. eingerichtet sind (Einzelheiten in `/datenschutz`):
  - Anthropic (USA): alles mit KI, erst nach der Einwilligung; auch die Websuche im Tutor läuft über Anthropic.
  - ElevenLabs (USA, optional): Skripte für Podcasts und Hörfassungen, Tonspuren zum Transkribieren.
  - Sentry (nur mit DSN): Fehlerberichte und Leistungsdaten, über den eigenen Tunnel `/api/fehler`, also ohne
    IP-Adresse; Sitzungsaufzeichnung (Replay) nur mit Einwilligung „Statistik“.
  - Google bzw. Apple: nur bei „Mit Google/Apple weiter“, wenn das eingerichtet ist.
- **Geheimnisse** stehen nur in `.env` auf dem Server (Rechte 600), nie im Git.
- **Verschlüsselt bzw. nur als Hash in der Datenbank** (Schlüssel aus `BETTER_AUTH_SECRET`, `lib/geheim.ts`):
  - Passwörter: argon2id-Hash.
  - SMTP-Passwort, KI-Key, Demo-Passwort, Inhalte der Mail-Warteschlange (enthalten Passwort- und Einladungslinks):
    AES-256-GCM.
  - Kalender-Abo- und Einladungslinks: nachgeschlagen über einen SHA-256-Hash, der Link selbst liegt nur verschlüsselt
    (fürs Anzeigen im Konto bzw. „Link kopieren“).
  - Tokens für „Passwort vergessen“ und „Passwort festlegen“: nur als SHA-256-Hash (Better Auth `storeIdentifier: "hashed"`).
  - Ältere Klartext-Zeilen stellt der stündliche Aufräum-Job um (`altlastenVerschluesseln` in `lib/aufraeumen.ts`).
  - **Neuer Schlüssel per Knopf** (Admin → Einstellungen → Sicherheit → „Neuer Hauptschlüssel“, oder am Server
    `bash scripts/schluessel-wechseln.sh`): sichert die Datenbank, hält die App kurz an (~10 Sekunden), schlüsselt
    in einer Transaktion alles um (alle Textspalten mit `v1:…`, dazu Zwei-Faktor-Schlüssel und Ersatzcodes), schreibt
    den neuen Schlüssel in die `.env` und startet die App. Alle sind danach abgemeldet. Klappt etwas nicht, bleibt alles
    beim Alten. Der alte Schlüssel liegt in `backups/.schluessel-alt-<Zeit>` (Rechte 600) – nur nötig, wenn man ein
    Backup von vor dem Wechsel einspielt (dann diesen Schlüssel in die `.env`, Backup einspielen, danach wieder wechseln).
  - Wird `BETTER_AUTH_SECRET` von Hand geändert, sind diese Werte nicht mehr lesbar: SMTP-Passwort und KI-Key neu
    eintragen, Kalender-Links und offene Einladungen neu erstellen.
- **Zwei-Faktor-Anmeldung (freiwillig):** Jede und jeder kann sie im Konto einschalten („Zwei-Faktor-Anmeldung“): QR-Code
  mit einer Authenticator-App scannen (Google/Microsoft Authenticator, Aegis …), mit dem ersten Code bestätigen, dazu
  10 Ersatzcodes für den Notfall (jeder geht einmal). Danach fragt der Login nach dem Passwort zusätzlich nach dem Code;
  „Diesem Gerät 30 Tage vertrauen“ ist möglich. Nach 5 falschen Codes 15 Minuten Pause. Schlüssel und Ersatzcodes liegen
  verschlüsselt in der Datenbank (Better Auth, Plugin `twoFactor`). Handy weg und keine Ersatzcodes? Admin → Personen →
  „🔐 Zwei-Faktor zurücksetzen“ (steht als Warnung im Protokoll). Niemand wird gezwungen; die Sicherheits-Ampel empfiehlt
  es für Admins. Bewusst keine Pflicht für Admins (Audit SEC-07): Eine Sperre des Admin-Bereichs ohne Zwei-Faktor könnte
  den einzigen Admin aussperren (Konto nur mit Google/Apple/Passkey ohne Passwort, Handy weg ohne Ersatzcodes, und das
  Zurücksetzen liegt selbst im Admin-Bereich). Empfehlung im Betrieb: gleich nach dem Anlegen des Admin-Accounts unter
  Mein Konto → Sicherheit einschalten und die Ersatzcodes außerhalb des Servers aufheben.
- **Sicherheits-Ampel** (Admin → Einstellungen → Sicherheit, `lib/sicherheit.ts`): Zwei-Faktor der Admins und Lehrkräfte,
  HTTPS, Updates der App, fail2ban, SSH nur mit Schlüssel, automatische Updates des Servers, Firewall, Backup außer Haus
  (verschlüsselt?), Alter des Hauptschlüssels, falsche Anmeldungen der letzten 24 Stunden – jeweils mit dem Weg zur Lösung.
  Den Zustand des Servers meldet `scripts/server-pflege.sh` (nur, was ohne Passwort lesbar ist).
- **fail2ban** (`sudo bash scripts/haerten.sh`): sperrt Adressen an der Firewall nach 5 falschen SSH-Logins, nach 20
  falschen Anmeldungen bzw. Zwei-Faktor-Codes auf der Lernseite in 10 Minuten (1 Stunde, Wiederholungstäter länger) und
  nach 3 Zugriffen auf typische Lücken-Adressen wie `/wp-login.php` oder `/.env` (1 Tag). Die Lernseiten-Sperren lesen
  das nginx-Log – also `haerten.sh` nach `nginx-einrichten.sh` (nochmal) laufen lassen.
- **Pakete aktuell halten:** Dependabot (`.github/dependabot.yml`) öffnet jeden Montag Pull Requests für neue Versionen
  (npm, Docker-Images, GitHub Actions), Sicherheits-Updates sofort. Die Tests laufen darauf automatisch; die CI prüft
  zusätzlich mit `npm audit`, ob Pakete der App bekannte Lücken ab „hoch“ haben.
- **Bot-Schutz** für alle öffentlichen Formulare (Login, Registrieren, Passwort vergessen, Schul-Anfrage, Demo starten),
  ohne fremde Dienste und ohne Cookie (`lib/botschutz.ts`, im Browser `lib/browser/botschutz.ts`): Der Server stellt
  eine signierte Rechenaufgabe (Proof-of-Work, Prinzip wie ALTCHA), der Browser löst sie beim Ausfüllen (~0,1–1 s).
  Der Server prüft vor der Verarbeitung Signatur, Ablauf (20 Min.), Lösung und dass jede Aufgabe nur einmal gilt –
  beim Login schon bevor das Passwort geprüft wird. Dazu ein unsichtbares Feld („Honigtopf“). Schwierigkeit:
  `SCHWIERIGKEIT` in `lib/botschutz.ts`.
- **Eingaben werden am Server geprüft**, auch wenn das Formular im Browser schon prüft (`lib/eingaben.ts`):
  - Jede Server-Funktion („use server“) prüft am Anfang Typ und Länge jedes Arguments (`pruefeZahl`, `pruefeText`,
    `pruefeWahr`, `pruefeAuswahl`, `pruefeFormular` …). Passt etwas nicht – Text statt Zahl, Kommazahl, Objekt, zu lang,
    Wert nicht in der erlaubten Liste –, wird die Anfrage abgelehnt, bevor irgendetwas passiert.
  - Das genaue Format (E-Mail, Benutzername, Fach, Datum, Klasse 1–8 …) prüfen danach die zod-Schemas der Funktionen.
  - Bereinigt werden nur Steuerzeichen (z. B. das Null-Byte). HTML wird nicht entfernt, weil React jede Ausgabe maskiert.
  - API-Routen: IDs in der Adresse nur aus Ziffern (`idAusText`), Datei-Uploads mit Größe, Dateiart, Dateiname und Titel.
  - Neue Server-Funktion? Am Anfang die passenden `pruefe…`-Aufrufe einbauen.
- **Nur nötige Daten an den Browser:**
  - Seiten geben Client-Komponenten nur ausgewählte Felder (z. B. Lehrkräfte als `{id, name}`), nie ganze
    Datenbankzeilen; Passwort-Hashes, Tokens, verschlüsselte Werte und Sitzungsdaten kommen in keiner Seite vor.
    E-Mail-Adressen anderer Personen sieht nur der Admin.
  - `/api/auth/*` (`app/api/auth/[...all]/route.ts`): Nur die Pfade, die der Browser braucht (Anmelden mit
    E-Mail/Benutzername, Abmelden, Passwort ändern, Zwei-Faktor ein/aus, Code prüfen, neue Ersatzcodes); alle übrigen
    Better-Auth-Endpunkte (u. a. `get-session`, `list-sessions`, `admin/*`, `two-factor/get-totp-uri`,
    `two-factor/view-backup-codes`) antworten mit 404. Aus den Antworten werden `token`, `session` und `user` entfernt –
    die Sitzung gibt es nur als httpOnly-Cookie.
  - Nutzersuche für Lehrkräfte (`lib/nutzer-suche.ts`): Name, Benutzername, Nummer und Klassen, keine E-Mail-Adresse;
    nach einer Adresse lässt sich nur als Ganzes suchen.
  - „Meine Daten herunterladen“ enthält nur eigene Daten, ohne Passwort-Hash und ohne Sitzungs-Tokens.
- **Datei-Uploads** (Material, Abgaben, Mitschriften, Schularbeitsplan, Tutor-Foto), alles am Server:
  - Nur Endungen aus einer festen Liste je Upload (`MATERIAL_TYPEN` in `lib/material.ts`, `DATEI_TYPEN` in
    `lib/abgaben.ts`, `ERLAUBT` in `lib/mitschriften.ts`). Kein HTML, SVG, JavaScript oder Programm.
  - Zusätzlich wird der **Inhalt** geprüft (`lib/dateipruefung.ts`): Die ersten Bytes müssen zur Endung passen
    („Magic Bytes“). Eine umbenannte HTML-Seite oder `.exe` wird mit 415 abgelehnt und sofort gelöscht.
  - Größe: Content-Length vorab und die tatsächlich empfangenen Bytes (Grenze pro Rolle, `maxDateiMb(rolle)` in
    `lib/material-einstellungen.ts`, für Material, Mitschriften und Abgaben; Videos eigene Grenze), dazu Tageslimits.
    Alle Uploads kommen als roher Inhalt und werden gestreamt (`lib/hochladen.ts`), ab 16 MB in Teilen mit Fortsetzen
    (`lib/teil-upload.ts`) – keine Datei liegt je ganz im Arbeitsspeicher.
  - Speicherort: `uploads/` (Docker-Volume `/app/uploads`), außerhalb von `public/` und nie direkt von Caddy
    ausgeliefert. Dateiname ist eine zufällige UUID plus geprüfte Endung, Rechte 600; der Original-Name steht nur
    in der Datenbank. Kein Teil der App führt diese Dateien aus.
  - Ausgeliefert nur über Routen mit Login- und Rechteprüfung, mit festem Content-Type aus der Liste (nie dem vom
    Browser gemeldeten), `X-Content-Type-Options: nosniff`; Material mit `Content-Security-Policy: sandbox`; was der
    Browser nicht anzeigen soll, kommt als Download.
- **Schutz vor Cross-Site-Scripting (XSS):**
  - Nutzertexte (Wünsche, Fragen, Kommentare, Namen, Chats …) zeigt React immer als Text an, nie als HTML.
    `dangerouslySetInnerHTML` gibt es nur für den QR-Code (SVG aus der Bibliothek `qrcode`, ohne Nutzertext).
  - Markdown (Lernseiten, Tutor) über `components/bloecke/Md.tsx`: rohes HTML wird nicht ausgeführt, Bilder sind aus,
    Links nur mit sicheren Protokollen (kein `javascript:`/`data:`). KaTeX läuft ohne `trust`.
  - Links aus der Datenbank (Link-Bausteine, Link-Material) werden beim Speichern UND beim Anzeigen geprüft: nur http(s).
    Der Merkzettel aus dem Browser-Speicher zeigt nur Adressen auf dieser Seite.
  - E-Mails: jeder Wert wird mit `h()` in `lib/mail-vorlagen.ts` maskiert.
  - Hochgeladene Dateien: nur Dateiarten aus einer festen Liste (kein HTML, kein SVG), `nosniff`; Material zusätzlich
    mit eigener CSP (`sandbox`).
  - **Content-Security-Policy mit Nonce** (`lib/csp.ts`, gesetzt in `proxy.ts`): Skripte nur vom eigenen Server oder mit
    dem Nonce der Anfrage – ein eingeschleustes `<script>` oder `onerror=` liefe also selbst dann nicht, wenn HTML
    durchrutscht. Ausnahme: die Lernseiten aus dem Ordner `inhalte/` (vom Betreiber, nicht von Nutzern) dürfen
    eingebettete Skripte für ihre Übungen verwenden.
- **Rate-Limits** (am Server, `lib/versuchsbremse.ts` → `GRENZEN`; Antwort 429 mit `Retry-After` bzw. ein Hinweis):
  - Login: Better Auth 30 pro 5 Minuten und IP (in der Datenbank), dazu nach 5 Fehlversuchen 15 Minuten Pause pro
    Benutzername. Registrieren 10 pro 15 Minuten und IP. Passwort vergessen 5 pro 15 Minuten und IP und höchstens
    3 Mails pro Stunde an dieselbe Person. Neues Passwort setzen 10 pro 15 Minuten und IP.
  - Gemeinsamer Login mit Sacré Coeur (Etappe 0c, `lib/sacre-coeur-abfrage.ts`): Frage „gibt es den Namen dort?“
    höchstens 10 pro 15 Minuten und IP, 200 gesamt; danach einfach „stimmt nicht“. Nie mit Passwort; der Schritt dauert
    mit und ohne Frage gleich lang. Hintergrund und Abwägung: [server-zwei-installationen.md](server-zwei-installationen.md).
  - KI: Tutor 10 Fragen pro Minute und Person (dazu das Tageslimit), KI-Seitenbau 20, Schularbeitsplan auslesen 10,
    Stoff hochladen (Admin) 20, „KI testen“ 10 pro Stunde – dazu die Monatsbudgets.
  - E-Mails: Anfrageformular 3 pro Stunde und IP, Mitteilung per Mail 10, Schüler anlegen 10 Mal, Einladungen per
    Mail 30, Passwort-Links 20 pro Stunde und Person.
  - Ohne Login: Kalender-Abo 60, Besuchsstatistik 120 pro Minute und IP. Alle API-Routen zusammen 300 pro Minute
    und IP (`proxy.ts`).
  - Die IP (`lib/versuchsbremse.ts` `ipAusHeadern`, Audit K4/SEC-03): Der Erst-Hop setzt X-Real-IP und
    X-Forwarded-For auf die Adresse des Besuchers und überschreibt dabei, was der Browser mitschickt (`Caddyfile`,
    `eingang/Caddyfile`, Testsystem: `header_up … {remote_host}`; nginx: `$remote_addr`). Die Weiche setzt beide
    Header danach noch einmal neu aus `{client_ip}` (`weiche/ziel-vorlage`, `trusted_proxies` private Netze, von rechts
    gelesen). Die App nimmt X-Real-IP, sonst nur den letzten Eintrag von X-Forwarded-For. Die App ist nur über
    127.0.0.1 bzw. die Weiche erreichbar. Die Zähler liegen im Speicher und beginnen nach einem Neustart neu
    (ein App-Container).
- **Row-Level-Security** (zweite Sicherung hinter den Prüfungen im Code) auf 18 persönlichen Tabellen
  (Tutor-Chats, Abgaben, Mitschriften, KI-Verbrauch, Kalender-Token …), Regeln in `drizzle/0023_rls_persoenlich.sql`:
  - Abfragen auf diese Tabellen laufen als Rolle `prepped_nutzer` mit der angemeldeten Person (`lib/db/index.ts`,
    `lib/db/rls.ts`). Dann gilt: eigene Zeilen; bei Abgaben und Mitschriften auch die Lehrkraft des Kurses; bei
    Statistik-Tabellen der Admin. Tutor-Chats sieht auch der Admin nicht.
  - Ohne Anmeldung sieht eine Abfrage dort nichts. Zeitplan, Aufräumen, Erinnerungen, Demo und das Nachschlagen
    des Kalender-Tokens laufen ausdrücklich als System (`alsSystem()`).
  - Neue persönliche Tabelle? In `RLS_TABELLEN` (lib/db/rls.ts) eintragen und in einer Migration Regeln anlegen.
- **KI und Prompt-Injection** (`lib/ki-sicher.ts`; Tutor, KI-Seitenbau, Stoff hochladen, Schularbeitsplan):
  - Unsere Anweisungen stehen nur im `system`-Feld. Fragen und hochgeladene Dokumente kommen als Nachricht bzw. in
    markierten Blöcken (`<lernmaterial>`, `<material>`, `<plan>` …) und gelten laut Systemprompt als Daten, nicht als
    Anweisungen (`DATEN_REGEL`). Text in diesen Blöcken wird entschärft (`datenText`), damit er den Block nicht mit
    einem eigenen `</lernmaterial>` beenden kann; Titel in Attributen gehen durch `datenAttribut`.
  - Tutor: Vom Browser zählt nur die neue Frage. Der frühere Verlauf kommt aus dem gespeicherten, eigenen Gespräch in
    der Datenbank – erfundene „frühere Antworten“ der KI gehen so nicht an die KI.
  - Die Antwort der KI gilt als nicht vertrauenswürdig: nie ausgeführt, nie als HTML eingefügt. Tutor-Antworten als
    Markdown ohne HTML, Links darin nur als Text mit Ziel-Adresse (nicht klickbar). Seiten, Stoff-Pläne und Termine
    müssen ein festes JSON-Schema (zod) erfüllen; die KI kann keine Links, Videos oder Bilder anlegen. Die Lehrkraft
    bzw. der Admin sieht alles in einer Vorschau, bevor es übernommen wird.
- **Nur HTTPS:**
  - Caddy holt das Zertifikat selbst und leitet http:// auf https:// um. Mit nginx macht das certbot
    (`scripts/nginx-einrichten.sh`, `--redirect`).
  - Zusätzlich die App selbst (`proxy.ts`): Meldet der Proxy `X-Forwarded-Proto: http`, antwortet sie mit 308 auf
    https:// statt die Seite auszuliefern – auch wenn nginx noch kein Zertifikat hat.
  - `Strict-Transport-Security` (1 Jahr) lässt Browser die Seite danach nur noch über HTTPS öffnen; Cookies sind
    `Secure`; die CSP enthält `upgrade-insecure-requests`. Die App selbst ist nur über 127.0.0.1 erreichbar.
  - Die Adresse für Links in E-Mails (Admin → E-Mail) muss mit https:// beginnen.
- **Sicherheits-Header** (`next.config.ts`, CSP in `lib/csp.ts`):
  | Header | Wert | Wozu |
  |---|---|---|
  | Content-Security-Policy | Seiten: nur eigene Dateien, Skripte nur mit Nonce; API: `default-src 'none'` | Eingeschleuste Skripte laufen nicht; nichts von fremden Servern |
  | Strict-Transport-Security | `max-age=31536000; includeSubDomains` | Browser verwendet ein Jahr lang nur HTTPS |
  | X-Frame-Options / `frame-ancestors` | `SAMEORIGIN` / `'self'` | Keine fremde Seite kann Prepped unsichtbar einbetten (Clickjacking) |
  | X-Content-Type-Options | `nosniff` | Browser errät keine Dateitypen – eine „Textdatei“ läuft nie als Skript |
  | Referrer-Policy | `same-origin` | Fremde Seiten erfahren nicht, von welcher Prepped-Seite jemand kommt |
  | Permissions-Policy | Kamera, Standort … aus; Mikrofon nur für die eigene Herkunft (Spracheingabe im Tutor), unter `/api/…` auch aus | Fremde eingebettete Inhalte können nichts davon anfragen. Lernseiten im Rahmen (gleiche Herkunft, ohne sandbox) könnten über `window.parent` die umgebende Seite benutzen – der Browser fragt dann trotzdem um Erlaubnis |
  | Cross-Origin-Opener-Policy | `same-origin` | Fremde Fenster bekommen keinen Zugriff auf dieses Fenster |
  | Cross-Origin-Resource-Policy | `same-origin` | Bilder, PDFs und Material lassen sich nicht auf fremden Seiten einbinden |
  | X-Permitted-Cross-Domain-Policies | `none` | Keine Freigaben für alte Plugins (Flash, PDF-Reader) |
- **Fehler im Betrieb** (`lib/fehler.ts`, `instrumentation.ts`, `app/error.tsx`, `app/global-error.tsx`):
  - Nutzer sehen nur „Das hat nicht geklappt“ mit einer Fehler-Nummer. Der Admin findet die Nummer unter
    *Admin → Protokoll* (Suchfeld) mit der kurzen Meldung und Ursache – ohne Stacktrace und ohne Werte aus SQL-Abfragen.
    Alles Weitere steht im Server-Log (`cd ~/SacreLernen && docker compose logs app | grep -A 30 "<Nummer>"`).
  - Meldungen, die für Nutzer gedacht sind („Dieser Kurs gehört nicht zu dir.“), werden als `NutzerFehler` geworfen –
    nur deren Text geht an den Browser. Neue Fehlermeldung für Nutzer? `throw new NutzerFehler("…")`.
  - Ausnahme mit Absicht: Funktionstest und Mail-Protokoll im Admin-Bereich zeigen technische Details (nur der Admin).
- **Produktion:** `NODE_ENV=production` im Image, keine Source-Maps im Browser (`.next/static` enthält keine `.map`),
  kein `X-Powered-By`. `.git`, `.env`, Quellcode und `uploads/` sind nicht abrufbar: Ausgeliefert wird nur, was
  Next.js aus `public/` und `.next/static` liefert; `.git` und `.env` kommen gar nicht erst ins Image (`.dockerignore`).
- **Firewall:** nur 22 (SSH), 80 und 443 sind offen. Die Datenbank ist von außen nicht erreichbar
  (kein Port in `docker-compose.yml` freigegeben). Achtung: Docker umgeht ufw für Ports, die in
  `docker-compose.yml` unter `ports:` stehen. Gib dort also nie weitere Ports frei.
- **Account löschen:** Admin-Bereich → Nutzer → Löschen. Die Statistik pro Thema bleibt erhalten,
  ist dann aber keinem Namen mehr zugeordnet.
