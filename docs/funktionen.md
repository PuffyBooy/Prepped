# Funktionen im Detail

[← zurück zur README](../README.de.md)

Diese Seite beschreibt alle Funktionen von Prepped ausführlich. Einen kurzen Überblick gibt die [README](../README.de.md#funktionen).
Betrieb und Server: [betrieb.md](betrieb.md) · Datenschutz und Sicherheit: [sicherheit.md](sicherheit.md) ·
Entwicklung und Aufbau des Codes: [entwicklung.md](entwicklung.md).

## Inhalt

1. [Grundaufbau](#grundaufbau)
2. [Öffentliche Seiten](#öffentliche-seiten)
3. [Klassen und Abgaben](#klassen-und-abgaben)
4. [Aussehen](#aussehen)
5. [Alles im Admin-Panel](#alles-im-admin-panel)
6. [Stufen, Kurse und Stoff](#stufen-kurse-und-stoff)
7. [Baukasten: Stoff im Browser bauen](#baukasten-stoff-im-browser-bauen)
8. [Navigation, Schnellsuche, Tutor](#navigation-schnellsuche-tutor)
9. [Mehr fürs Lernen](#mehr-fürs-lernen-block-6)
10. [Üben, Fehlerheft, Podcasts](#üben-fehlerheft-podcasts)
11. [System (Kommandozentrale)](#system-kommandozentrale)
12. [Termine und Erinnerungen](#termine-und-erinnerungen)
13. [Einladungslinks](#einladungslinks)
14. [Aktives Feedback (kurze Fragen)](#aktives-feedback-kurze-fragen)
15. [Weitere Funktionen](#weitere-funktionen)

---

## Grundaufbau

Eine Lernplattform für Schüler:innen und Lehrkräfte: auf prepped.at für alle Schulen oder als eigene Installation für eine
Schule (siehe [Schul-Installation](#weitere-funktionen)). Aufbau: **Fach → Thema → Bereiche** wie
„Kompletter Stoff“, „Lernkarten“ oder „Übungen“. Jeder Bereich ist eine fertige, interaktive
HTML-Seite. Dazu gibt es einen KI-Tutor, der bei Fragen zum Thema hilft.

- **Navigation oben:** „Prüfungen“ (die nächsten Schularbeiten, Tests, Stundenwiederholungen …),
  „Fächer“ (mit allen Themen, nach Datum sortiert) und eine **Suche** über alle Inhalte.
  Am Handy gibt es unten eine Leiste (siehe unten), die Suche steckt hinter der Lupe.
- **Prüfungen** legt der Admin unter Admin → Prüfungen an und hakt die Themen an, die drankommen
  (oder per Datei `inhalte/<fach>/pruefungen.json`, siehe [NEUES-THEMA.md](../NEUES-THEMA.md)).
  Optional **nur für bestimmte Klassen**: Dann sehen sie nur Schüler dieser Klassen (auch ohne das Fach), und nur die
  bekommen die Erinnerungs-Mails. Nichts angehakt = für alle mit dem Fach.
- **Probetest:** ein Bereich `probetest` im Thema, wie eine
  kleine Schularbeit mit Zeitlimit, Punkten, ungefährer Note und Lösungen. Ausgewertet wird im Browser; nur bei
  einer [Challenge](#weitere-funktionen) speichert der Server das Ergebnis.
- **Klasse ▾** (oben in der Leiste):
  - **Wünsche:** Die Klasse schreibt rein, welcher Stoff noch fehlt, und drückt „Ich auch“.
  - **Fragen für den Lehrer:** sammeln, was man nicht versteht (auch direkt aus dem Tutor-Chat),
    und in der nächsten Stunde mit „Herzeigen“ groß anzeigen. Danach als „geklärt“ abhaken.
  - **Mitschrift hochladen:** Fotos, PDF, Word oder GoodNotes. Nur der Admin sieht sie
    (Admin → Postfach → Mitschriften), lädt sie herunter und baut daraus neue Seiten.
- **KI-Tutor:** Gespräche werden gespeichert (nur für dich, Konto-Menü → „Meine Tutor-Chats“),
  man kann ein **Foto vom Heft** mitschicken, sich **Übungsfragen** stellen lassen und im
  Probetest bei falschen Antworten „**Erklär mir den Fehler**“ drücken.
- **Übersetzungs-Trainer (z. B. Latein):** Texte als Daten mit Grundform, Bedeutung, Form und Satzglied zu jedem Wort,
  Einrückmethode und Musterübersetzung (Format: [uebersetzung-format.md](uebersetzung-format.md), siehe
  [NEUES-THEMA.md](../NEUES-THEMA.md)).
- **Formeln** werden mit KaTeX gesetzt (selbst ausgeliefert, kein CDN).
- **Formelsammlung** pro Fach (oben im Fach als Knopf 📐), **Lernkarten mit Karteikasten**
  (falsche Karten kommen öfter dran) und ein **Merkzettel ⭐** für Themen und Bereiche.

- Ohne Login sieht man nur die [öffentlichen Seiten](#öffentliche-seiten), **Login** und **Registrierung**.
- **Anmelden:** Hauptweg ist ein 6-stelliger **Code per Mail**; daneben gehen Passwort und **Passkey**, auf Wunsch mit
  **Zwei-Faktor** (Code aus einer App oder Ersatzcode). „Mit Google/Apple weiter“ erscheint nur, wenn es eingerichtet ist.
- **Registrieren:** Auf prepped.at geht es ohne Code (Schalter „Offene Registrierung“, Vorgabe an). Mit dem
  **Klassen-Code**, den der Admin festlegt, oder dem Code einer Klasse ist man gleich in dieser Klasse. In einer
  Schul-Installation geht Registrieren (Vorgabe) nur mit Code (`lib/schulwahl.ts`).
- **Neue Themen** = Ordner in `inhalte/` anlegen, committen, `deploy.sh` → [NEUES-THEMA.md](../NEUES-THEMA.md)

## Öffentliche Seiten

Ohne Login gibt es (Liste: `app/sitemap.ts`): die Startseite `/`, `/funktionen`, `/so-funktionierts`, `/preise`,
`/faq`, `/hilfe`, `/presse`, `/kontakt`, `/demo` (wenn die Demo an ist), `/datenschutz`, `/impressum` und
`/nutzungsbedingungen`. Dazu:

- **Für Schulen** (`/fuer-schulen`) mit dem Formular „Als Schule anfragen“; Anfragen landen unter
  *Admin → Postfach → Anfragen* und werden nach 12 Monaten gelöscht.
- **Schulsuche** (`/schulen`): österreichische Schulen suchen, mit Daten von Statistik Austria und Adressen vom BEV
  (beides CC BY 4.0, die Quelle steht auf der Seite).

In einer Schul-Installation führt `/` ohne Login gleich zum Login; die öffentlichen Seiten von Prepped (Preise, Demo,
Schulseiten …) liegen dann auf der Basis-Domain (`proxy.ts`).

## Klassen und Abgaben

Der Admin macht Personen unter *Admin → Personen* zur **Lehrkraft**. Lehrkräfte legen unter
*Klasse ▾ → Unterricht* Klassen an (jede hat einen eigenen Klassen-Code), legen Schüler-Accounts an oder lassen sie mit dem
Code selbst beitreten, und erstellen **Aufgabenblätter** („2.16a-d 2.18 3.1-3.4“, mit Frist und 80-%-Regel wie in
Abgabemathe). Schüler haken unter *Abgaben* ab, was sie gerechnet haben, und stellen Fragen zu einzelnen Beispielen. Die
Lehrkraft sieht pro Blatt, wer was hat, die Fragen gesammelt (meistgefragte zuerst) und kann alles als CSV exportieren.

## Aussehen

Design „Prepped 1 · Checkliste“: Schwarz auf hellem Grau, Limettengrün als Markierung,
Schriften Inter Tight und Inter. Die Startseite zeigt die nächste Prüfung als Checkliste zum Abhaken
(gespeichert nur im Browser). Die Inhaltsseiten bekommen die Farben automatisch über
`public/prepped-inhalt.css`, die die Inhalts-Route an jede HTML-Seite anhängt.

---

## Alles im Admin-Panel

Nach der Installation brauchst du den Server nicht mehr. Der Admin-Bereich hat links ein Menü:

| Menüpunkt | Was dort ist |
|---|---|
| **Übersicht** | Zahlen (Fächer, Klassen, Kurse, Personen, je mit „+ neu“) und was zu tun ist |
| **Fächer** | alle Fächer; pro Fach eine Seite mit den Tabs **Stoff** (nach Klasse 8 → 1, Klasse direkt umstellen, sichtbar/versteckt), **Kurse**, **Prüfungen**. Dazu „Stoff hochladen“ und „Alle Themen“ |
| **Klassen** | alle Klassen mit Stufe; pro Klasse eine Seite: Kurse, Lehrkräfte, Schüler, Einladen, Code, Schuljahr |
| **Kurse** | alle Kurse nach Fach; die Kursseite ist dieselbe wie bei der Lehrkraft, nur im Admin |
| **Personen** | alle Accounts · Einladungen & Codes (auch der allgemeine Klassen-Code) |
| **Prüfungen** | alle Prüfungen der Schule |
| **Postfach** | Anfragen von Schulen · Vorschläge freigeben · Mitschriften · Wünsche · Feedback · Umfragen · Meldungen |
| **Einstellungen** (unten) | E-Mail · KI · Zustand & Backup · Impressum & Datenschutz · Nutzung · Protokoll |

Oben rechts ist immer **„+ Neu“**: Fach, Thema, Klasse und Kurs legst du in einem kleinen Fenster an und landest gleich
auf der neuen Seite. Stoff hochladen, Person einladen und Prüfung führen auf ihre Seite. Kurse und Klassen kannst du
auch ohne Lehrkraft anlegen und die Lehrkraft später dazugeben.

- **E-Mail**: Zugang zu deinem Postfach (SMTP), Test-Mail, wer welche Benachrichtigungen bekommt, Liste der letzten Mails.
  Anleitung: **[docs/email.md](email.md)**.
- **KI**: API-Key, Modelle, Antwortlänge, Denk-Aufwand, „KI testen“, Tageslimit, Löschfrist der Chats, Budget.

Passwörter und Keys liegen verschlüsselt in der Datenbank. **Admin → Protokoll** zeigt, was passiert ist
(Anmeldungen, neue Accounts, Einladungen, Rollen, Passwörter, Einstellungen, E-Mail-Fehler; 1 Jahr aufgehoben).

**Accounts:** Jeder Account hat eine E-Mail-Adresse (Willkommens-Mail mit Bestätigungslink, „Passwort vergessen?“
beim Login, Mail bei Passwort- und Adressänderung). Anmelden mit Benutzername oder E-Mail. Ältere Accounts ohne
Adresse werden beim nächsten Login gebeten, eine nachzutragen. Lehrkräfte legen Schüler mit E-Mail an; die bekommen
einen Link zum Passwort-Festlegen.

## Stufen, Kurse und Stoff

- **Allgemeiner Stoff** gehört niemandem und hat eine **Schulstufe** (*Admin → Fächer → Fach → Stoff*). Jede Klasse hat
  eine Stufe von 1 bis 8 wie am Gymnasium (aus dem Namen: 3b → 3. Klasse, änderbar unter *Admin → Klassen*). Schüler sehen den allgemeinen Stoff
  ihrer Stufe und – unter „Wiederholen“ – den der Stufen davor, **auch ohne Kurs**. Stoff ohne Stufe sieht jeder.
- **Kurs** = Fach × Klasse(n) × Lehrkraft, z. B. „Mathematik 8a“. Nur nötig, wenn eine Lehrkraft Abgaben, Prüfungen
  oder eigenen Stoff will. Auf der Kursseite hakt sie an, **was gerade dran ist** (steht bei den Schülern oben unter
  „Im Unterricht“), optional mit Prüfung („für 1. Schularbeit“), oder übernimmt es aus einem anderen Kurs
  („Wie Mathe 8b“) – so können zwei Klassen den gleichen Stoff haben, aber unterschiedlich weit sein.
- **Stoff einer Lehrkraft** sehen nur die Kurse, denen sie ihn zuweist (oder alle, wenn du „für alle“ anhakst).
- **Vorschläge:** Lehrkräfte ändern allgemeinen Stoff nicht direkt. Auf der Lernseite „Änderung vorschlagen“ öffnet den
  Editor; „Als Vorschlag schicken“ geht an *Admin → Postfach → Vorschläge* (Vergleich alt/neu, übernehmen oder ablehnen).
- **Stoff hochladen** (*Admin → Fächer → Stoff hochladen*): Fotos/PDFs hochladen, Fach, Stufe und optional „wofür“ (Prüfung)
  wählen, „Mach daraus Stoff“. Die KI ordnet das Material in Themen (bestehende oder neue) und baut, was passt:
  Zusammenfassung, Übungen, Lernkarten, Probetest. Du siehst alles zuerst als Entwurf; „Übernehmen“ macht es für die
  Stufe sichtbar und hängt es an die Prüfung, „Verwerfen“ löscht es wieder.
- Pro Kurs: **Abgaben** (Aufgabenblätter, optional mit Foto-/PDF-Abgabe), **Prüfungen**, Schülerliste, Einladen.
- **Freiwillige Bonus-Beispiele:** Beim Aufgabenblatt unter „Bonus-Beispiele“ bis zu drei Stufen anlegen, je mit einer
  Belohnung (z. B. „Plus“, „Doppel-Plus“) und eigenen Beispielen. Sie zählen nicht zur Schwelle. Wer alle Beispiele
  einer Stufe abhakt, hat die Belohnung verdient. In der Tabelle des Blatts sind Bonus-Spalten und die Spalte „Bonus“
  gold markiert, in der Kursübersicht stehen „+“ bzw. „++“ neben dem Stand, und die CSV hat eine eigene Spalte dafür.
  Schüler:innen sehen die Bonus-Beispiele als goldene Kästen unter den Pflicht-Beispielen. Jedes Beispiel darf nur einmal
  vorkommen, also entweder als Pflicht oder in genau einer Stufe.
- **Aufgabenblatt in Teams-Aufgaben:** Auf der Seite des Blatts „Als Teams-Aufgabe anlegen“ – öffnet den Teilen-Dialog von
  Microsoft Teams mit Link, Titel und Anleitung; dort „Aufgabe erstellen“ wählen. Oder den Link selbst in Teams anhängen
  (*Aufgaben → Erstellen → Aufgabe → Anfügen → Link*). Wer nicht angemeldet ist, landet nach dem Login direkt auf dem Blatt
  (das gilt jetzt für alle Seiten: `/login?weiter=…`, nur eigene Adressen).
  Hat ein Kurs mehrere Klassen (z. B. Latein 8a/8b), kann eine Prüfung auf einzelne davon beschränkt werden; der
  Schularbeitsplan-Import macht das automatisch mit der Klasse aus dem Plan.
- **Neues Schuljahr:** auf der Seite der Klasse (8a → 9a, alte Blätter archivieren) – die Stufe geht mit.

## Baukasten: Stoff im Browser bauen

*Unterricht → Mein Stoff* (`/unterricht/stoff`):

- **Themen anlegen** (auch neue Fächer), optional gleich einem Kurs zuweisen. Schüler sehen ein Thema erst, wenn es einem
  ihrer Kurse zugewiesen und die Seite freigegeben ist.
- **Material hochladen:** PDF, Fotos, Word, PowerPoint, GoodNotes, Text (Grenze pro Rolle: Schüler Standard 50 MB, Lehrkräfte 200 MB, einstellbar 5–500 MB; der Admin immer bis 500 MB),
  Videos (Standard bis 500 MB, einstellbar 50–2000 MB) – beides unter *Admin → Einstellungen → Material & Videos* und YouTube/Vimeo-Links. Uploads werden
  direkt auf die Platte gestreamt (nicht im Speicher gepuffert); Node.js lässt einer Anfrage dafür bis zu 3 Stunden Zeit
  (`instrumentation-node.ts`, statt der üblichen 5 Minuten). Zu große Dateien bekommen eine klare Meldung mit der Grenze. Mit Häkchen fürs Urheberrecht (§ 42g UrhG). Schüler bekommen eine Datei nur, wenn sie auf einer
  freigegebenen Seite vorkommt.
- **Seiten aus Bausteinen:** Überschrift, Text (Markdown + Formeln), Kasten (Merke/Beispiel/Tipp/Achtung), Lernkarten,
  Quiz, Übungsaufgaben mit Lösung, Bild, Video, Datei. Editor mit Vorschau, Unterordner, Reihenfolge, frühere Fassungen.
- **Mit KI:** „Seite bauen lassen“ aus dem Material (Stoff, Lernkarten, Übungen, Probetest oder eigener Auftrag) und
  „Mit KI ändern“ (Vorschlag ansehen, dann übernehmen). Modell und **Monatsbudget pro Lehrkraft** unter
  *Admin → Einstellungen → KI*. Die KI liest PDF und Fotos direkt, Word/PowerPoint als Text.
- **Einreichungen:** Schüler laden unter *Mitschrift hochladen* Dateien für einen Kurs hoch; die Lehrkraft nimmt sie unter
  *Unterricht → Einreichungen* an (→ Material) oder lehnt sie ab, beide Seiten bekommen eine Mail.
- Seiten aus dem Ordner `inhalte/` (siehe [NEUES-THEMA.md](../NEUES-THEMA.md)) funktionieren weiter; zu solchen Themen kann
  man im Baukasten zusätzliche Seiten bauen.
- **Videos transkribieren** (ElevenLabs Speech-to-Text, Key aus *Admin → KI → Podcasts*): Beim Hochladen eines Videos
  löst ffmpeg die Tonspur heraus (Mono, 16 kHz, Opus 24 kbit/s – eine Stunde ≈ 11 MB) und schickt nur sie an ElevenLabs.
  Das Transkript wird in Abschnitten von 20–60 Sekunden mit Zeitmarke gespeichert („[12:34] …“). Die Materialliste zeigt
  den Stand („Transkript wird erstellt …“, „📝 Transkript fertig“, Fehler mit „Nochmal versuchen“); das Transkript lässt
  sich ansehen, korrigieren und neu erstellen. Bei YouTube/Vimeo-Links kann man es von Hand einfügen. Ein/aus, Sprache
  (Standard Deutsch), Modell und Preis pro Stunde stehen unter *Material & Videos*; die Kosten (Zweck `transkript`)
  zählen zum KI-Budget der Lehrkraft und stehen unter *Admin → KI*. Code: `lib/transkript.ts`.
- **Mediathek** (`/unterricht/material`, Code: `lib/mediathek.ts`, `lib/verkleinern.ts`): alles Material mit Suche,
  Filtern (Art, Fach, ohne Thema, auf keiner Seite verwendet) und Sortierung; Platz gesamt, pro Fach und (Admin) pro Person.
  - **Verkleinern:** Videos werden nach dem Hochladen als Job (`verkleinern`, 10 Minuten später, niedrige Priorität,
    `nice` + 2 Threads) mit ffmpeg zu MP4 (H.264/AAC, 720p oder 1080p, `+faststart`), Fotos (JPG/PNG/WebP) mit sharp auf
    höchstens 2400 Pixel, richtig gedreht und ohne EXIF/GPS, PDFs mit Ghostscript (`pdfwrite`, `-dSAFER`): Seiten, Text und
    Schriften bleiben, nur Bilder über 200 dpi (eingescannte Mitschriften) werden auf 200 dpi gebracht; hat das Ergebnis
    nicht gleich viele Seiten, bleibt das Original. Ersetzt wird nur, wenn es mindestens 10 % kleiner ist (oder
    das Format wechselt, z. B. .mov → .mp4). Einstellungen und „Ältere Dateien jetzt verkleinern“: *Admin → Material & Videos*.
  - **PDF online stellen:** „🌐 Als PDF online stellen“ in der Materialliste legt im Thema des PDFs eine sichtbare Seite an,
    die das PDF unverändert zeigt (Baustein „Datei / PDF“ mit „direkt auf der Seite zeigen“: PDF-Betrachter des Browsers
    im Rahmen, auf dem Handy stattdessen „PDF öffnen“, dazu „Herunterladen“). PDFs bekommen darum statt der
    `sandbox`-Regel nur `frame-ancestors 'self'` – sonst verweigern Chrome und Firefox ihren Betrachter.
  - **Gleiche Dateien:** Jede Datei hat einen Fingerabdruck (SHA-256 des Originals). Eine schon vorhandene Datei wird beim
    Hochladen wiederverwendet (samt Transkript, Aufbereitung, verkleinerter Fassung); „In weiteres Thema übernehmen“ legt
    nur einen Eintrag an. Mehrere Einträge teilen sich dann eine Datei – gelöscht wird sie erst mit dem letzten.
    Ältere Dateien bekommen ihren Fingerabdruck stündlich nachgerechnet; „Doppelte Dateien“ legt Kopien zusammen.
  - Die Auslieferung (`/api/material/[id]`) liest aus einer geöffneten Datei und schickt ein ETag; mit `If-Range` gibt es
    nach dem Ersetzen die ganze neue Datei statt eines Stücks der alten.
- **Große PDFs** (über 20 MB oder 100 Seiten – zu viel für eine KI-Anfrage): Sie werden beim Hochladen einmal mit
  qpdf in Teile zerlegt (höchstens 25 Seiten bzw. 15 MB; eigener Prozess, das PDF kommt nie ganz in den Speicher von
  Node), die KI schreibt jeden Teil ab (Text, Formeln in LaTeX, Abbildungen beschrieben). Beim Seitenbau bekommt sie
  diesen Auszug statt der Datei, so fällt nichts weg. Stand in der Materialliste („Seiten 1–25 fertig, weitere folgen“,
  dann „📚 Für die KI aufbereitet“), sonst „Für die KI aufbereiten“ bzw. „Nochmal versuchen“; nach einem Abbruch geht es
  bei der letzten fertigen Seite weiter. PDFs mit mehr als 600 Seiten (Admin → Material & Videos) werden gespeichert,
  aber nicht an die KI geschickt. Verkleinert (Ghostscript) wird ein PDF erst, wenn das Aufbereiten fertig ist. Kosten als
  `pdf_auszug` im KI-Budget. Code: `lib/pdf-auszug.ts`, `lib/qpdf.ts`. Lasttest: `scripts/lasttest-upload.sh`.
- **Viele Dateien auf einmal:** Beim Seitenbau sind bis zu 100 Materialien wählbar (Admin: *Stoff hochladen* ebenso).
  PDFs und Fotos teilen sich ein Budget von 24 MB pro KI-Anfrage (höchstens 90 Bilder). Was nicht mehr hineinpasst, schreibt
  die KI vorher ab (Fotos einzeln, PDFs in Teilen) und speichert die Abschrift – beim nächsten Seitenbau geht es schneller.
  Ein Seitenbau darf deshalb bis zu 2 Stunden laufen.
- **Lange Seiten:** Die KI hat pro Anfrage den vollen Ausgabe-Rahmen (128 000 Token, Nachdenken zählt mit). Wird die
  Antwort trotzdem abgeschnitten, bleiben die fertigen Bausteine erhalten und die KI schreibt den Rest in einer weiteren
  Anfrage (höchstens 2 Fortsetzungen). Reicht auch das nicht, entsteht die Seite mit dem, was fertig ist, und einem
  Hinweis an die Lehrkraft. Jede Anfrage wird als Kosten gebucht.
- **Video-Stellen:** Ist beim Seitenbau ein Video mit Transkript angehakt, bekommt die KI das Transkript und setzt Bausteine
  `video-stelle` (Material-ID, Startzeit, Titel) – ein Klick spielt das Video eingebettet genau ab dort. Der Server
  übernimmt nur Video-Stellen zu angehakten Videos und innerhalb ihrer Länge. Der Tutor kennt die Transkripte der Videos,
  die auf für die Person sichtbaren Seiten vorkommen, und verlinkt Stellen (`/video/<id>?t=<Sekunden>`).
- **Mitschrift aus dem Unterricht:** Dateien lassen sich als Mitschrift markieren (mit Datum). Beim Seitenbau haben
  Schreibweise, Rechenwege und Schwerpunkte daraus Vorrang vor dem Buch; übernommene Stellen werden markiert. PDFs und
  Fotos schreibt die KI einmal ab (Zweck `mitschrift`), damit auch der Tutor sie kennt.
- **nginx davor:** Die Upload-Grenze von nginx muss zur Video-Grenze passen. *Material & Videos* zeigt, ob das stimmt, und
  sonst den Befehl, z. B. `sudo bash scripts/nginx-upload-groesse.sh 510` (Video-Grenze + 10 MB). Das Skript setzt
  `client_max_body_size`, meldet die Grenze per Kopfzeile `X-Prepped-Upload-Max` an Prepped und schaltet das Zwischenspeichern
  von Uploads in nginx ab (`proxy_request_buffering off`). Bei Caddy ist nichts zu tun.
- **Große Dateien in Teilen** (`lib/teil-upload.ts`, `/api/material/teile`): Dateien über 16 MB lädt der Browser in Teilen
  zu 8 MB hoch. Reißt die Verbindung ab, fragt er nach, wie weit der Server ist, und macht dort weiter (bis zu 10 Versuche);
  wählt man dieselbe Datei nach dem Neuladen nochmal, geht es ebenfalls an derselben Stelle weiter. Erst die ganze Datei
  läuft durch dieselbe Prüfung wie ein normaler Upload (Dateiart, Grenze, Inhalt). Halbe Uploads liegen in
  `uploads/.teile` und werden nach 24 Stunden weggeräumt. Eigenes schlankes Protokoll statt tus: so gelten Anmeldung,
  Rechte und Prüfungen ohne zusätzliche Bibliothek.

## Navigation, Schnellsuche, Tutor

- **Hilfe** (`/hilfe`, auch ohne Login): kurze Anleitungen zu jeder Funktion, getrennt für Schüler:innen, Lehrkräfte und
  Admin, mit Suche; jede Anleitung ist auch über Strg+K findbar (Quelle: `lib/hilfe.ts`). Der Tutor bekommt dieselben
  Anleitungen und verlinkt auf Seiten von Prepped (nur eigene Adressen sind in KI-Antworten anklickbar).
- **Kurz-Touren einzelner Seiten** (Tutor, Thema, Aufgabenblatt, Fehlerheft, Matura-Training, Kurs, Thema im Stoff,
  Seiten-Editor): beim ersten Besuch 1–4 Hinweise, je Seite einmal – nur für neue Accounts. Schritte mit `optional`
  erscheinen nur, wenn es die Stelle auf der Seite gibt (z. B. Bonus-Beispiele, „Deine typischen Fehler“, Hörfassung). **ⓘ-Erklärungen** neben schwierigen Einstellungen (Aufgabenblatt,
  KI-Budgets, Schwierigkeit, Prüfungsmodus, Sichtbarkeit).
- **Was ist neu?** auf der Startseite: kurze Hinweise nach einem Update, je Rolle, bis man „Alles klar“ klickt
  (`lib/neuigkeiten.ts` – neue Einträge oben anfügen). Die Willkommens-Mail nennt die drei ersten Schritte je Rolle.
- **Formelsammlung** (`/formelsammlung`, Strg+K): die offizielle SRDP-Formelsammlung Mathematik (BMBWF, Stand
  1. Dezember 2022) als PDF mit Kapitel-Sprüngen; Knopf „📐 Formelsammlung“ bei Mathe-Themen, Mathe-Übungssets und im
  Matura-Training. Die KI (Matura-Training, Übungssets, Lernseiten in Mathe, Tutor) verwendet ihre Schreibweise.
  Neue Fassung: `public/formelsammlung/srdp-mathematik.pdf` ersetzen und Stand/Kapitel in `lib/formelsammlung.ts` anpassen.
- **Beispielkurs** für Lehrkräfte (*Meine Kurse → Beispielkurs anlegen*): erfundene Schüler:innen (ohne Login), zwei
  Aufgabenblätter mit Abgaben, Frage, Prüfung, Mitteilung – mit einem Klick wieder gelöscht. **„So sieht's die Klasse“**
  im Kurs zeigt das Fach aus Sicht der Schüler:innen (zugewiesener Stoff, Abgaben, Prüfungen, Mitteilung).
- **Einführungs-Tour:** Neue Accounts bekommen beim ersten Besuch der Startseite eine kurze Tour (Schüler:innen
  11 Schritte, Lehrkräfte 10, Admin 11): Stelle für Stelle markiert und erklärt, am Handy die Leiste unten. Überspringen
  jederzeit, die Seite bleibt bedienbar. Wer schon einen Account hatte, sieht sie nicht; nochmal ansehen unter
  *Mein Konto → Darstellung & Hilfe → Tour nochmal ansehen* (`/?tour=1`).
- **Startseite „Heute“:** Begrüßung und ein Feld „Frag den Tutor“ (mit Vorschlägen wie „Was kommt bei … dran?“).
  Schüler: *Als Nächstes* (offene Abgaben, Prüfungen), *Weiterlernen* (zuletzt geöffnete Themen, direkt zur letzten Seite),
  *Üben* (neues Übungsset für die nächste Prüfung, Fehlerheft) und neue Mitteilungen. Lehrkräfte: Neues im Postfach,
  Meine Kurse, nächste Prüfungen und Schnellzugriffe (Lernseite bauen, Aufgabenblatt, Termine einlesen, Einladen).
- **Websuche im Tutor (nur nach Zustimmung):** Steht zu einer Frage nichts im Lernstoff, hängt die KI ans Ende ihrer
  Antwort `[[WEBSUCHE: Suchbegriff]]`. Der Browser zeigt stattdessen „Soll ich im Internet nachsehen?“ mit dem Knopf
  „🔎 Im Internet suchen“. Erst dieser Klick schickt die Frage `🔎 Im Internet suchen: …`, und nur dann bekommt die KI das
  Werkzeug `web_search`. Es sind höchstens 3 Suchen erlaubt, der Standort ist Österreich, und optional gibt es eine
  Liste erlaubter Seiten. Der Server hängt die zitierten Quellen als `[[QUELLEN:[…]]]` an, der Browser zeigt sie als
  Links mit Seitenname. Steht „[[QUELLEN“ im Text der KI, wird es beim Streamen entschärft, damit die KI keine Links
  unterschieben kann. Jede Suche kostet 1 Cent (`ki_nutzung`, Zweck „websuche“) und zählt als Tutor-Frage.
  Ein- und ausschalten und die erlaubten Seiten stellst du unter *Admin → KI* ein (Standard: an, alle Seiten).
- **Tutor** (`/tutor`): der große Tutor mit den bisherigen Gesprächen links. Er kennt den ganzen eigenen Stoff und
  fragt nach, wenn nicht klar ist, welches Fach gemeint ist. Alte Links (`/?chat=…`) führen automatisch dorthin.
- **Leiste oben – Schüler:** Start · Tutor · Fächer · Abgaben · Prüfungen ▾ · 🔔 Postfach · Mehr ▾.
  **Lehrkräfte:** Start · Tutor · Meine Kurse · Stoff & Material · Postfach · (Admin) · Mehr ▾.
- **Postfach:** alles, was einen betrifft, an einem Ort – Mitteilungen, geklärte Fragen, erledigte Wünsche, bald fällige
  Abgaben (Schüler); offene Fragen, Wünsche, Einreichungen, Antworten auf Vorschläge (Lehrkräfte). Die Zahl an der Glocke
  zählt, was seit dem letzten Besuch neu ist.
- **Fach-Seite:** oben „Im Unterricht“ (vom Kurs), dann der Stoff der eigenen Stufe, unten „Wiederholen“; rechts Abgaben,
  Prüfungen und die letzte Mitteilung des Fachs. Die Checkliste mit Lernplan steht jetzt auf der Seite der Prüfung.
- **Am Handy** (schmaler als 980 px): Leiste unten mit vier Zielen und „Mehr“ (Schüler: Start · Tutor · Fächer ·
  Abgaben, Lehrkräfte: Start · Tutor · Kurse · Stoff; Prüfungen bzw. Postfach stehen im Blatt „Mehr“ und auf der
  Startseite, Lehrkräfte haben am Handy oben die Glocke). „Mehr“ öffnet ein Blatt von unten mit den übrigen Seiten,
  beim Admin zusätzlich allen Admin-Bereichen, dazu Konto, Hell/Dunkel und Abmelden. Schließen mit ×, Tippen daneben,
  Esc oder nach unten wischen. Markiert ist immer genau die Seite, auf der man ist (bei Seiten aus „Mehr“ der Knopf „Mehr“).
- **Mein Konto** (`/konto`): Übersicht mit Profilkopf (Initialen auf einer wählbaren Farbe, kein Foto), Konto-Check
  (E-Mail, Schule, Erinnerungen, Passkey, Zwei-Faktor) und sieben Bereichen mit eigener Adresse: Profil, Schule &
  Klassen, Plan & Codes, Anmeldung & Sicherheit (mit angemeldeten Geräten), Benachrichtigungen, Darstellung & Hilfe,
  Daten & Privatsphäre (mit „Alter und Eltern“). Am Computer Menü links, am Handy eine Liste. Ein Feld „Code einlösen“
  nimmt alle Codes (Plus, Klasse, Gruppe, Zugang). Alte Links wie `/konto#plan` leiten weiter (`lib/konto-bereiche.ts`).
- **Schnellsuche:** `Strg+K` (Mac: `⌘K`) oder `/` – Seiten, Fächer, Themen, Prüfungen und Kurse finden und mit
  Enter öffnen; unten immer „Im ganzen Stoff suchen“.
- **Tutor:** Fenster klein, breit oder Vollbild (wird gemerkt); Antworten mit Formatierung und Formeln (KaTeX).
- **Wünsche und Fragen** gehen an die Lehrkraft des Kurses im jeweiligen Fach (Mail bei neuen Wünschen).
  Lehrkräfte: *Unterricht → Wünsche & Fragen* (mit Namen, beantworten, erledigen, geklärt). Schüler sehen nur
  Wünsche/Fragen ihrer Kurse und allgemeine, ohne Namen. Der Admin sieht alle.
- **KI-Einstellungen** (*Admin → Einstellungen → KI*): Modell und Denk-Aufwand für Tutor, Seitenbau und
  Termin-Import, Antwortlänge, wie viel Stoff der Tutor mitliest, wie viel Gesprächsverlauf, Monatsbudget.

## Mehr fürs Lernen (Block 6)

- **Lernplan:** Die Checkliste auf der Seite der Prüfung verteilt den offenen Stoff auf die Tage bis zur Prüfung (der letzte Tag
  bleibt zum Wiederholen) und markiert, was heute dran ist.
- **Mitteilungen pro Kurs:** Lehrkräfte schreiben auf der Kursseite eine kurze Nachricht an alle Schüler
  („Morgen Taschenrechner mitnehmen“), auf Wunsch auch per Mail. Steht 3 Wochen im Postfach, auf der Fach-Seite und bei „Meine Kurse“.
- **Kalender-Abo:** *Mein Konto → Benachrichtigungen → Kalender-Abo* erstellt einen geheimen Link (`webcal://…/api/kalender/<token>.ics`) für
  iPhone, Android/Google, Outlook: Prüfungen ganztägig mit Erinnerung am Vortag, Abgabefristen. Neu erstellen macht
  den alten Link ungültig.
- **Vorlesen:** Knopf „🔊 Vorlesen“ auf jeder Lernseite (Sprachausgabe des Geräts, Tempo einstellbar).
- **Mündlich üben:** Im Tutor „🎤 Mündlich prüfen“ – eine Frage nach der anderen mit Rückmeldung, am Ende eine Zusammenfassung.
- **Erklär's mir:** Rollen umgedreht – die Schülerin erklärt ein Thema, „Mia“ (die KI als Mitschülerin) versteht es noch nicht,
  fragt nach und missversteht manchmal absichtlich etwas Typisches. Mit „✅ Fertig – wie war ich?“ kommt die Rückmeldung: gut
  erklärt, hat gefehlt, stimmt so nicht, ein Tipp. Start auf der Themenseite, unter „Üben“, auf der Startseite oder im Tutor
  einer Lernseite; zählt wie Tutor-Fragen.
- **Als App installieren:** Am Handy „Zum Startbildschirm hinzufügen“ – Prepped startet dann wie eine App (Manifest + Symbole).

## Üben, Fehlerheft, Podcasts

- **Neue Übungsarten** (im Baukasten und für die KI): Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Rechnen mit
  Zufallszahlen (Formel wird sicher ausgewertet, „Neue Zahlen“ gibt eine frische Aufgabe), Fehler finden, In eigenen Worten
  (die KI bewertet die Antwort mit 0–3 Punkten, zählt wie eine Tutor-Frage) und ein Vokabeltrainer.
- **Üben** (Schüler, Leiste „Mehr“ oder Strg+K): eigene **Übungssets** aus dem Stoff bauen lassen – Themen, Übungsarten,
  Schwierigkeit und Anzahl wählen, oder direkt von einem Thema bzw. einer Prüfung aus. „+ Mehr Aufgaben dazu“ ergänzt ein Set.
- **Prüfungsmodus:** mit Uhr, ohne Lösungen zwischendurch, am Ende Punkte und Note; die Versuche werden gespeichert.
- **Fehlerheft:** Was in einem Set oder auf einer Lernseite falsch war, landet automatisch dort und kann gezielt
  nochmal geübt werden. Richtig gelöst = erledigt.
- **Gestufte Tipps:** Übungsaufgaben und Rechenaufgaben können bis zu 3 Tipps haben (Editor oder KI-Seitenbau). Erst
  kommt ein Denkanstoß, dann ein konkreterer Hinweis, ganz zuletzt die Lösung. Wie viele Tipps nötig waren, steht im
  Fehlerheft. Wer nur mit 2 oder mehr Tipps richtig liegt, bekommt die Aufgabe trotzdem zum Wiederholen. Bei
  Übungsaufgaben sagt man nach der Lösung selbst, ob man es richtig hatte.
- **Foto der Rechnung:** „📷 Meine Rechnung prüfen“ bei Rechen- und Übungsaufgaben. Das Foto wird im Browser auf
  höchstens 1600 px verkleinert und geht mit Angabe und richtiger Lösung (nur für die KI) an das Tutor-Modell. Die KI
  nennt die Stelle des ersten Fehlers und einen Hinweis, aber nicht die Lösung. Die Zahlen, die die Person gesehen hat,
  prüft der Server gegen die erlaubten Bereiche und rechnet das Ergebnis selbst. Das Foto wird nicht gespeichert, ein
  gefundener Fehler kommt ins Fehlerheft. Das zählt als Tutor-Frage.
- **Schritt für Schritt selbst lösen** (Schalter „schritt_loesen“, `/uebungen/schritte`): Aufgabe eintippen oder mit
  „✍️ Schritt für Schritt lösen“ an Rechen- und Übungsaufgaben einer Lernseite bzw. eines Sets öffnen. Man schreibt den
  Lösungsweg Zeile für Zeile (mit Formel-Vorschau). „Schritt prüfen“: Die KI sagt stimmt / fast / stimmt nicht mit
  1–2 Sätzen, ohne die Lösung. Eine falsche Zeile bleibt rot stehen und wird korrigiert, die alte Fassung bleibt
  durchgestrichen sichtbar. „Tipp“ gibt bis zu 3 Tipps pro Schritt, vom allgemeinen zum konkreten. Ein Filter nimmt das
  Endergebnis aus jeder Antwort, solange man es nicht selbst hingeschrieben hat. Am Ende steht „Geschafft in N Schritten
  mit M Tipps“. Die Adresse enthält nur eine Referenz (Quelle, Baustein, Nummer, bei Rechen-Aufgaben die gesehenen Zahlen),
  nie die Lösung. Der Server lädt die Musterlösung mit derselben Zugriffsprüfung wie die Seite und rechnet das Ergebnis
  selbst (`lib/schritt-loesen-server.ts`). Der Knopf nimmt auch einen freien Text-Auftrag
  (`components/schritt-loesen/SchrittLoesenKnopf.tsx`). Jede Prüfung und jeder Tipp zählt als Tutor-Frage. Die
  KI-Einwilligung ist nötig, und unter 14 (oder ohne Altersangabe) geht es erst mit Zustimmung der Eltern. Gespeichert
  wird nichts, der Rechenweg bleibt im Browser.
- **Anpassen-Modus beim Rechnen** (🎯): eine Aufgabe nach der anderen, Stufe 1 bis 3. Auf Stufe 1 gibt es kleine,
  ganze Zahlen, auf Stufe 3 den vollen Bereich der Variablen. Zweimal richtig bringt eine Stufe höher, ein Fehler
  eine Stufe tiefer.
- **Schreibaufgabe (KI-Korrektur):** neuer Baustein mit Auftrag, Sprache, Wortzahl und Kriterien (Standard wie bei der
  Matura). Die KI vergibt je Kriterium 0–3 Punkte, nennt bis zu 12 Fehler mit Regel und schreibt eine verbesserte
  Fassung. Text und Korrektur werden gespeichert (12 Monate, Tabelle `schreibversuch` mit RLS). Die Lehrkraft, der die
  Lernseite gehört, sieht sie unter *Unterricht → Texte*. Die ersten 5 Fehler kommen als „Verbessere …“ ins Fehlerheft.
- **Funktion mit Schiebereglern:** neuer Baustein mit bis zu 3 Termen in `x` und bis zu 4 Parametern als Schieberegler,
  gezeichnet als SVG mit Gitter und Achsen. Die Formeln wertet derselbe sichere Rechner wie bei den Rechenaufgaben aus
  (kein `eval`, zusätzlich `exp` und `e`).
- **Typische Fehler:** Für jeden Fehlerheft-Eintrag wird ohne KI geschätzt, was für ein Fehler es war (`lib/fehlerarten.ts`).
  Mathe: Vorzeichen, Komma, Runden, Kehrwert, halb/doppelt. Sprachen: Akzente, Artikel, Endungen, Tippfehler,
  Verwechslung. Bei Foto und Schreibaufgabe sagt die KI die Art. Das Fehlerheft zeigt die häufigsten Arten mit einem
  Tipp und „Gezielt üben“, das ein Set nur zu dieser Fehlerart baut.
- **Matura-Training** (`/uebungen/matura`, `lib/matura.ts`): Schüler:innen wählen Fach und Teil.
  - Mathematik AHS: Teil 1 nach Inhaltsbereich (AG, FA, AN, WS) oder Teil 2.
  - Angewandte Mathematik (BHS): Teil A oder B.
  - Deutsch: Schreibaufgaben oder Textsorten-Wissen.
  - Englisch, Spanisch, Französisch, Italienisch mit Niveau A2–B2: Lesen, Sprachverwendung, Schreiben.
  - Latein, sowie die mündliche Matura für jedes Fach mit freiem Themenbereich.

  Die KI baut ein Set im Matura-Format (`uebungsset.fokus = "matura:…"`). Sie bildet die Formate nach, z. B. 1 aus 6
  als Quiz, 2 aus 5 als Richtig/Falsch, Kontextaufgaben mit Teilaufgaben und Schreibaufgaben mit Matura-Kriterien.
  Sie schreibt keine echten Aufgaben ab. Für den Prüfungsmodus wird eine Zeit vorgeschlagen, und es gibt einen Link
  zu matura.gv.at.
- **Echte Matura-Aufgaben einbauen:** Lehrkräfte laden die offiziellen PDFs (Aufgaben und Lösungen) als Material hoch und
  wählen beim Seitenbau die Vorlage „Offizielle Matura-Aufgaben übernehmen“. Die KI übernimmt die Aufgaben
  originalgetreu als interaktive Bausteine mit der offiziellen Lösung und vermerkt Termin und Quelle. Die zweite
  Vorlage „Matura-Training (neue Aufgaben)“ baut neue Aufgaben im Matura-Format zum eigenen Stoff. Prepped liefert
  selbst keine offiziellen Aufgaben mit. Bei Sprachen und Deutsch stammen Lesetexte oft von Dritten (Zeitungen,
  Bücher) und haben eigene Rechte.
- **Probe-Schularbeit aus den eigenen Fehlern:** Im Fehlerheft das Fach wählen. Die KI baut aus den offenen Fehlern und
  dem Stoff neue, ähnliche Aufgaben (Spalte `uebungsset.fokus`), am besten im Prüfungsmodus.
- **Fehler-Training** (Schalter `fehler_training`, Beta; `lib/fehler-training.ts`, `/uebungen/fehlerheft/training`):
  Das Fehlerheft wiederholt nach Leitner – ohne KI, für alle (auch unter 14).
  - Neue Einträge sind sofort fällig (Stufe 0). Richtig geübt: Stufe +1, wieder fällig nach 1, 3, 7 bzw. 14 Tagen
    (ab Mitternacht in Wien). Richtig auf Stufe 4 = gelernt (erledigt). Falsch: Stufe 0, morgen wieder; der Eintrag
    bekommt die neue Antwort und zählt mit (`wie_oft`), es entsteht kein zweiter. Spalten in `fehlerheft`: `stufe`,
    `faellig_am`, `richtig_serie`, `geuebt_am`. Wird dieselbe Aufgabe in einem Set wieder falsch, fängt sie bei Stufe 0 an.
  - Im Fehlerheft ersetzt die Karte „Heute dran: N Fehler“ (mit „Diese Woche gelernt“) das „Alle üben“; jeder Eintrag
    zeigt seine Stufe (z. B. 2/4) und wann er wieder dran ist. „Training starten“ zeigt die fälligen Fehler nacheinander
    („3 von 8“, Rechenaufgaben mit neuen Zahlen), am Ende eine Zusammenfassung (gelernt, eine Stufe weiter, morgen wieder).
    Auf der Startseite der Schüler:innen steht in „Üben“ eine kleine Zeile, wenn heute etwas dran ist.
  - Mit KI: „Ähnliche Aufgaben üben“ (offene/fällige Fehler eines Fachs, gruppiert nach Thema und Fehlerart) bzw.
    „3 ähnliche Aufgaben“ je Eintrag. Die KI baut neue Aufgaben mit derselben Falle als Übungsset
    (`uebungsset.fokus = "fehlertraining"` bzw. `"fehlertraining:<id>"`), gebaut und geprüft wie jedes Set (Budget, Plus
    „eigene Übungen“). Kinderschutz streng (`kiSperreStreng`): ohne „mindestens 14“ bzw. Eltern-OK zeigt der Knopf einen
    Hinweis, das Wiederholen geht weiter. Schalter aus = Fehlerheft wie vorher.
- **„Heute“ arbeitet mit dir** (nur Schüler:innen, nicht beim „Als Nutzer ansehen“; `app/heute-interaktiv-laden.tsx`,
  `app/HeuteInteraktiv.tsx`, Texte `app/heute-interaktiv-texte.ts`, Test p185 und `tests/einheit/heute-interaktiv.ts`).
  Höchstens EIN ungefragter Hinweis zusätzlich zur Begrüßung: zuerst „Lernplan angepasst“, sonst die Kurz-Revanche;
  während der Einführungs-Tour keiner.
  - **Heute weiß, was gestern war** (Schalter `heute_gestern`; `lib/heute-gestern.ts` Regeln, `lib/heute-gestern-daten.ts`):
    statt der festen Zeile unter dem Gruß eine Zeile zum letzten Lernen der letzten 30 Tage (Prüfungsmodus-Ergebnis mit
    offenen Fehlern, offene Fehler einer Übung, zuletzt gelesene Seite, Lernplan von heute) mit Knopf genau dorthin.
    Ohne KI, mehrere Satz-Varianten (je Person und Tag fest). Ergebnis-Zahlen erst ab 50 %, nie „x Tage nicht gelernt“;
    nach 3+ Tagen „Schön, dass du wieder da bist – zuletzt am Montag …“. Nichts da: alte Zeile.
  - **Kurz-Revanche** (Schalter `fehler_revanche`; `revancheLesen` in `lib/fehler-training.ts`): ein fälliger Fehler (nur
    Übungsarten, die sich selbst auswerten) zum direkt Lösen auf „Heute“ – frühestens am Tag nach dem Eintragen,
    höchstens eine pro Tag, „Später“ blendet sie für heute aus (Cookie `revanche_weg`). Gleiche Leitner-Stufen und
    Spalten wie das Fehler-Training, auch wenn dessen Schalter aus ist; gelernt = Abhak-Moment. Ersetzt dort die Zeile
    „Heute dran: n Fehler“ (Link „Alle n im Training“).
  - **Lernplan passt sich an** (Schalter `plan_anpassen`, braucht `tagesziel`; `verpassteVerteilen` in
    `lib/dranbleiben-rechnen.ts`, `planAnpassen` in `lib/dranbleiben.ts`): Ausgelassene Lerntage (vor heute, nicht
    abgehakt) geben ihre Themen an die nächsten Tage ab heute ab (zuerst die leersten; der Wiederholungstag nur, wenn
    nichts anderes bleibt). Läuft am Server beim Anzeigen von Heute und Dranbleiben, idempotent (der ausgelassene Tag ist
    danach leer, „verschoben auf Mi“). Hinweis „Kein Stress, ich hab's auf Mi und Do verteilt“ (knapp: ehrlicher Satz
    mit Vorschlag) mit kurzer Animation (nicht bei reduzierter Bewegung), „Rückgängig“ (Tage wie vorher, werden nicht
    wieder verteilt) und „Passt“. Gespeichert in `dranbleiben.lernplaene` (`anpassung`, `behalten`), keine neue Tabelle.

- **Prepped arbeitet mit dir beim Üben** (drei Schalter, Beta; `components/ueben/`, Regeln ohne KI in
  `lib/naechster-schritt.ts`, Daten in `lib/naechster-schritt-server.ts`). Nie im Prüfungsmodus (Übungsset-Prüfung,
  Probeschularbeit, Probe-Matura). Jeder Schalter aus = wie vorher.
  - **Feld meldet sich sofort** (`feld_sofort`): Lücken (Lückentext), Ergebnisfelder (Rechnen, Mathe-Variante) und das
    Feld beim „Selbst probieren“ im Rechenweg färben sich beim Verlassen leise grün oder bekommen einen orangen Rand mit
    „nochmal schauen“ – nur wenn etwas drinsteht, ohne die Lösung zu zeigen. Geprüft wird mit derselben Logik wie beim
    „Prüfen“. Weitertippen nimmt die Markierung weg; nach „Prüfen“ zählt nur noch die normale Auswertung mit
    „Warum falsch?“ (kein doppelter Hinweis). `app/layout.tsx` setzt dafür `<html data-feld-sofort>`.
  - **Ergebnis mit nächstem Schritt** (`naechster_schritt`): Ergebniskarten zeigen genau einen Vorschlag mit Knopf –
    Übungsset (Übungs- und Prüfungsmodus), Quiz auf der Lernseite, Fehler-Training, Probeschularbeit. Alles richtig →
    „Nächstes Thema: …“ (zuerst ein Thema, das laut Wissenslandkarte darauf aufbaut, sonst das nächste in der
    Reihenfolge des Fachs; im Fehler-Training: ein neues Übungsset). Knapp (1 Fehler oder ab 85 %) → „Nochmal mit neuen
    Zahlen“ (Übungsset: andere Zufallszahlen beim Rechnen; Probeschularbeit: eine neue). Sonst → „2 Fehler sind im
    Fehlerheft – in 5 Min. wiederholen“ (Fehler-Training, wenn an; sonst Fehlerheft; 2,5 Minuten je Fehler, 5–20).
    Im Übungsmodus eines Sets erscheint dafür eine kleine Ergebniskarte, sobald alle auswertbaren Bausteine geprüft sind.
  - **Vorher schätzen, nachher staunen** (`selbst_einschaetzen`): Vor einem Übungsset (Übungsmodus) optional
    😬 / 🙂 / 😎 – ein Tipp, „Überspringen“ geht immer. Die Ergebniskarte vergleicht („Du warst unsicher und hast 7 von 8 –
    du kannst mehr, als du denkst“ / „…, aber 3 von 8 – schau dir die Fehler an“). Gemerkt wird je Set nur im Browser
    (`localStorage`), nichts am Server.
- **Budget:** *Admin → KI → Monatsbudget pro Schüler:in* (Standard 1 $, 0 = aus) gilt für Übungssets und Podcasts.
- **Podcasts:** Auf jeder Themenseite „🎧 Podcast erstellen“: Die KI schreibt ein Gespräch (Lehrerin und Schüler) aus dem
  Stoff, ElevenLabs spricht es. Einmal pro Thema, dann für alle mit Zugang. Player mit Tempo, Kapiteln, ±15 s, Mitlesen und
  Steuerung am Sperrbildschirm. Lehrkräfte können ihn neu erzeugen oder löschen.
  - **Einrichten:** *Admin → KI → Podcasts*: ElevenLabs-API-Key (elevenlabs.io → API Keys) eintragen, „Stimmen laden“,
    Stimme A und B wählen, Modell und Preis pro 1000 Zeichen laut Tarif, einschalten. Ein Podcast hat etwa 5000–7000 Zeichen.
  - An ElevenLabs geht nur der Skript-Text, keine Namen oder Daten von Schüler:innen.
  - **Natürliche Stimme:** Standard ist **Eleven v4** (Eleven v3 geht auch). Damit wird das ganze Gespräch über die
    Text-to-Dialogue-Schnittstelle in Stücken bis 1900 Zeichen gesprochen. Die Stücke hängen über `previous_request_ids`
    zusammen, und die Zeitmarken für die Kapitel kommen direkt von ElevenLabs. Die KI setzt sparsam Audio-Tags wie `[laughs]`
    oder `[curious]`. Gesprochen werden sie, beim Mitlesen sind sie ausgeblendet. **Ausdruck** (lebendig, natürlich, ruhig)
    stellt die Stabilität ein. **▶ Probe anhören** spielt ein kurzes Gespräch mit den aktuellen Einstellungen, bevor du speicherst.
    Ältere Modelle (Multilingual v2, Flash v2.5) sprechen weiter Zeile für Zeile.
- **Hörfassung einer Lernseite:** Eine Stimme liest die Seite in eigenen Worten vor, gegliedert nach den Abschnitten und mit
  Fragen zum Nachdenken am Ende. Lehrkräfte erstellen sie im Editor der Seite und hören sie dort schon vor der Freigabe an.
  Schüler:innen hören sie oben auf der Lernseite, sobald die Seite sichtbar ist. Die Kosten werden als „Hörfassung“ gezählt.
- **Gleich dazu erstellen:** Beim KI-Seitenbau (Stoff-Zusammenfassung oder eigener Auftrag) kann man zusätzlich anhaken:
  Lernkarten, Übungen, Hörfassung, Podcast fürs Thema. Danach läuft alles automatisch nacheinander, aus demselben Material
  und mit Bezug zur neuen Seite. Vor jedem Schritt wird das KI-Budget geprüft, und alle neuen Seiten bleiben Entwürfe.

## Wissenslandkarte (Schalter `wissenslandkarte`)

- **Was:** Die Themen eines Fachs als Netz (`/wissenslandkarte`, `/wissenslandkarte/<fach>`). Pfeile zeigen, was vorher
  sitzen sollte; jedes Thema färbt sich nach dem eigenen Stand: neu (grau), angeschaut (blau), geübt (gold), sitzt (grün),
  dazu ein oranger Punkt bei offenen Fehlern im Fehlerheft. Oben steht „Als Nächstes sinnvoll“: das erste Thema, dessen
  Voraussetzungen sitzen und das selbst noch nicht sitzt (angefangene vor ganz neuen).
- **Einstieg:** Link auf der Fachseite (neben dem Tutor) und Kachel unter *Üben*. Es zählen nur Themen, die man sehen darf
  (wie auf der Fachseite, ohne Nachschlage-Seiten), und nur Pfeile zwischen solchen Themen.
- **Stand 0–100** (`lib/wissenslandkarte.ts`, nur aus vorhandenen Daten, alle mit RLS): Seitenaufrufe (höchstens 20),
  Üben (beste Quote im Prüfungsmodus × 55, oder aus dem Fehlerheft: 10 + 25 × Anteil erledigter Einträge), „Erklär's mir
  zurück“ (beste Abdeckung × 0,35), minus 5 je offenem Fehler (höchstens 15). „Sitzt“ ab 70 ohne offene Fehler.
  Richtige Antworten auf Lernseiten werden nicht gespeichert – dort zählt nur, was im Fehlerheft war.
- **Darstellung:** SVG, Schichten nach Voraussetzungen (längster Weg; `lib/wissenslandkarte-netz.ts`), am Desktop links → rechts,
  am Handy oben → unten. Antippen öffnet das Seitenblatt (am Handy von unten): Stand, „Das brauchst du vorher“, „Baut darauf auf“,
  Links zum Thema, Üben, „Erklär's mir zurück“ (nur mit Schalter `erklaer_zurueck`) und Fehlerheft. Ohne Voraussetzungen:
  ruhiges Raster mit Hinweis.
- **Bearbeiten** (Admin und Lehrkräfte; je Pfeil gilt dieselbe Rechteprüfung wie im Baukasten: wer das Thema bearbeiten darf,
  legt fest, was es braucht): Voraussetzung hinzufügen/entfernen, Kreise werden abgelehnt. **KI-Vorschlag** (nur Lehrkräfte/Admin):
  die KI liest Titel und Beschreibungen und schlägt Pfeile vor (gestrichelt), einzeln oder alle übernehmen (`herkunft = "ki"`).
  Kosten wie beim Seitenbau (`ki_nutzung`, Zweck `wissenslandkarte`, Monatsbudget). Änderungen stehen im Protokoll (Bereich Stoff).
- Tabelle `thema_voraussetzung` (Migration 0073). Test: `tests/e2e/p164.js`.

## System (Kommandozentrale)

*Admin → Einstellungen → Zustand & Backup* (`/admin/system`):

- **Zustand auf einen Blick:** Datenbank, E-Mail, KI, Takt, Speicherplatz, Server-Pflege (Version, letztes Update),
  Backup – grün/gelb/rot. Probleme erscheinen auch unter *Admin → Übersicht → Zu tun*.
- **Funktionstest:** Datenbank, Migrationen, Upload-Ordner, Lerninhalte, Mailserver (Anmeldung), KI-Schlüssel,
  Takt, Backups – ohne etwas zu verschicken oder zu bezahlen.
- **Backups:** letztes Backup, Größe, „Backup jetzt machen“ (der Server erledigt es innerhalb von 2 Minuten),
  Datenbank-Sicherung herunterladen und Backup per SSH auf einen zweiten Server (siehe [Backup](betrieb.md#backup-und-wiederherstellen)).
- **KI-Kosten** pro Monat (Seiten bauen/ändern, Übungssets, Podcasts und Hörfassungen, Termine, Tutor geschätzt) und pro Person.
- **Monatsbericht:** Am Monatsersten (ab 7 Uhr) kommt eine Mail an die Adresse unter *Admin → E-Mail → Benachrichtigungen*.
  Sie enthält aktive Personen, neue Accounts und Kurse, neue Lernseiten, Podcasts, KI-Kosten nach Zweck (mit Vormonat),
  Warnungen und Fehler aus dem Protokoll, nicht zustellbare Mails und den Backup-Stand. Nur Zahlen, keine Namen.
  Ein- und ausschalten sowie „Letzten Monat jetzt schicken“ unter *Admin → E-Mail → Monatsbericht*.
- **Leistung:** Dauer typischer Abfragen, größte Tabellen. Lerninhalte aus `inhalte/` werden im Betrieb im
  Speicher gehalten (ändern sich ja nur mit einem Deploy).
- **Hinweis-Banner** für alle (Info/Warnung, optional mit Enddatum).
- **Als Nutzer ansehen:** *Admin → Personen → 👁 Ansehen* – Prepped so sehen wie eine Lehrkraft oder ein Schüler.
  Nur lesen (alles Ändernde ist gesperrt), endet nach 30 Minuten oder mit „Zurück zum Admin“, steht im Protokoll.

Was nur der Server selbst weiß (Version, Festplatte, RAM, Backups), meldet `scripts/server-pflege.sh` alle 2 Minuten
– es läuft mit dem automatischen Update mit.

*Admin → Einstellungen → Hintergrund* (`/admin/jobs`): die Warteschlange für Transkripte, PDF-Aufbereitung,
KI-Seitenbau, Mitschriften und Podcasts (`lib/jobs.ts`, Tabelle `job`). Sie steht in der Datenbank und übersteht
Neustarts: Ein laufender Job verlängert jede Minute seine Sperre; nach einem Absturz läuft sie aus und der Job startet
wieder (höchstens 3 Versuche). Ist die KI oder ElevenLabs kurz überlastet (429/5xx, Netz weg), wird nach 1, 5 und 15
Minuten nochmal versucht. Je Art laufen höchstens ein bis zwei gleichzeitig, insgesamt vier. Gescheiterte lassen sich
dort „Nochmal“ starten, wartende abbrechen. Abgearbeitet wird im App-Prozess – sofort nach dem Einreihen und alle
15 Sekunden über den Takt.

*Admin → Einstellungen → Überwachung* (`/admin/ueberwachung`):

- **Verläufe** (6 Stunden bis 30 Tage): Anfragen je Minute, Fehlerquote, Antwortzeit (95 %), Antwortzeit von KI und
  anderen Diensten, freier Arbeitsspeicher, freie Festplatte, Server-Last. Gemessen im Server selbst
  (`messen-node.ts`, `lib/messung.ts`) – nur Zeiten und Seitengruppen wie `/admin/…`, keine Personen, IPs oder
  Inhalte. Minuten bleiben 2 Tage, danach Stunden für 60 Tage (Tabelle `messwert`).
- **Langsamste Seiten** und **andere Dienste** (KI, ElevenLabs …) mit Schnitt, 95 % und längster Zeit.
- **Langsame Datenbank-Abfragen** (`pg_stat_statements`; die Datenbank lädt es seit dieser Version mit).
- **Alarme** mit einstellbaren Schwellen: Festplatte fast voll, Arbeitsspeicher knapp, viele Fehler, Seite langsam,
  Backup zu alt, Wiederherstellungstest gescheitert, Server-Pflege meldet sich nicht, Hintergrund-Arbeit scheitert.
  Alle 5 Minuten geprüft (oder „Jetzt prüfen“); Mail an die Admin-Adresse (Ereignis „Server-Alarm“ unter
  *Admin → E-Mail*) – einmal, nach 24 Stunden wieder, und eine Entwarnung.
- **Von außen prüfen:** `https://DEINE-DOMAIN/api/gesund` antwortet „ok“, solange App und Datenbank laufen – für einen
  Uptime-Monitor, falls der ganze Server ausfällt.

## Termine und Erinnerungen

- *Unterricht → Termine* (`/unterricht/termine`): alle kommenden Prüfungen der eigenen Kurse mit dem Stand des Stoffs.
- **Schularbeitsplan einlesen:** Foto, PDF (z. B. Export aus WebUntis), Excel oder Text hochladen → die KI liest die
  Termine aus → Vorschau mit Kurs-Vorschlag (Klasse + Fach, auch Kürzel wie „M“, „E“, „GSK“) → übernehmen.
  Schon eingetragene Termine werden erkannt. Zählt zum KI-Budget der Lehrkraft.
- **Erinnerungen per Mail** (zwischen 7 und 20 Uhr, jede nur einmal):
  - Schüler: 7, 3 und 1 Tag vor einer Prüfung ihres Kurses, mit dem Stoff
  - Schüler: 1 Tag vor dem Ende einer Abgabefrist, wenn noch nicht genug abgehakt ist
  - Lehrkräfte: 14 und 7 Tage vor einer Prüfung, mit dem Stand des Stoffs („Stoff fehlt“ bzw. „bereit“)
  - Admin: 14 und 7 Tage vorher, wenn zu einer Prüfung noch Stoff oder Seiten fehlen
- Ein- und ausschalten: *Admin → Einstellungen → E-Mail → Erinnerungen* (dort auch „Fällige jetzt verschicken“).
  Jede Person kann sie unter *Mein Konto → Benachrichtigungen* abbestellen.
- Ein Takt im Server (`instrumentation.ts` → `/api/zeitplan`) prüft alle 5 Minuten – auch wenn niemand die Seite benutzt.

## Einladungslinks

*Admin → Einladungen*: Link erstellen (als Lehrkraft oder Schüler:in, optional gleich in eine Klasse, gültig 1–90 Tage,
für 1 Person oder mehrere). Wer den Link öffnet, registriert sich **ohne Klassen-Code** und bekommt die Rolle sofort.
Mit E-Mail-Adresse geht der Link gleich per Mail raus. Links lassen sich widerrufen; abgelaufene werden nach 30 Tagen gelöscht.

*Unterricht → Einladungen*: Lehrkräfte laden nur Schüler:innen in eigene Klassen ein; Lehrkraft-Einladungen erstellt nur
der Admin (Audit K3/SEC-02; ältere Lehrkraft-Links von Lehrkräften gelten nicht mehr). In der Klasse findet die
Schüler-Suche einer Lehrkraft nur Personen aus ihren Klassen/Kursen und von Schulen, an denen sie als Lehrkraft bestätigt
ist (Schul-Installation: alle). Wer schon ein Konto hat, kommt nicht direkt in die Klasse: die Person bekommt eine
Einladung (1 Nutzung, 14 Tage) per Mail und nimmt sie selbst an, oder tritt mit dem Klassen-Code bei. Neue Schülerkonten
legt die Lehrkraft weiter direkt an.

## Aktives Feedback (kurze Fragen)

Schalter „umfragen“ (*Admin → Personen → Tester & Schalter*). Kleine Karte „Wie war das?“ (🙁 😐 🙂, danach Chips und ein
freiwilliger Satz) nach Übung, Abgabe, Lernkarten-Runde, Probeschularbeit, KI-Freigabe (Lehrkraft) und Tour; 👍/👎 unter
jeder Tutor-Antwort; einmal nach 14 Tagen „Würdest du Prepped weiterempfehlen?“ (0–10). Stellen und Fragen:
`lib/umfragen-stellen.ts`, Regeln: `lib/umfragen.ts`.

- **Nicht nerven:** höchstens 1 Frage am Tag, 3 pro Woche, dieselbe Stelle erst nach ihrer Pause; weggeklickt → 30 Tage
  Ruhe, zweimal weggeklickt → dort aus. Unter 14 kein Textfeld. Nie in der Demo oder beim „Ansehen als“.
- **Mein Konto → Benachrichtigungen → Kurze Fragen:** „Keine kurzen Fragen mehr zeigen“ (die Tutor-Daumen bleiben).
- **Admin → Postfach → Umfragen** (`/admin/umfragen`): je Stelle Anzahl, Anteile 🙂/😐/🙁 bzw. 👍, NPS beim
  Weiterempfehlen, häufigste Gründe und ein Verlauf; Filter Zeitraum (7/30/90 Tage), Schule, Rolle, Fach. Dazu die
  schlechtesten Übungen, die letzten 👎 beim Tutor (ohne Gesprächsinhalt) und die neuesten Antworten mit Text
  (Text landet zusätzlich im Feedback-Postfach). Jede Stelle lässt sich dort einzeln abschalten.
- Im „Meine Daten“-Export enthalten; beim Löschen des Kontos bleibt nur die Antwort ohne Person und ohne Text.

## Weitere Funktionen

- **Schalter für neue Funktionen** (`lib/schalter.ts`, *Admin → Personen → Tester & Schalter*): Viele Funktionen
  lassen sich stufenweise freischalten: aus, nur Tester, eine Schule, alle (mit „Beta“-Abzeichen) oder dauerhaft
  für alle. Einige der folgenden Funktionen sind darum vielleicht nicht für alle sichtbar.
- **Pläne Gratis und Plus** (`lib/plaene.ts`, *Admin → Pläne*): Plus gibt es über Einlösecodes (*Mein Konto → Plan & Codes*)
  oder eine Zuweisung durch den Admin, einen Zahlungsanbieter gibt es noch nicht (`lib/zahlung.ts`). In der
  **Startphase** ist alles aus Plus frei, die KI-Limits gelten trotzdem.
- **Challenges** (Schalter „challenges“, `lib/challenges.ts`): Eine Gruppe macht einen Probetest bis zu einem Datum
  gemeinsam, mit Rangliste (nur wer mitmacht, keine Preise).
- **Probeschularbeit** (Schalter „probeschularbeit“, `/uebungen/probeschularbeit`): Die KI stellt aus Fach und Themen
  (oder einer Prüfung) eine Schularbeit mit Uhr zusammen; Punkte und Note nach dem Notenschlüssel, Falsches kommt ins Fehlerheft.
- **Erklär's mir zurück** (Schalter „erklaer_zurueck“, `/uebungen/erklaeren`, `lib/erklaer-zurueck.ts`): Feynman-Methode.
  Man erklärt ein Thema in eigenen Worten (mindestens 40 Wörter, Wortzähler; Diktieren, wenn die Spracheingabe des
  Tutors geht), die KI vergleicht nur mit dem Lernstoff des Themas und zeigt Abdeckung in Prozent, „Das sitzt“ (grün),
  „Da fehlt noch was“ (orange, je Lücke „Mit dem Tutor klären“ → `/tutor?frage=…`) und „Das stimmt so nicht“ (rot) plus
  eine Nachfrage; die Antwort darauf ist die zweite Runde mit neuer Abdeckung. Verlauf je Thema, eigene Versuche löschbar.
  Einstieg auf der Themenseite und unter Üben. Zählt je Runde als eine Tutor-Frage; KI erst ab 14 oder mit Eltern-OK
  (`kiSperreStreng`). Gespeichert in `erklaer_versuch` (Text nach 6 Monaten weg, Prozent bleiben; in „Meine Daten“).
- **Probe-Matura** (Schalter „probe_matura“, `/uebungen/probe-matura`, `lib/probe-matura.ts`): eine Erweiterung der
  Probeschularbeit (gleiche Tabelle mit `art = 'matura'` und `matura_fach`). Matura-Fach aus dem Matura-Training wählen,
  „ganze Matura“ (offizielle Dauer, z. B. Mathematik AHS 270 Minuten) oder „kurze Probe“ (90 Minuten, Aufgaben anteilig),
  optional Bereich/Niveau/Thema. Die KI baut jeden Teil (Teil 1, Teil 2 …) neu in den Matura-Formaten. Beim Schreiben:
  Uhr, Reiter je Teil, Pause (Pausenzeit zählt nicht, Hinweis „bei der echten Matura gibt es keine Pause“), Antworten werden
  laufend gespeichert (Neuladen verliert nichts). Benotet wird nach dem Beurteilungsschlüssel der SRDP (`BEURTEILUNG`, mit
  Quelle und Stand): Mathematik AHS 24 + 12 Punkte (Teil 2 mit Best-of), Grenzen 32/27/22/17 von 36; Angewandte
  Mathematik BHS 37/31/25/20 von 42; für Sprachen, Deutsch und Latein ein als „Schätzung“ markierter Prozent-Schlüssel.
  Die Prepped-Punkte je Teil werden anteilig auf die Matura-Punkte umgerechnet (bei der kurzen Probe hochgerechnet).
  Ergebnis mit Begründung, Grundkompetenzen/Bereichen mit verlorenen Punkten, Fehlerheft und „Nochmal mit neuen
  Aufgaben“. KI nur mit Einwilligung, ab 14 bzw. mit Eltern-OK (`kiSperreStreng`) und im Budget. Test: `p165`.
- **Notenrechner** (Schalter „notenrechner“, `/uebungen/notenrechner`): Noten pro Fach eintragen, Ziel wählen, Prepped
  rechnet mit. Gespeichert wird nur für die Person selbst.
- **Simulationen zum Ausprobieren** (Schalter „simulationen“, `lib/simulationen.ts`, `components/bloecke/Simulation.tsx`):
  Baustein „Simulation“ für Lernseiten und die Galerie `/uebungen/simulationen` (nach Fach filterbar, ohne KI – auch
  unter 14). Feste Modelle im Code, keine freien Formeln: schiefer Wurf, Fadenpendel, Federpendel mit Dämpfung, freier
  Fall mit Luftwiderstand, schiefe Ebene mit Reibung, Ohmsches Gesetz (Reihe/parallel), exponentielles Wachstum/Zerfall,
  Zinseszins mit Sparrate, Kredit mit Annuität. Regler und Zahlenfeld je Parameter, der Graph und die Kennwerte
  (Wurfweite, Periode, Endkapital …) ändern sich sofort; „Kurve merken“ lässt die vorige Kurve blass stehen; kleine
  Animation mit Start/Stopp (startet von selbst nur ohne „Bewegung reduzieren“); optional eine Ablese-Frage mit „Prüfen“
  (nicht im Fehlerheft). Im Baukasten: Modell, Startwerte, Arbeitsauftrag und Frage (mit Beispiel-Frage je Modell).
  Beim KI-Seitenbau darf die KI höchstens eine Simulation mit einem der Modelle einsetzen. Schalter aus: der Baustein
  steht als kurzer Text da (Werte, Ergebnis, Frage mit Lösung), die Galerie ist weg.
- **Physik-Bausteine** (Paket C; Schalter „bewegung“, „kraefte“, „welle“ – je einer pro Baustein; `lib/physik.ts`,
  `components/bloecke/Physik.tsx`): frei im Baukasten einstellbar (Gruppe „Physik“), ohne KI nutzbar (auch unter 14),
  selbst als SVG gezeichnet. Die festen Modelle der Simulationen (Wurf, Pendel, Feder, freier Fall, schiefe Ebene als
  Graph) bleiben dort; Achsen, Zahlen, Regler und Animation kommen von dort.
  - **Bewegung**: oben fährt ein Auto (oder eine Kugel), darunter wachsen s-t- und v-t-Diagramm (optional a-t) mit.
    Abschnitte nacheinander (gleichförmig, beschleunigt, bremsen bis zum Stillstand, Stillstand), Startgeschwindigkeit;
    Abspielen/Stopp, „Schritt“, Zeitzeiger als Regler oder im Diagramm ziehen, Regler für v₀ und a, Werte (t, s, v in
    m/s und km/h, a). Ansicht „Diagramm deuten“: nur die fertigen Diagramme und die Frage.
  - **Kräfte und Pfeile**: Kraftpfeile an einem Körper – Spitze ziehen (Maus/Finger), mit Tab wählen und Pfeiltasten
    (↑/↓ Betrag, ←/→ Richtung) oder Zahlenfelder; Pfeile können „fest“ sein. Resultierende Kraft sofort,
    Kräftegleichgewicht wird erkannt, Zerlegung x/y (auf der Ebene entlang/senkrecht) zuschaltbar. Vorlagen: freier
    Körper, schiefe Ebene (Gewicht m·g zerlegt in Hangabtrieb/Normalanteil, Normalkraft, Haft-/Gleitreibung mit μ),
    zwei Seile (Seile zur Decke), Tisch.
  - **Schwingung und Welle**: y über x (laufende Welle) oder y über t; Regler Amplitude, Wellenlänge, Frequenz, Phase;
    zweite Welle zuschalten (Summe, konstruktiv/destruktiv/Auslöschung), entgegenlaufend als stehende Welle mit Knoten;
    Teilchen-Punkt geht auf und ab. Läuft von selbst nur ohne „Bewegung reduzieren“, sonst per Knopf; hohe Frequenzen
    in Zeitlupe.
  Alle drei haben die Frage zur Grafik wie Diagramm/Geometrie (Auswahl, Zahl mit Toleranz, offene Denkfrage). Beim
  KI-Seitenbau beschreibt die App der KI nur die eingeschalteten Bausteine; die KI liefert Zahlen, die App begrenzt sie
  (`physikSaeubern`) und zeichnet. Schalter aus: der Baustein steht als Text da (Werte, Ergebnis, Frage mit Lösung) und
  fehlt in der Palette.

- **Molekül** (Schalter „molekuel“, `lib/chemie/molekuel.ts`, `components/bloecke/Molekuel.tsx`): Baustein mit
  Strukturformel (Valenzstrich mit freien Elektronenpaaren oder Skelett, umschaltbar) und drehbarem 3D-Kugel-Stab-Modell
  – beides selbst als SVG gezeichnet, ohne fremde Programme. Drehen mit Maus/Finger, Pfeiltasten oder Knöpfen, + / −
  zoomt, „Drehen lassen“ nur auf Knopfdruck. Beschreibung: Vorlage (Wasser, CO₂, Methan, Ammoniak, Ammonium, O₂, N₂, HCl,
  Ethen, Ethin, Methanol, Ethanol, Aceton, Essigsäure, Glucose als Ring, Benzol, Glycin, Harnstoff) oder eigene Atome
  („C, C, O“, Ladung „N+“, optional 3D-Koordinaten) und Bindungen („1-2, 2=3, 3#4“); fehlender Wasserstoff wird ergänzt,
  ohne Koordinaten ordnet Prepped die Atome selbst an (Abstände aus Kovalenzradien, Winkel nach VSEPR). Funktionelle
  Gruppen (Hydroxy, Carboxy, Carbonyl/Aldehyd/Keton, Amino, Ester, Ether, Amid, Halogen) erkennt Prepped selbst, markiert
  sie und erklärt sie beim Antippen; Frage „Finde die …-Gruppe“. Die Summenformel wird gegen die Atome geprüft (Hinweis im
  Baukasten). Elementfarben CPK. Schalter aus: Name, Summenformel und Gruppen als Text.
- **Reaktionsgleichung ausgleichen** (Schalter „reaktionsgleichung“, `lib/chemie/formel.ts`, `lib/chemie/ausgleichen.ts`,
  `components/bloecke/Reaktionsgleichung.tsx`): Formeln links/rechts (Fe2O3, Ca(OH)2, CuSO4·5H2O, Ionen wie SO4^2-, Fe3+,
  Elektronen e-, Zustände (s)/(l)/(g)/(aq)). Die Schüler:innen ändern die Zahlen mit − / + oder tippen sie ein; eine
  Tabelle zählt die Atome je Element links und rechts (grün/rot), bei Ionen auch die Ladung. Ausgeglichen mit den kleinsten
  ganzen Zahlen → grün mit Abhak-Moment; ausgeglichen, aber kürzbar → Hinweis. „Tipp“ nennt das nächste unausgeglichene
  Element (wie im Unterricht: H und O zuletzt), danach „Lösung zeigen“. Prepped rechnet selbst (Formel-Parser und exakte
  Gauß-Elimination mit Brüchen): Baukasten und KI-Seitenbau zeigen die Lösung bzw. melden „unlösbar“ oder „mehrdeutig“;
  die KI darf nur eindeutig ausgleichbare Gleichungen einsetzen. Schalter aus: Gleichung mit Lösung als Text.
  Beide Chemie-Bausteine brauchen keine KI und sind auch unter 14 nutzbar. Einheitentest: `tests/einheit/chemie.ts`.
- **Code ausführen** (Schalter „code_feld“, `lib/code/baustein.ts`, `lib/code/sandbox.ts`, `lib/code/ausfuehren.ts`,
  `components/bloecke/CodeFeld.tsx`): Programmieraufgabe in Python oder JavaScript mit Startcode, Musterlösung, Tests
  (Ausdruck `aufruf` + Ausdruck `erwartet`, sichtbar oder versteckt), bis zu 3 gestuften Tipps und Eingabezeilen für
  `input()`/`prompt()`. Der Code läuft **nur im Browser**: in einem unsichtbaren Rahmen `/api/code/sandbox` mit
  `sandbox="allow-scripts"` (keine eigene Herkunft, also kein Zugriff auf Seite, Cookies oder Speicher von Prepped) und
  eigener CSP (Netz nur zu `/api/code/pyodide/`), darin ein Web-Worker; Python über Pyodide (WebAssembly, MPL-2.0) aus
  `node_modules/pyodide`, vom eigenen Server statt von einem CDN. Zeitlimit 6 s pro Lauf (Endlosschleife), Ausgabe
  höchstens 20 000 Zeichen. „Prüfen“ führt vorher die Musterlösung aus und lässt Tests weg, an denen schon sie scheitert
  (falscher KI-Test). Fehlerzeile rot, Musterlösung erst nach 3 Prüf-Versuchen, „Tutor fragen“ (nur wenn die Lernseite
  den Tutor erlaubt) schickt Aufgabe, Code und offene Tests mit der Bitte um einen Hinweis. Der eigene Code bleibt im
  Browser gespeichert (localStorage). Prepped benotet nicht. Fach-Typ „Informatik & Technik“ (`lib/fach-typ.ts`) erkennt
  Informatik, SEW, POS, DBI, INSY, NVS, ITP … Code-Dateien (.py, .java, .sql …) gehen als Material (nur als Text, nie
  ausgeführt). Schalter aus: Aufgabe, Startcode, Tests und Musterlösung als Text. Browser-Test: `tests/e2e/p191.js`.
- **SQL-Übung** (Schalter „sql_uebung“, `lib/code/sql-baustein.ts`, `lib/code/sql-vergleich.ts`,
  `components/bloecke/SqlFeld.tsx`): Datenbank-Aufgabe (HTL/HAK: DBI, INSY …) mit Beispiel-Datenbank (CREATE TABLE +
  INSERT), Start-SQL, Musterlösung, optionaler Prüf-Abfrage und bis zu 3 gestuften Tipps. Das SQL läuft **nur im
  Browser**: PGlite (echtes PostgreSQL als WebAssembly, Apache-2.0, aus `node_modules/@electric-sql/pglite`, ausgeliefert
  über `/api/code/pglite/`) im selben abgeschotteten Rahmen wie das Code-Feld; jeder Lauf beginnt mit frischen
  Beispiel-Daten, Zeitlimit 6 s. Die Seite zeigt die Tabellen der Beispiel-Datenbank mit Spalten (Primär- und
  Fremdschlüssel, geladen, sobald der Baustein in Sicht kommt); Tippen zeigt die ersten 20 Zeilen. Ergebnisse als
  Tabellen (NULL grau), Fehler mit Zeile (im Editor markiert), Strg+Enter führt aus. „Prüfen“ vergleicht mit dem
  Ergebnis der Musterlösung – bei UPDATE/INSERT/DELETE-Aufgaben das Ergebnis der Prüf-Abfrage, die danach läuft.
  Spaltennamen zählen nicht, Zahlen normalisiert („2“ = „2.0“), ohne „Reihenfolge zählt“ als Menge; konkrete Hinweise:
  Spaltenanzahl, „3 statt 5 Zeilen“, fehlende und überzählige Zeilen (bis zu 3 Beispiele), „Reihenfolge stimmt nicht –
  fehlt ORDER BY?“. Musterlösung nach 3 Prüf-Versuchen oder wenn es stimmt; „Tutor fragen“ schickt Aufgabe, Tabellen,
  SQL und Fehler bzw. Hinweise. Baukasten: Gruppe „Informatik“, Vorlage Schul-Datenbank (klasse, schueler, note); die
  KI setzt den Baustein nur mit Schalter ein (Beispiel-Datenbank und Musterlösung Pflicht). Schalter aus: Aufgabe,
  Tabellen mit Spalten, Tipps und Musterlösung als Text. Tests: `tests/einheit/sql.ts`, `tests/e2e/p220.js`.
- **ER-Diagramm** (Schalter „er_diagramm“, `lib/code/er-baustein.ts`, `lib/code/er-vergleich.ts`,
  `components/bloecke/ErDiagramm.tsx`, Baukasten `lib/baukasten/er-felder.tsx`): Datenbank-Baustein für HTL/HAK.
  Lehrkraft oder KI beschreiben Entitäten (Attribute mit Datentyp, Primärschlüssel) und Beziehungen mit Kardinalität
  1:1, 1:n, n:m (optional mit Attributen, z. B. Note bei „belegt“). Prepped zeichnet das Diagramm selbst als SVG
  (Kästen mit Attributliste, Primärschlüssel unterstrichen, Rauten mit 1/n/m an den Linien wie im HTL-Unterricht;
  automatische Anordnung, im Baukasten optional eigene Positionen) und leitet das Relationenmodell ab
  (`Schueler(SchuelerID, …, #KlasseID)`): 1:n → Fremdschlüssel auf der n-Seite, 1:1 → Fremdschlüssel mit UNIQUE, n:m →
  Zwischentabelle (Name der Beziehung) mit zusammengesetztem Primärschlüssel; dazu CREATE TABLE (reservierte Namen in
  Anführungszeichen, Kreise über ALTER TABLE). Ansichten Diagramm / Relationenmodell / CREATE TABLE. Modus „tabellen“:
  die Schüler:innen schreiben CREATE TABLE selbst; „Prüfen“ legt die Tabellen in einer leeren Postgres-Datenbank
  **im Browser** an (PGlite im abgeschotteten Rahmen wie beim Code-Feld), liest Tabellen, Spalten, Primär-, Fremdschlüssel
  und UNIQUE aus `information_schema`/`pg_catalog` und meldet je Tabelle konkret, was fehlt („Fremdschlüssel
  „Schueler.KlasseID → Klasse“ fehlt“, „Primärschlüssel von „Belegt“ sollte (SchuelerID, FachID) sein“). Namen ohne
  Rücksicht auf Groß/klein, Umlaute (ü = ue) und Unterstriche; Datentypen nur grob (integer ≈ serial, text ≈ varchar,
  anderer Typ = Hinweis). Relationenmodell und CREATE TABLE erst nach dem Lösen, bis zu 3 Tipps, Lösung nach 3
  Prüf-Versuchen, „Tutor fragen“. Das SQL bleibt im Browser (localStorage). KI-Seitenbau nur mit Schalter. Schalter aus:
  Entitäten, Beziehungen, Relationenmodell und CREATE TABLE als Text. Tests: `tests/einheit/er.ts`, `tests/e2e/p221.js`.

- **Karte mit Orten** (Schalter „karte“, `lib/karte.ts`, `components/bloecke/Karte.tsx`, Doku `docs/karten.md`):
  Lernseiten-Baustein mit Orten (Ort, Koordinaten, Titel, Erklärung, optional Jahr). Modi zum Umschalten: „Erkunden“
  (Marker antippen → Erklärung; optional Zeitregler, der Orte nach Jahr einblendet), „Aufdecken“ (Orte nacheinander,
  nach Jahr sortiert) und „Setz den Pin“ (Ort gesucht, Tippen auf die Karte oder Fadenkreuz mit Pfeiltasten + Enter;
  der Abstand in km wird mit Toleranz bewertet: richtig / knapp / daneben, danach stehen der richtige Ort und eine Linie
  da). Kartengrundlage: selbst gehostete PMTiles-Datei (`/api/karten/basis.pmtiles`, maplibre-gl nur auf Seiten mit
  Karte nachgeladen, Namensnennung „© OpenStreetMap“) oder ohne Datei eine eingebaute Umrisskarte (Natural Earth). Keine
  Anfragen an fremde Kartendienste. Ohne KI; der KI-Seitenbau darf eine Karte einsetzen, wenn der Schalter an ist.
  Schalter aus: Liste der Orte mit Koordinaten als Text.
- **Begriffsnetz** (Schalter „begriffsnetz“, `lib/begriffsnetz.ts`, `components/bloecke/Begriffsnetz.tsx`): Concept-Map
  mit Begriffen und beschrifteten Pfeilen („besteht aus“, „führt zu“). Anordnung automatisch (Schichten wie die
  Wissenslandkarte + einfache Kraftsimulation, immer gleich) oder im Baukasten selbst gezogen; am Handy hochkant.
  Übungsmodi: „Lücken-Begriffe“ (Begriffe aus der Ablage hineinziehen oder antippen + Lücke antippen, auch mit der
  Tastatur) und „Verbindung beschriften“ (Auswahl je Pfeil); Prüfen mit Rückmeldung je Lücke, „Lösung zeigen“,
  „Nochmal“. Optional Ablenker. Ohne KI; KI-Seitenbau nur mit Schalter. Schalter aus: „A – Verbindung → B“ als Liste.

- **Bild mit Antippstellen** (Schalter „bild_antippen“, `components/bloecke/BildAntippen.tsx`): Lernseiten-Baustein mit
  einem echten Bild (Upload aus dem Material oder freies Bild über die Bildsuche, mit Lizenzzeile und „Bild melden“) und
  Punkten bzw. Bereichen in Prozent-Koordinaten (passen bei jeder Größe). „Erkunden“: Punkt oder Listeneintrag antippen →
  Titel und Erklärung. „Üben“: „Tipp auf den Zellkern“ (Treffer im Bereich, mindestens Fingerbreite; nach zwei Fehlern
  wird die Stelle gezeigt; Ergebnis „x von n beim ersten Versuch“) oder Begriffe den Nummern zuordnen (antippen oder
  ziehen, Prüfen). Tastatur: alle Punkte sind Knöpfe (beim Antipp-Üben unsichtbar, bis sie den Fokus haben oder „Stellen
  zeigen“ an ist). Im Baukasten: Bild wählen, Punkte direkt aufs Bild klicken, ziehen (Maus/Finger) oder mit Pfeiltasten
  verschieben, Liste mit Titel, Erklärung, x/y und Bereich; Alt-Text ist Pflicht (Warnung im Feld und in der Vorschau).
  Der Baustein `beschriftung` (nummeriertes Schema ohne Bild, Schalter faecher_bausteine) bleibt daneben bestehen.
- **Bilder-Quiz** (Schalter „bilder_quiz“, `components/bloecke/BilderQuiz.tsx`): Fragen mit Bildern als Antworten
  („Welche Zelle ist pflanzlich?“, Antwort-Text erst nach dem Prüfen) oder einem Bild zur Frage mit Text-Antworten; eine
  Frage nach der anderen mit Prüfen, Erklärung und Ergebnis. Bilder aus dem Material oder der Bildsuche, Lizenzzeile je Bild,
  Alt-Text Pflicht im Baukasten. Beide Bausteine ohne KI, auch unter 14; nicht im Fehlerheft. KI-Seitenbau: nur mit
  Schalter `freie_bilder` – die KI setzt Bild-Wünsche (suche), der Server löst sie vor `kiBloeckeUebernehmen` auf
  (höchstens 6 zusätzlich zu den 3 Bildern); Antippstellen kommen von der KI immer ohne Koordinaten (sie sieht das Bild
  nicht) – bis die Lehrkraft die Punkte setzt, gibt es „Erkunden“ mit Liste. Ohne gefundenes Bild wird aus dem
  Antipp-Bild eine Merke-Liste, im Quiz fällt eine Frage ohne Antwort-Bild weg. Schalter aus: Bild mit nummerierter
  Liste bzw. Fragen mit Bildern und Lösung als Text.
- **Avatar und Mini-Profil** (Schalter „avatar“ und „mini_profil“): Statt eines Fotos ein Sticker aus Bausteinen;
  `/profil/<benutzername>` zeigt nur Leuten aus einer gemeinsamen Gruppe oder Klasse Avatar, Namen, Klasse, Schule
  und Lerntage (keine Noten, keine Ergebnisse).
- **Wow-Momente** (Schalter „wow_momente“, `components/wow`): kleine Animationen, etwa beim Abhaken. Wer das nicht mag,
  wählt unter *Mein Konto → Darstellung & Hilfe* bei „Bewegung“ „Ruhig“; ohne Wahl gilt die Einstellung des Geräts.
- **Schul-Installation** (`SCHUL_INSTALLATION` in der `.env`, `lib/schul-installation.ts`): eine eigene Installation
  mit eigener Datenbank nur für eine Schule. Login, Registrieren und Layout zeigen Logo, Name und Farbe der Schule,
  wer sich registriert, kommt gleich zu dieser Schule, und nichts davon landet in Suchmaschinen.
