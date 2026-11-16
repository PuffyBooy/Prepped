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

## Etappe 2 – Navigation neu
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
