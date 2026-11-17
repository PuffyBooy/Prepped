# Umbau-Plan (Stand 16.11.2026)

Wünsche des Projektinhabers, in Etappen umgesetzt. Jede Etappe ist ein eigener Pull Request; die Seite läuft dazwischen immer.
Ältere Planung (Datenschutz, Markt, Technik): [plattform-plan.md](plattform-plan.md).

## Grundsätze
- **Alles über das Admin-Panel.** Kein Zugriff auf `.env` oder den Server nötig. Die `.env` enthält nur, was der Server
  zum Starten braucht (Datenbank, Geheimschlüssel, Domain); `install.sh` legt sie automatisch an.
  E-Mail-Zugang, KI-Key und -Modelle, Impressum, Registrierung: alles im Admin. Passwörter/Keys verschlüsselt in der Datenbank.
- **Design bleibt** (Farben, Schriften, Karten wie jetzt). Neu wird nur die Navigation oben: strukturierter, schneller
  zu bedienen; Seiten aufgebaut wie der Bericht „Prepped für Schulen“ (nummerierte Abschnitte, Karten, Checklisten, Tabellen).
- **Jeder Account hat eine E-Mail-Adresse.** Willkommen, E-Mail bestätigen, Passwort vergessen/geändert, Einladungen –
  alles per Mail, aufgebaut wie im Campus-Projekt (Warteschlange mit Wiederholungen, einheitliche Vorlagen, Dunkelmodus).
- **Protokoll** im Admin: Anmeldungen, Einladungen, Rollen, Passwörter, Einstellungen, Mail-Fehler (1 Jahr).

## Etappe 1 – Admin statt .env, E-Mail, Protokoll
- Einstellungen in der Datenbank: E-Mail (SMTP-Server, Port, Verschlüsselung, Benutzer, Passwort, Absender, Antwortadresse),
  Adresse der Seite, KI-Key. `.env` nur noch als Ersatz für Altinstallationen.
- Mail-Warteschlange (bis 5 Versuche, 5/10/20 … Minuten), Vorlagen, Test-Mail, Liste der letzten Mails im Admin.
- Registrieren mit E-Mail (Pflicht), Bestätigungsmail, Willkommensmail; Login mit Benutzername **oder** E-Mail;
  „Passwort vergessen“ mit Link; Mail bei Passwort- und E-Mail-Änderung.
- Bestehende Accounts ohne E-Mail tragen sie beim nächsten Login nach.
- Lehrkräfte legen Schüler mit E-Mail an: die bekommen einen Link zum Passwort-Setzen statt eines Startpassworts.
- Protokoll-Tabelle und Admin-Seite.

## Reihenfolge und Entscheidungen (16.11.2026)
Reihenfolge laut Projektinhaber: **1** Lehrersystem → **2** Upload & Baukasten → **3** WebUntis/Termine/Erinnerungen →
**4** Admin-Kommandozentrale & Leistung → **5** Navigation & Wünsche. Antworten auf die Fragenliste: „Mach weiter“ =
die Vorschläge gelten:
- Klassen legt der Admin an (Lehrkräfte dürfen auch); Lehrkräfte legen darin Kurse an.
- Lehrkräfte dürfen Lehrkräfte einladen; der Admin bekommt eine Mail, alles im Protokoll.
- Ein Kurs kann mehrere Klassen umfassen. Schüler sehen nur den Stoff ihrer Kurse; Lehrkraft kann Stoff „für alle“ freigeben (Admin).
- Abgaben: optional Foto/PDF-Abgabe, keine Noten. Prüfungen legen Lehrkräfte pro Kurs an.
- Bestehenden Stoff ordnet der Admin zu (Admin → Stoff, auch ganze Fächer auf einmal).
- Schuljahreswechsel pro Klasse (umbenennen, alte Blätter archivieren).
- Videos: Upload auf den Server (bis ca. 200 MB) + YouTube/Vimeo-Links (Klick zum Laden); Bunny später.
- KI-Seitenbau mit Monatsbudget pro Lehrkraft; Urheberrechts-Häkchen beim Upload; Schüler-Uploads prüfen Lehrkraft und Admin.
- WebUntis: zuerst Import von Foto/PDF/Excel des Schularbeitsplans; Erinnerungen 14/7 Tage (Lehrkraft/Admin), 7/3/1 Tage (Schüler).
- Admin: „Als Nutzer ansehen“ (nur lesen, protokolliert), Backup-Status.
- Wünsche gehen an die Lehrkraft des Kurses, der Admin sieht alle.

## Block 1 – Lehrersystem ✅ (gebaut)
- Kurse (Fach × Klasse(n) × Lehrkraft(en)), Stoff gehört Lehrkräften und wird Kursen zugewiesen, Sichtbarkeit nach Kursen
  (nicht zugeordneter Stoff bleibt für alle sichtbar), Prüfungen und Aufgabenblätter pro Kurs, Foto-/PDF-Abgabe,
  Einladungen durch Lehrkräfte, Admin → Stoff, Schuljahreswechsel, „Meine Kurse“ für Schüler, Protokoll.

## Block 2 – Upload & Baukasten ✅ (gebaut)
- Themen und Fächer im Browser anlegen; Lernseiten aus Bausteinen (Text mit Formeln, Kästen, Lernkarten, Quiz, Übungen
  mit Lösung, Bild, Video, Datei), Editor mit Vorschau, Unterordner, Reihenfolge, frühere Fassungen.
- Material-Bibliothek: PDF, Fotos, Word, PowerPoint, GoodNotes, Text (30 MB), Videos (200 MB, mit Spulen), YouTube/Vimeo
  (erst nach Klick geladen); Urheberrechts-Häkchen; Freigabe an Schüler nur über sichtbare Seiten.
- KI-Seitenbau aus Material (Stoff, Lernkarten, Übungen, Probetest, eigener Auftrag) und „Mit KI ändern“ mit Vorschau;
  läuft im Hintergrund; eigenes Modell (Standard Opus 5.5) und Monatsbudget pro Lehrkraft im Admin; Kosten pro Anfrage.
- Einreichungen: Schüler-Uploads gehen an die Lehrkraft des Kurses, annehmen (→ Material) oder ablehnen, Mails an beide.
- Offen für später: GoodNotes-Dateien direkt lesen (jetzt: als PDF exportieren), Bunny Stream für Videos, Seiten-Vorlagen.

## Block 3 – Termine & Erinnerungen ✅ (gebaut)
- Schularbeitsplan einlesen (Foto, PDF/WebUntis-Export, Excel, Text) → KI → Vorschau mit Kurs-Vorschlag → Prüfungen.
- Termine-Seite für Lehrkräfte mit Stand des Stoffs pro Prüfung.
- Erinnerungen: Schüler 7/3/1 Tage vor Prüfungen und 1 Tag vor Abgabefristen, Lehrkräfte 14/7 Tage (mit Stoff-Stand),
  Admin bei fehlendem Stoff; Schalter im Admin, Abbestellen im Konto; Takt im Server alle 5 Minuten.
- Offen für später: direkte WebUntis-Anbindung (braucht Zugang der Schule), Kalender-Abo (iCal) für Handys.

## Block 4 – Admin-Kommandozentrale ✅ (gebaut)
- Admin → System: Zustand (Ampeln), Funktionstest, Backups (automatisch nachts über das Auto-Update, „Backup jetzt“),
  KI-Kosten pro Monat und Person, Leistung, Hinweis-Banner.
- „Als Nutzer ansehen“: nur lesen (Proxy + Server-Funktionen gesperrt), 30 Minuten, protokolliert.
- Leistung: Lerninhalte aus inhalte/ im Betrieb im Speicher.

## Block 5 – Navigation, Wünsche, Tutor, KI-Einstellungen ✅ (gebaut)
- Leiste: Heute · Kurse · Abgaben · Prüfungen · Fächer · Unterricht · Admin · Mehr; am Handy unten; Strg+K-Schnellsuche.
- Wünsche und Fragen pro Kurs an die Lehrkraft (Seite „Wünsche & Fragen“, Mail bei Wünschen), Admin sieht alle.
- Tutor breit/Vollbild, Antworten mit Markdown und Formeln.
- KI im Admin: Modelle und Aufwand pro Zweck, Kontext (Stoffmenge), Verlauf, Budget.

## Block 6 – Neue Ideen, Teil 1 ✅ (gebaut)
- Lernplan bis zur Prüfung, Mitteilungen pro Kurs (auch per Mail), Kalender-Abo (iCal), Vorlesen, mündlich üben mit dem
  Tutor, als App installierbar.
- Offen (braucht Entscheidungen): Elternzugang, Push-Benachrichtigungen, Stoff-Bibliothek zwischen Lehrkräften,
  anonyme Auswertung „was die Klasse falsch hat“, Streaks/Prozent, WebUntis direkt, GoodNotes direkt, Video-Dienst,
  Seiten-Vorlagen.

## Block 7 – Notizen ✅ (gebaut)
- Bestehende Accounts in weitere Klassen aufnehmen (per E-Mail oder Benutzername, mit Mail an die Person).
- Admin: Bestätigungs-Mail erneut schicken oder E-Mail als bestätigt markieren.
- Datenschutz: alle Cookies erklärt (nur technisch nötige → kein Cookie-Banner nötig), Links zu anderen Seiten.
- Backup: Datenbank-Sicherung im Admin herunterladen; Backup per SSH auf einen zweiten Server (alles im Admin
  eingestellt, Schlüssel erzeugt der Server selbst, `scripts/backup-ziel.sh`).
- Lehrkräfte mit mehreren Fächern und Klassen sichtbar (Unterricht-Kopf, Admin → Nutzer).
- Beliebige Links als Material und Baustein „Link“ (GoodNotes-Freigaben, GeoGebra, Cloud …); die KI liest PDFs und
  Bilder, die in .goodnotes-Dateien eingebettet sind.
- Auf Eis: mehrere Schulen (Idee 15) – Bauplan steht, wird später umgesetzt.

## Block 8 – Startseite, Demo, Navigation, Cookies ✅ (gebaut)
- Navigation: nur das Wichtigste oben. Schüler: Heute · Kurse · Abgaben · Prüfungen; Lehrkräfte: Heute · Unterricht ·
  Prüfungen (· Admin). Der Rest im kleinen Menü „Mehr“. Das Fächer-Menü ist weg (Fächer stecken in Kurse/Unterricht).
- Startseite neu („Prepped. Be prepared.“) mit Animationen, Anfrage mit Eingangsbestätigung per Mail.
- Demo-Seite `/demo`: Lade-Intro und eine Scroll-Geschichte in acht Schritten (ohne Login).
- Cookie-Banner mit Einwilligung: Statistik (eigene Besucherzählung, ohne IP, Admin → Übersicht) und „Schneller laden“
  (Service Worker `public/sw.js`). „Nur nötige“ gleich groß wie „Alle erlauben“, jederzeit änderbar (Fußzeile „Cookies“).
- Leichte Animationen überall (aus bei „weniger Bewegung“), kürzere Texte.

## Etappe 2 – Navigation neu (älterer Plan, jetzt Block 5)
- Obere Leiste: Heute · Meine Fächer (Kurse) · Abgaben · Prüfungen · Tutor; für Lehrkräfte „Unterricht“, für den Admin „Admin“.
- Kurs-Seiten mit Unterleiste (Stoff · Abgaben · Prüfungen · Fragen), am Handy Leiste unten.

## Etappe 3 – Kurse: Fach × Klasse × Lehrkraft
- Ein **Kurs** ist z. B. „Mathematik 8a“ bei Lehrkraft A; „Mathematik 8c“ kann Lehrkraft B haben.
- Stoff (Themen) gehört einer Lehrkraft und wird einem oder mehreren ihrer Kurse zugewiesen (z. B. 8a und 8b).
- Schüler sehen nur Kurse ihrer Klassen und deren Stoff. Aufgabenblätter (Abgaben, z. B. Mathe-Hausübungen) und
  Prüfungen gehören zu einem Kurs.
- Lehrkräfte laden Schüler (Link/Mail) und andere Lehrkräfte ein; alles im Protokoll.
- Bestehender Stoff wird einmal im Admin Lehrkräften und Kursen zugeordnet.

## Etappe 4 – KI komplett im Admin, größerer Tutor
- API-Key, Modell für Tutor und für Seitenerstellung (stärker), Kontextgröße, Antwortlänge, Denk-Aufwand, Limits.
- Tutor-Fenster breit/Vollbild/verschiebbar, Antworten formatiert (Markdown, Formeln).

## Etappe 5 – Lehrkräfte laden Stoff hoch, KI baut Lernseiten
- Upload (PDF, Fotos, Word, Mitschriften) → KI schlägt Stoff, Lernkarten, Übungen, Probetest vor → Vorschau,
  bearbeiten, für Kurse veröffentlichen. Upload-Regeln Urheberrecht (§ 42g UrhG).

## Etappe 6 – Videos und mehr (aus plattform-plan.md)
- Videos (z. B. Bunny Stream, EU) in Kursen, KI in der EU (Bedrock/Vertex), mehrere Schulen, Bildungsportal-Login,
  WebUntis, Pilot.

## Block 9 – Zugangscodes, Nutzersuche ✅ (gebaut)
- Jede Einladung hat auch einen Code zum Eintippen (automatisch oder selbst gewählt, z. B. MATHE8A). Der Code bringt sofort
  die Rolle (Lehrkraft) und/oder die Klasse – beim Registrieren oder unter Konto → „Code einlösen“. Mehrfach-Einlösen
  verbraucht keine Nutzung.
- Hinzufügen nie mehr per Namen eintippen: Suchfeld mit Vorschlägen (Name, Benutzername, E-Mail oder #Nummer) für Schüler
  und Lehrkräfte in Klassen und Kursen. Lehrkräfte sehen E-Mails nur gekürzt.
- Vor- und Nachname sind Pflicht (ältere Accounts tragen sie beim nächsten Besuch nach), jede Person hat eine feste
  Nummer (#1001 …). Admin → Nutzer mit Suche.

## Block 10 – Demo zum Ausprobieren, neue Login-Seite ✅ (gebaut)
- `/demo`: mit einem Klick als Schüler:in oder Lehrkraft in eine eigene, fertig befüllte Beispielwelt (Klasse 7b mit
  Mitschülern, Kurs mit Stoff, zwei Prüfungen, Hausübung mit Abgaben, Mitteilung, Frage, Wunsch). Rolle wechseln über die
  Leiste oben; nach 2 Stunden oder „Demo beenden“ wird alles gelöscht (`lib/demo.ts`).
- In der Demo: keine Mails, keine KI, keine Einladungen/Codes, keine Uploads, kein Anlegen echter Accounts; nur der
  allgemeine Stoff. Demo-Daten sind für echte Nutzer unsichtbar (Admin-Listen, Prüfungen, Wünsche, Suche, Erinnerungen).
- Der animierte Rundgang liegt jetzt unter `/demo/rundgang` („Zeig mir, wie es geht“).
- Login und Registrieren im neuen Stil (links „Be prepared.“, rechts das Formular).

## Block 11 – Schüler einladen direkt bei Klasse und Kurs ✅ (gebaut)
- Auf der Klassenseite und im Kurs (Bereich „Schüler & einladen“): ein Klick erstellt einen Einladungslink mit Code und
  QR-Code (Gültigkeit und Anzahl wählbar). „Groß zeigen“ für den Beamer. Aktive Links mit Zähler, kopieren, zurückziehen –
  auch Links von Kolleg:innen derselben Klasse. In der Demo gesperrt.

## Block 12 – Allgemeiner Tutor, keine doppelten Klassen ✅ (gebaut)
- Tutor-Seite `/tutor` (in der Leiste für Schüler): Fragen zum ganzen eigenen Stoff oder zu einem Fach. Der Tutor bekommt
  die Übersicht aller Themen, die nächsten Prüfungen und das Material der Themen, die zur Frage passen (Wortsuche).
  Links die Gespräche nach Tagen gruppiert, „Neues Gespräch“, Fach-Auswahl. Auf den Lernseiten bleibt der Tutor zur Seite.
- Klassen gibt es nur einmal: „8A“, „8 a“ und „8a“ sind dieselbe Klasse. Wer sie nochmal anlegt, kommt als Lehrkraft dazu;
  Umbenennen und Schuljahreswechsel auf einen schon vergebenen Namen werden abgelehnt.

## Block 13 – Neue Ordnung: Stufen, Admin-Menü, Tutor als Start ✅ (gebaut)
Entwurf: Design-Artefakt „Prepped – Ideen zum Aufräumen“ (Reihe „Neuer Plan“). Entscheidungen des Projektinhabers:
- **Allgemeiner Stoff pro Fach und Stufe**, gehört niemandem. Klassen haben eine Stufe (aus dem Namen, änderbar).
  Schüler sehen ihre Stufe und die früheren (zum Wiederholen) – ohne dass ein Kurs angelegt werden muss.
- **Kurs mit Lehrkraft** nur für Abgaben, Prüfungen, eigenen Stoff. Die Lehrkraft markiert „Im Unterricht“, optional mit
  Prüfung; „Wie Mathe 8b übernehmen“ für Parallelklassen, die nicht gleich weit sind.
- Lehrkräfte ändern allgemeinen Stoff nur per **Vorschlag**, der Admin gibt frei.
- **Stoff hochladen** (Admin): die KI ordnet das Material in Themen und baut, was sie für passend hält (Zusammenfassung,
  Übungen, Lernkarten, Probetest); „wofür“ verknüpft mit einer Prüfung; Entwurf → Übernehmen.
- **Startseite = großer Tutor** mit einer Zeile Fristen/Prüfungen; Checkliste/Lernplan auf der Prüfungsseite.
- **Leiste:** Schüler Tutor · Fächer · Abgaben · Prüfungen (+ Glocke); Lehrkräfte Tutor · Meine Kurse · Stoff & Material · Postfach.
- **Postfach** statt Mitteilungen, Fragen, Wünsche, Einreichungen auf eigenen Seiten (die Seiten gibt es weiterhin).
- **Admin-Menü** komplett neu: Seitenleiste mit Überblick / Stoff / Schule / System, jede Seite bleibt im Admin
  (Klassen & Kurse jetzt im Admin, Einstellungen aufgeteilt in E-Mail, KI, Impressum; Klassen-Code bei Einladungen).

## Block 14 – Admin komplett neu ✅ (gebaut)
Entwurf: Design-Artefakt, Reihe „Admin neu“ (Skizze A4). Der Rest (Lehrkraft, Schüler) bleibt, nur der Admin ist neu:
- Menü nach Dingen statt nach Gruppen: **Übersicht · Fächer · Klassen · Kurse · Personen · Prüfungen · Postfach**, unten
  **Einstellungen** (E-Mail, KI, Zustand & Backup, Impressum, Nutzung, Protokoll). Unterseiten als Tabs oben.
- **„+ Neu“** überall oben rechts: Fach, Thema, Klasse, Kurs im Fenster (auch per Link `?neu=kurs&klasse=…`), danach
  gleich auf der neuen Seite. Klassen und Kurse gehen ohne Lehrkraft.
- **Fach-Seite** mit Tabs Stoff (nach Klasse), Kurse, Prüfungen. **Klassen-Seite** mit Kursen, Lehrkräften, Schülern,
  Einladen. **Kurs-Seite** im Admin (dieselbe wie bei der Lehrkraft).
- **Postfach** im Admin: Anfragen, Vorschläge, Mitschriften, Wünsche an einem Ort.
- Alte Adressen (`/admin/themen`, `/admin/einstellungen`) leiten weiter.

## Gemerkt, nicht gebaut – Mehrere Schulen mit Subdomain (Idee 15)
Wunsch: jede Schule unter eigener Adresse, z. B. `sacrecoeur.prepped.at`. Entscheidung: vorerst nicht bauen.
- **Weg 1 – eigenes Prepped pro Schule** (klein, ca. 1–2 Sitzungen): eigene Datenbank + Container je Schule, Skript
  „neue Schule anlegen“ (Subdomain, DB, erster Admin per Mail), Caddy für `*.prepped.at` mit automatischen Zertifikaten,
  Updates/Backups für alle. Code fast unverändert, Schulen komplett getrennt; ~300–500 MB RAM je Schule.
- **Weg 2 – ein Prepped für alle** (groß, ca. 3–5 Blöcke): Spalte „Schule“ in fast allen 50 Tabellen, alle ~260 Abfragen
  filtern (siehe auch plattform-plan.md: Row-Level-Security), Login/Einstellungen pro Schule, Super-Admin, Stoff teilbar.
- Empfehlung: mit Weg 1 anfangen, Sacré-Cœur als erste Schule umziehen; Weg 2 erst bei vielen Schulen oder geteiltem Stoff.
- Nötig in jedem Fall: Domain `prepped.at` und DNS-Eintrag `*.prepped.at` auf den Server.
