# 08 · Produktglossar Prepped

Stand: 20.12.2026 · verbindlich für App, Website, Hilfe, Ratgeber, Mails · gehört zu `PREPPED_WRITING_GUIDELINES.md`

## Regeln für dieses Glossar

- Das Wort in Spalte 2 ist das einzige, das in Überschriften, Knöpfen, Menüs, Meldungen und auf der Website für dieses Konzept steht. Im Code dürfen andere Namen bleiben (z. B. Flag `probetest`, Tabelle `stapel`), im sichtbaren Text nicht.
- Rangfolge der Quellen: `chef/endentscheidung.md` 3.1 und `chef/regeln.md` Abschnitt 5 vor `chef/entscheidungen.jsonl` vor dem Glossar G1–G33 vom 16.12.2026 (`docs/product-audit/09-text-audit.md`). Wo G1–G33 widersprochen wird, steht das in der Begründung und gesammelt in Abschnitt 3.
- Rechtstexte und Einwilligungen (regeln.md S1) werden nicht automatisch angepasst. Neue Begriffe kommen dort nur über die Rechtsprüfung hinein.
- Quelle in Spalte 1: **A** = Alex’ Begriffsliste, **E** = Endentscheidung 3.1, **G…** = Glossar vom 16.12., **R** = regeln.md Abschnitt 5 oder entscheidungen.jsonl.

**Zählmethode (Spalte 4):** Vorkommen des Worts (mit Beugungsformen) in den deutschen Textzeilen von `korpus/1-oeffentlich.md` bis `korpus/9-mails.md`, 14 286 Zeilen. `KERN-fuer-rollen.md` ist ausgelassen, weil es Zeilen der anderen Dateien doppelt enthält. Englische Meldungen sind herausgefiltert. Gezählt per Regex (Wortgrenzen, Groß-/Kleinschreibung beachtet). Die Zahlen zeigen Häufungen, nicht Fehler: „Seite“, „Code“, „Thema“ stehen oft korrekt. Die ID in Klammern ist ein erstes Beispiel.

## 1. Glossar

### 1.1 Stoff, Hochladen, Lernseite

| Konzept | Begriff (verbindlich) | nicht mehr verwenden | heute gefunden | Begründung |
|---|---|---|---|---|
| Inhalt aus dem Unterricht, mit dem man lernt (A: Stoff, Lernmaterial, Lerninhalt · G1) | **Stoff** | Material, Lernstoff, Unterlagen, Lernmaterial, Lerninhalt (Rechtstexte ausgenommen) | Stoff 321 (2828) · Material 93 (3146) · Lernstoff 40 (10306) · Unterlagen 36 (3196) · Lerninhalte 2 (5147) · Lernmaterial 2 (4577) | Wort der Zielgruppe („Was kommt dran?“, „Stoffgebiet“), klare Mehrheit. „Material“ bleibt nur im Admin- und Code-Kontext. |
| Eine einzelne Datei oder ein Foto (A: Dokument · G2) | **Datei**, **Foto**; konkret „PDF“, „Word“ | Dokument, Unterlagen, Material | Foto 185 (2850) · Datei 145 (3768) · Dokument 5 (3188) | Konkret statt abstrakt. „Dokument“ ist Büro-Sprache. |
| Eigene Notizen aus dem Unterricht | **Mitschrift** (nur für genau das) | Mitschrift als Sammelbegriff für Stoff; „Mitschrift hochladen“ als Ortsname | Mitschrift 95 (3765) · „Mitschrift hochladen“ 9 (9744) | „Mitschrift hochladen“ meint heute an einer Stelle „Lernseite bauen“, an einer anderen „Datei an die Lehrkraft“ (09, P0-5). |
| Ein Hochlade-Vorgang, bis zu 10 Dateien (Gratis), wird zu einem Thema (A: Lernstapel · E · G3) | **Lernstapel**, nur in der App. Öffentlich und auf Plan-Karten: „3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“, Tabellenzeile „Hochladen pro Monat“ | Upload, Uploads, Stapel (allein), Hochlade-Stapel, Lernset | Lernstapel 18 (5422) · Stapel 14 (8740) · Upload(s) 17 (2090) · Hochlade-Stapel 1 (1043) · Lernset 0 | **G3 widersprochen:** „Upload“ ist Anglizismus, und „3 Uploads“ liest sich als 3 Dateien (regeln.md F2). Zahlen aus den Plan-Einstellungen (`drizzle/0047_plaene.sql:79`: Gratis 10, Plus 50 Dateien). |
| Menüpunkt und Seite zum Hochladen | **Hochladen** (Menü, Seitentitel); eigene Liste: **Mein Stoff** | „Lernseiten bauen“, „Unterlagen hochladen“, „Mitschrift hochladen“, „Stoff hochladen“ als Ortsname; „Dein Stoff“ als Menü | Hochladen 122 (2833) · Lernseiten bauen 12 (8704) · Stoff hochladen 20 (3767) · Mitschrift hochladen 9 · Unterlagen hochladen 6 · Dein Stoff 3 · Mein Stoff 2 | Ein Ort, ein Name (a3b-095, r2-Menüglossar). „Stoff hochladen“ bleibt als Handlung im Satz. |
| Was aus einem Lernstapel entsteht: Container für Lernseite, Lernkarten, Übungen (A: Thema, Kapitel · G4) | **Thema** | „Seite“ oder „Lernseiten“ als Oberbegriff; Kapitel und Lektion als Produktbegriff | Thema 198, Themen 115 (3263) · Kapitel 23 (5283, nur Beispieltexte „Kapitel 4“) · Lektion 9 (3789, Sprachfächer) | „Kapitel“ und „Lektion“ bleiben Wörter des Schulbuchs in Beispielen und Ratgebern, nie Name einer Prepped-Einheit. |
| Die Zusammenfassungsseite (A: Lernseite, Übungsseite · G5) | **Lernseite** | Zusammenfassung (als Name der Seite), „Seite“ allein als Produktname, Übungsseite, Lern-Seite | Lernseite(n) 233 (2820) · Zusammenfassung 39 (8750) · Übungsseite 0 · Lern-Seite 0 | Schon konsistent. „Übungsseite“ gibt es nicht und wird nicht eingeführt. |
| Karteikarten (G6) | **Lernkarten** | Karteikarten (außer Rechtstext 2510), Flashcards, „Karten“ allein in Überschriften | Lernkarten 158 (2820) · „Karten“ allein 39 (3427) · Flashcards 3 · Karteikarten 1 | Bleibt, ist konsistent. |
| Sichtbarkeit eigener Entwürfe | **Nicht geteilt** | „Nur für dich“ | „Nur für dich“ 5 (4494) | Sachlich falsch: Lehrkräfte im Fach und der Admin sehen den Stoff (4489). P0. |
| Ort für Dateien der Lehrkraft (A: Sammlung) | **Mediathek** (nur Lehrkraft-Bereich) | Sammlung | Mediathek 12 (7729) · Sammlung 1 (4611, Impressum) | „Sammlung“ ist kein Prepped-Begriff und wird nicht eingeführt. |

### 1.2 Üben und Prüfen

| Konzept | Begriff (verbindlich) | nicht mehr verwenden | heute gefunden | Begründung |
|---|---|---|---|---|
| Übungsaufgaben als Funktion (A: Übung · G7) | **Übungen** (Funktion, Plus) | KI-Übungen als Name, „Eigene Übungen mit KI“, Übungsseite | Übungen 129 (2820) · KI-Übungen 9 (3444) | „KI“ muss nicht im Namen stehen. „KI-Übungen“ nur dort, wo Plan-Tabellen sie von Übungen der Lehrkraft trennen müssen. |
| Ein erzeugtes Paket von Übungen, das man öffnet und löscht | **Übungsset** | „Set“ allein (außer als Rückbezug im selben Text), Lernset | Übungsset(s) 39 (7479) · Set allein 16 (7183) · Matura-Set 2 (7191) · Lernset 0 | **G7 geändert:** Die Entscheidung zu r2-uxwriter-110 nutzt „Übungsset löschen?“. Ein löschbares Objekt braucht einen Namen. „Matura-Set“: [prüfen], ob Übungsset oder Probematura gemeint ist. |
| Einzelne Aufgabe in Übung, Test oder Hausübung (A: Aufgabe, Übung) | **Aufgabe** | „Übung“ im Singular für eine einzelne Aufgabe | Aufgabe(n) 232 (2978) · Übung 17 (5305) | Trennung: „Übungen“ ist die Funktion, „Aufgabe“ das einzelne Stück. |
| Test zu einem Thema (A: Probetest · E) | **Thementest** | Probetest | Probetest 96 (2825) · Thementest 0 | Zwei Funktionen (`app/pruefungen/[id]/page.tsx:71–74` Test pro Thema, `:80–84` eigene Route). r5-lektor-019. |
| Ganze Schularbeit unter Prüfungsbedingungen, ungefähre Note (E · G8) | **Probeschularbeit** | Probe-Schularbeit, Probe-SA, Prüfungsmodus, Probetest | Probeschularbeit 30 (7004) · Probe-Schularbeit 21 (7506) · Prüfungsmodus 16 (7175) · Probe-SA 1 (7391) | **G8 präzisiert:** „Probetest“ wird nicht pauschal Probeschularbeit, sondern Thementest, wo ein Test pro Thema gemeint ist. Das Flag `probetest` sperrt die Probeschularbeit: Der Plan-Text sagt „Probeschularbeit“. |
| Matura-Übung (E · G9) | **Probematura**, Plural **Probematuren** | Probe-Matura, Probe-Maturen, Probe-Maturas | Probe-Matur* 19 (7160) · Probematura 0 | Zweigliedriges Kompositum, analog zu Probeschularbeit. |
| Termin, für den man lernt (A: Prüfung, Schularbeit · G10) | **Prüfung** als Oberbegriff; konkret **Schularbeit**, **Test**, **Mündliche Prüfung**, **Matura** | SWH, „Termin“ allein, Klausur (außer Matura-Klausur), SA (außer engen Kalenderzellen) | Prüfung(en) 227 (2828) · Schularbeit(en) 207 (2819) · Test(s) 75 (2855) · Termin 65 (2850) · Mündliche Prüfung 20 · SA 9 (2822) | Österreichisches Schulvokabular. „Prüfung eintragen“ (13×) bleibt. |
| Liste dessen, was drankommt, zum Abhaken (E · G11) | **Checkliste** | Prep-Liste, „Das kommt dran“ oder „Was kommt dran?“ als Bereichsname | Checkliste 65 (2819) · Prep-Liste 4 (10150) | Hauptwort auf Website und in der App. |
| Verteilung der Themen bis zur Prüfung (G12) | **Lernplan** | Dranbleiben | Lernplan 56 (3615) · Dranbleiben 4 (10277) | Menüpunkt „Dranbleiben“ öffnet eine Seite „Lernplan“. |
| Fortschritt vor einer Prüfung (G13) | Zahl: „{n} von {m} Themen abgehakt“ | „bereit (… %)“, „bis du bereit bist“, „Bereit?“ | bereit 16 (5209) | **G13 ausgesetzt:** „bereit sein“ ist eine verbotene Aussage (F2), solange der Wert nicht belegt ist (09, P1-21). |
| Gesammelte falsche Antworten (G14) | **Fehlerheft** | – | Fehlerheft 49 (7004) | Gut, bleibt. |
| Einzelne Wiederholung eines Fehlers (G15) | **Revanche** | Kurz-Revanche, Fehler-Training, Training | Revanche 6, davon Kurz-Revanche 3 (4237) · Fehler-Training 6 (7109) | Ein Wort für dieselbe Handlung. |
| Notenrechner | **Notenrechner** (Seitentitel); Kachel und Knopf: „Was brauche ich für den Zweier?“ | – | Notenrechner 15 (5595) · „Zweier“ 5 (7193) | Die Frage ist der beste Titel der App (Top-20, 7193); „Notenrechner“ steht einmal als Seitentitel. |

### 1.3 Tutor und KI

| Konzept | Begriff (verbindlich) | nicht mehr verwenden | heute gefunden | Begründung |
|---|---|---|---|---|
| KI-Funktion zum Fragen (A: KI-Tutor, Assistent · G16) | **Tutor** (Navigation), **KI-Tutor** (erstes Auftreten, Website) | Mia, Assistent, Lernbegleiter, „ich“ in Systemtexten | KI-Tutor 86 (2833) · Tutor gesamt 204 · Mia 6 (10420) · Assistent 0 | Die KI ist keine Person und keine Mitschülerin. „Assistent“ gibt es nicht und wird nicht eingeführt. |
| Unterhaltung mit dem Tutor (G17) | **Chat**, Plural **Chats** | „Gespräch“ für Tutor-Unterhaltungen | Gespräch 35 (6541) · Chat(s) 7 (10436) | G17 übernommen; Endentscheidung 3.5 spricht vom „Tutor-Chat“. „Gespräch“ bleibt für das Audio-Format „Gespräch: eine Stimme erklärt, eine fragt nach“ (a45-025). |
| Wer im Produkt handelt (G18) | **Prepped** | „die KI“ in Handlungssätzen und Überschriften, „ich“ | „KI/Prepped baut/macht daraus“ 26 (3591) | „KI baut“ als Überschrift ist ein gemeldetes Muster. „Die KI“ gehört in Offenlegung und KI-Hinweis. |
| Tageskontingent für KI-Anfragen | **Tutor-Fragen** auf Plan-Karten („10 Tutor-Fragen am Tag“); Limit-Meldung: „Du hast heute schon alle KI-Fragen gestellt. Morgen geht es weiter.“ | „Limit erreicht“, „KI-Budget“ in Schülertexten | Tutor-Fragen 8 (3798) · KI-Fragen 10 (2118) · Budget 41 (meist Lehrkraft/Admin) | Code-Zähler heißt `tutor_fragen_tag`. [prüfen]: Zählen andere KI-Funktionen auf denselben Zähler, gilt überall ein Wort (siehe Abschnitt 5). |
| Zustimmung zur KI-Verarbeitung (G19) | **KI-Zustimmung** (in Navigation, Hinweisen, Knöpfen) | KI-Erlaubnis, „Hinweis zur KI“ | KI-Erlaubnis 3 (6271) · KI-Einwilligung 1 · Einwilligung 16 · KI-Zustimmung 0 | Einwilligungstexte selbst nur REVIEW (S1). Linktext in Mail und Einwilligung bleiben gleich (k5). |
| Erklärfunktionen (R) | **Erklär’s mir** (Tutor erklärt) · **Selbst erklären** · **Anders erklären** · **Einfacher erklärt** | Erklär’s mir zurück, Erklär’s mir anders, „Erklär’s mir wie einer 10-Jährigen“ | Erklär’s mir gesamt 15 (3811) · Erklär’s mir zurück 4 (7040) · wie einer 10-Jährigen 3 (5362) · Anders erklären 3 (9159) · Einfacher erklärt 1 | regeln.md Abschnitt 5, a3a-039. Chip im Tutor und Text auf der Website heißen gleich. |
| KI-Hinweis | Standardsatz: „Von der KI erstellt. Kann Fehler enthalten.“ + Knopf „Fehler melden“ | Varianten mit „gebaut“, „zusammengestellt“, Gedankenstrich | 4 Fassungen (7369, 7484) · „Fehler melden“ 16 | r2-uxwriter-064, einziger Standardsatz. |

### 1.4 Gruppen, Klassen, Schule

| Konzept | Begriff (verbindlich) | nicht mehr verwenden | heute gefunden | Begründung |
|---|---|---|---|---|
| Selbst gegründete Lerngemeinschaft (G21) | **Gruppe** | Lerngruppe als zweiter Name, Crew | Gruppe(n) 248 (3744) · Lerngruppe 23 (3856) · Crew 2 (5386) | „Lerngruppe“ höchstens beschreibend im Fließtext, nie als Funktionsname. |
| Echte Schulklasse (A: Kurs · G22) | Schüler:innen: **Klasse** (mit Fach: „Mathe in der 6B“); Lehrkräfte: **Kurs** | „Kurs“ in Schülertexten | Klasse(n) 348 (2827) · Kurs(e) 220 (3562) | Die Erklärbox „Gruppe, Klasse, Kurs – was ist was?“ (3936) bleibt eingeklappt an Ort und Stelle. |
| Code für Schule, Klasse oder Plus (G23, G25) | **Code**, ein Feld. Bis das gebaut ist: „Code von Lehrkraft oder Schule (falls du einen hast)“ | drei getrennte Felder mit eigenem Text: Klassen-Code, Schul-Code, Plus-Code | Klassen-Code 14 (3989) · Schul-Code 14 (6653) · Plus-Code 1 (4967) | **G23/G25 ersetzt** durch Endentscheidung 2.2: ein Feld, das System erkennt die Art. |
| Link in eine Gruppe (G23) | **Einladungslink** | Code der Gruppe | Einladungslink 32 (3015) | Gruppen bekommen einen Link, keinen Code. |
| Code aus der Mail zum Bestätigen der Adresse (G24) | **Bestätigungscode** | „6-stelliger Code“ als Name | Bestätigungscode 1 (11795) · Bestätigungsmail 4 | G24 präzisiert: Es gibt zwei Codes. |
| Code zum Anmelden ohne Passwort | **Anmelde-Code** | – | Anmelde-Code 2 (6513) | So steht es im entschiedenen Text zu 6513 (r2-uxwriter-017). |
| Aufgabe der Lehrkraft zum Abgeben (G26) | **Hausübung**; Handlung **abgeben**, **Abgabe** | Aufgabenblatt als Name in Schülertexten; „Abgaben“ als Menüname für Konten mit Klasse | Hausübung 34 (2821) · HÜ 7 (2832) · Abgabe 73 (2835) · Aufgabenblatt 38 (3635) | Österreichisches Schulwort. „HÜ“ nur in Mockups. |
| Lehrperson (G20) | **Lehrkraft**, **Lehrkräfte** | Lehrer, Lehrer:in | Lehrkraft 337 (2807) · Lehrer 7 (3337) · Lehrer:in 1 (5404) · Lehrerin 4 (Beispielnamen) | Neutral, klare Mehrheit. |
| Lernende | **Schüler:innen** | generisch „Schüler“, Paarform, jede:r | Schüler:innen 111 (2807) · generisch Schüler 74 (3711, v. a. Lehrkraft/Admin) · jede:r 4 (3939) | regeln.md Abschnitt 5. |
| Fragen sammeln für den Unterricht (R) | **Fragen an die Lehrkraft** | Fragen für den Lehrer | Fragen für den Lehrer 3 (3337) · Fragen an die Lehrkraft 2 (5169) | a3b-088, r5-lektor-013. |
| Andere einladen (R) | **Freund:innen einladen** | Freunde einladen | Freunde einladen 6 (10294) · Freund:innen einladen 4 (5400) | r5-lektor-014. |
| Standard-Schule im Konto (E) | **Standardschule**; Knopf „Als Standard festlegen“ | Hauptschule, Hauptzuordnung | Hauptschule 6 (4983) · Standardschule 0 | „Hauptschule“ ist in Österreich ein Schultyp (P1). |
| Was eine Schule für Prepped festlegt (E 3.7) | **Schuleinstellungen** (Funktion); öffentliche Seite der Schule: **Schulseite** | Schulprofil, „Eure Schule. Eure Farbe.“, „Für Schulen und Träger“ | Schulseite 12 (3638) · Träger 13 (3529) · Schulprofil 0 | „Schulprofil“ kollidiert mit dem Profil im Avatar-Menü. Beworben wird nur Gebautes. |

### 1.5 Konto, Plan, Geld

| Konzept | Begriff (verbindlich) | nicht mehr verwenden | heute gefunden | Begründung |
|---|---|---|---|---|
| Benutzerkonto, Einstellungen (E · G27) | **Konto**; Menü **Mein Konto** | Account, Profil (für Einstellungen) | Konto 188 (2817) · Mein Konto 54 · Account 54 (3053) · Profil 28 (10291) | „Profil“ bleibt nur für das, was andere sehen (Avatar, Rahmen). |
| Anmelden (R) | **anmelden**, **Anmeldung**; neues Konto: **Konto anlegen** | Login, „Account anlegen“ | Login 22 (2810) | „Ohne Login“ wird „ohne Konto“. |
| Gratis, Plus, Schule (E · G28) | **Plan**: Gratis, Plus, Schul-Plan. Pfad „Mein Konto“ → „Plan“ | Abo (als Name), Paket, Grundpaket, Mitgliedschaft, Tarif, Ticket, „Plan & Plus“ | Plan 55 · Pläne 14 · Abo 43 · Mitgliedschaft 9 (8758) · Paket 9 (4721) · Tarif 2 · Ticket 1 | **G28 präzisiert:** Menüpunkt „Plan“, nicht „Plan & Plus“. „Es startet kein Abo“ bleibt als Sachaussage, einmal pro Seite. |
| Weitere Angebote | **Gruppen-Pass**, **Schularbeits-Pass**, **Duo**, **Team**, **Plus Schuljahr** (Name offen) | Karten mit Kaufknopf vor dem Bau | Gruppen-Pass 28 (3855) · Schularbeits-Pass 2 · Duo 2 · Team 8 | Namen stehen erst auf der Website, wenn das Produkt gebaut ist (E 3.6). Team gegen Gruppen-Pass ist offene Frage 1 an Alex. |
| Bonus für frühe Registrierung (G29) | kein Etikett; nur der Satz „+{monate} Monate Plus geschenkt, wenn du dich bis {kurz} registrierst. Danach endet es von selbst.“ | Gründer-Vorteil, Gründer-Plus, Früh-dabei-Bonus, Startphase-Ticket | Gründer* 22 (5415) · Früh dabei 1 (6017) · Ticket 1 (5941) | **G29 ersetzt** durch Endentscheidung 2.5: Das Etikett selbst wirkte künstlich. |
| Zeit bis zum Ende der Gratis-Phase | **Startphase** | Startphase-Ticket | Startphase 41 (2911) | Datum immer aus `{bis}`/`{kurz}`. |
| Kostenlos (G33) | **gratis**; Haupt-CTA „Gratis starten“ | kostenlos, „Kostenlos starten“ | gratis 83 (2912) · kostenlos 57 (2914, meist der Knopf) | **G33 geändert:** keine Ausnahme mehr für den Knopf. Planname „Gratis“ und Knopf passen zusammen (r5, k5). |
| Neue, noch wackelige Funktion (G30) | **Neu** (Abzeichen, ohne Erklärsatz) | BETA, Beta, „Du bist Tester“, „Neue Funktion, noch nicht für alle“ | Beta 7 · Tester 38 (meist Admin) · „Neue Funktion, noch nicht für alle“ 3 (4071) | Beta-Etiketten in Schülertexten sind Lösch-Kandidaten (Liste der unnötigsten Texte, Nr. 20). |

### 1.6 Orte, Hilfe, Außenauftritt

| Konzept | Begriff (verbindlich) | nicht mehr verwenden | heute gefunden | Begründung |
|---|---|---|---|---|
| Startfläche der App | **Heute** | Startseite (in der App), Dashboard, Lern-Cockpit | Heute 34 (5278) · Startseite 19 (meist Website) · Cockpit 1 (5250) · Dashboard 0 | „Startseite“ ist die Startseite der Website. |
| Eingang für Nachrichten | **Postfach**; einzelne Nachricht der Lehrkraft: **Mitteilung**; Push und Mail-Einstellung: **Benachrichtigungen** | – | Postfach 48 (3697) · Mitteilung 27 · Benachrichtigung 15 | a3b-037. Drei Wörter, drei Dinge. |
| Hilfe (E) | **Hilfe**, ein Menüpunkt, eine Seite `/hilfe`; Abschnitt „Häufige Fragen“ (`/hilfe#fragen`) | FAQ als Menüpunkt, „Hilfe & FAQ“ | Hilfe 30 (4652) · FAQ 8 (3680) · Häufige Fragen 6 (3462) | Endentscheidung 3.8: `/faq` leitet per 301 weiter. |
| Seite für gemeinsame Projekte (E) | **Kooperationen** (Seite, Footer, Überschrift ohne Punkt); Kontaktthema „Kooperation“; Gegenüber „Kooperationspartner“ | Sponsoring, Partner als Seitenname, „Firmen & Sponsoring“, Zusammenarbeit als Titel | Sponsor* 8 (3480) · Zusammenarbeit 6 (3475) · Firmen 4 (4662) · Partner 2 · Kooperation 0 | Endentscheidung 3.10, Route `/kooperationen`. „Partner“ klingt nach Liste bestehender Partner. |
| Wer bei Prepped antwortet (G31) | **wir**, **das Prepped-Team** | „Admin“ in Schülertexten | Admin 156 (meist Admin-Bereich) | „sag dem Admin Bescheid“ ist interne Sprache. |
| Editor für Lernseiten (G32) | **bearbeiten** | Baukasten in Schüler- und Website-Texten | Baukasten 46 (2927) | Bleibt nur als Werkzeugname im Lehrkraft-Bereich. |
| E-Mail (R) | Labels „E-Mail“, „E-Mail-Adresse“; Fließtext „Mail“ | Email, eMail | E-Mail 191 · Email 11 (davon Matura-Textsorte korrekt) | r5-Stilregel. |

## 2. Alex’ Liste: Zuordnung

| Alex’ Wort | Ergebnis |
|---|---|
| Lernseite | bleibt: **Lernseite** |
| Lernstapel | bleibt, nur App; öffentlich „Stoff hochladen“ |
| Lernset | nicht verwenden (0 Treffer, nicht einführen) |
| Lernmaterial | → **Stoff** |
| Lerninhalt | → **Stoff** |
| Übungsseite | nicht verwenden (0 Treffer) |
| Übung | **Übungen** (Funktion), **Übungsset** (Paket), **Aufgabe** (einzeln) |
| Aufgabe | bleibt: **Aufgabe** |
| Dokument | → **Datei** |
| Stoff | bleibt: **Stoff** |
| Fach | bleibt: **Fach** |
| Thema | bleibt: **Thema** (Container eines Lernstapels) |
| Kapitel | kein Produktbegriff; nur in Beispielen |
| Sammlung | kein Produktbegriff; Lehrkraft-Ort heißt **Mediathek** |
| Kurs | nur für Lehrkräfte; Schüler:innen: **Klasse** |
| Probetest | → **Thementest** (pro Thema) bzw. **Probeschularbeit** |
| Prüfung | Oberbegriff: **Prüfung** |
| Schularbeit | bleibt: **Schularbeit** |
| KI-Tutor | **Tutor** (Navigation), **KI-Tutor** (erstes Auftreten) |
| Assistent | nicht verwenden (0 Treffer) |

## 3. Abweichungen von G1–G33 (16.12.2026)

Übernommen ohne Änderung: G1, G2, G4, G5, G6, G9, G10, G11, G12, G14, G15, G16, G17, G18, G19, G20, G21, G22, G26, G27, G30, G31, G32.

| G | 16.12. | Jetzt | Grund |
|---|---|---|---|
| G3 | Upload statt Lernstapel | Lernstapel in der App, öffentlich „Stoff hochladen“ | Anglizismus, F2 („Uploads“ für Lernstapel verboten) |
| G7 | nur „Übungen“, kein Übungsset | Übungen + Übungsset für das Paket | entschiedener Dialogtext „Übungsset löschen?“ |
| G8 | nur Probeschularbeit | Thementest und Probeschularbeit | zwei Funktionen im Code (E 3.1) |
| G13 | „bereit (… %)“ | Zahl der abgehakten Themen | „bereit sein“ ist verbotene Aussage (F2) |
| G23, G25 | Klassen-Code, Schul-Code getrennt | ein Feld „Code“ | Endentscheidung 2.2 |
| G24 | Bestätigungscode statt Anmelde-Code | beide, für zwei verschiedene Codes | entschiedener Text 6513 |
| G28 | Menü „Plan & Plus“ | Menü „Plan“ | „&“ nur wo nötig; Pfad „Mein Konto“ → „Plan“ (regeln.md 5) |
| G29 | Früh-dabei-Bonus | kein Etikett | Endentscheidung 2.5 |
| G33 | „Kostenlos starten“ erlaubt | „Gratis starten“ | r5, k5 |
| 9.5 | Lehrkräfte und Direktion: Sie | Lehrkräfte du, Schulen ihr | Endentscheidung 3.2 |

## 4. Naming-System: So bekommen neue Funktionen ihren Namen

1. **Erst suchen, dann erfinden.** Passt ein Begriff aus diesem Glossar, wird er verwendet. Eine neue Funktion, die ein bekanntes Ding anders macht, bekommt keinen neuen Namen („Revanche“ bleibt, auch wenn sie anders ausgelöst wird).
2. **Schulwort vor Produktwort.** Wenn es in der Klasse ein Wort dafür gibt, gilt dieses: Schularbeit, Hausübung, Matura, Zweier, Checkliste. Kunstwörter (Cockpit, Lernreise, Stapel als Werbewort) sind ausgeschlossen.
3. **Der Name sagt, was man bekommt oder tut.** Nicht, wie es technisch funktioniert. Kein „KI-“ als Präfix, außer beim KI-Tutor und dort, wo eine Abgrenzung nötig ist. Kein „Smart“, kein „Pro“, keine Superlative.
4. **Deutsch.** Anglizismen nur, wenn sie Alltagswort der Zielgruppe sind (App, Link, Chat, Code). Kein Upload, Feature, Session, Account, Dashboard.
5. **Ein Wort, zusammengeschrieben.** Komposita ohne Bindestrich (Probeschularbeit, Thementest). Bindestrich nur bei Plan- und Pass-Namen (Gruppen-Pass, Schul-Plan), Abkürzungen (KI-Tutor) und Ziffern.
6. **Nomen für Orte und Objekte, Verb plus Objekt für Handlungen.** Menü „Hochladen“, Objekt „Übungsset“, Knopf „Thementest starten“.
7. **Abgrenzung in einem Satz.** Wer den Unterschied zu einem vorhandenen Begriff nicht in einem Satz sagen kann, hat zwei Namen für ein Ding. Beispiel: „Ein Thementest prüft ein Thema, eine Probeschularbeit den ganzen Stoff mit Uhr und ungefährer Note.“
8. **13-Jährigen-Test.** Eine 13-Jährige versteht den Namen ohne Erklärung oder nach einem Satz.
9. **Keine Person.** Keine Funktion bekommt einen Personennamen. Die KI spricht nicht als Figur.
10. **Plan-Namen** sind kurz, ein bis zwei Wörter, sagen Umfang oder Zeitraum (Plus, Duo, Schularbeits-Pass). Kein Name ohne Preis und ohne gebautes Produkt.
11. **Code-Name ist kein UI-Name.** Flags und Tabellen dürfen anders heißen (`probetest`, `stapel`). Sichtbar ist nur der Glossarbegriff.
12. **Eintragen vor Schreiben.** Der neue Begriff kommt mit Konzept, Abgrenzung und verbotenen Varianten in dieses Glossar, bevor der erste Text entsteht. App, Website, Hilfe und Mails übernehmen ihn gleichzeitig.
13. **Nicht vor dem Bau.** Ein Funktionsname erscheint auf der Website erst, wenn die Funktion gebaut und freigeschaltet ist.

## 5. Kategorien, die zusammengelegt werden können

| Heute getrennt | Zusammenlegen zu | Stand |
|---|---|---|
| `/faq` und `/hilfe` | eine Seite **Hilfe** mit Abschnitten, Ankern und Suche | entschieden (E 3.8) |
| Schul-Code, Klassen-Code, Plus-Code in eigenen Feldern | ein Feld **Code** | entschieden (E 2.2), braucht Code-Erkennung im Backend |
| Sponsoring, Firmen, Zusammenarbeit, Partner | **Kooperationen** | entschieden (E 3.10) |
| Plan, Abo, Paket, Grundpaket, Mitgliedschaft | **Plan** | entschieden (E 3.1) |
| Revanche, Kurz-Revanche, Fehler-Training | **Revanche** im Bereich **Fehlerheft** | Begriff entschieden (G15); Ort mit dem Lernplan klären |
| Dranbleiben und Lernplan | **Lernplan** | Begriff entschieden (G12) |
| Gruppe, Lerngruppe, Crew | **Gruppe** | Begriff entschieden (G21) |
| Hochladen, Lernseiten bauen, Unterlagen hochladen, Mitschrift hochladen | **Hochladen** als Ort | entschieden (a3b-095) |
| Erklär’s mir zurück, Erklär’s mir anders, Einfacher erklärt, „wie einer 10-Jährigen“ | drei Chips: **Selbst erklären**, **Anders erklären**, **Einfacher erklärt** | entschieden (regeln.md 5) |
| Probetest, Probe-Schularbeit, Probe-SA, Prüfungsmodus | **Thementest** und **Probeschularbeit** (zwei, nicht fünf) | entschieden (E 3.1) |
| Postfach, Mitteilungen, Benachrichtigungen | bleiben drei, aber je ein Wort für ein Ding | entschieden (a3b-037) |
| Willkommensdialog, Erste Schritte, Begrüßungskarte, Rundgang | **ein** Einstieg | Empfehlung r2; Umfang offen |
| Tutor-Fragen und KI-Fragen | ein Wort, wenn es ein Zähler ist | offen: im Code prüfen, ob alle KI-Funktionen auf `tutor_fragen_tag` zählen |
| Gruppen-Pass (ab 10 gratis) und Team (3–6, bezahlt) | ein Gruppenangebot | offen: Frage 1 an Alex (Variante A oder B) |
| Profil-Tabelle „Wer sieht was“ und Feldhinweise | eine Zeile an jedem Feld | geplant; Tabelle bleibt, bis jede Eingabe ihre Zeile hat (E 3.13) |
