# Expertendiskussion – Prepped-Audit vom 16.12.2026

**Form:** Gesprächsprotokoll. Den Vorsitz hat der CPO. Spricht er als Moderator, steht dort „Moderator“. Spricht er als Fachexperte, steht dort „CPO“.
**Teilnehmende:** CPO (01), UX (02 UX-Research), ONB (03 Onboarding), DES (04 Design), GRW (05 Growth), TXT (06 UX-Writing), LERN (07 Lernpsychologie), SCH (08 Schüler-Simulation), CEO (09 Wettbewerb/Strategie).
**Grundlage:** ausschließlich die neun Berichte in `agents/`, KONTEXT.md inklusive „Korrekturen“ und zum Vergleich die Scorecard vom 4.12. Jede Aussage nennt die ID aus dem jeweiligen Bericht. Neue Befunde werden hier nicht eingeführt.

**Grenzen, die für das ganze Protokoll gelten:**
- Die KI lief im Rundgang als Mock. Es gibt keine Nutzungsdaten, keine Conversion-Zahlen und keinen Nutzertest.
- SCH ist eine **Simulation** (Persona Jonas, 16, HTL). Wenn SCH „steigt aus“ sagt, ist das eine begründete Vermutung und keine Beobachtung.
- Zeitangaben wie „7–13 Minuten“ oder „60–110 s“ sind Schätzungen der Berichte.
- Das Startphase-Datum ist laut Korrektur **kein Widerspruch in Produktion**: Live gilt der 30.1.2027, „31.8.2027“ ist nur die Code-Vorgabe in `lib/plaene.ts`. Die Befunde DES-23, ONB-22, SCH-15 und CEO-08 zählen deshalb nur noch als Hinweis auf eine fehlende gemeinsame Datenquelle, nicht als Fehler für Nutzer.
- Der Moderator ist zugleich Partei (CPO). Wo er über eigene Positionen entscheidet, steht das ausdrücklich dabei.

---

## Runde 1 – Die drei wichtigsten Befunde und die Gesamtnote

**Moderator:** Wir haben neun Berichte und 94 Funktionsschalter. Am 4.12. waren es 45. Jeder nennt jetzt drei Befunde und eine Note. Wer keine Gesamtnote vergeben hat, sagt das, und wir erfinden keine.

**CPO:** Note Produkt **4,0/10** (4.12.: 3,5). Erstens: Die Startphase-Klippe. Am 30.1. endet die Startphase. Es gibt keinen Preis, und Bezahlen ist aus. Bis 15.1. muss entschieden sein, ob verlängert wird oder Übungsseite und Probeschularbeit gratis bleiben (CPO-02). Zweitens: Die Prüfung muss das zentrale Objekt werden. Heute sind Lernplan, Probeschularbeit, Übungsset und Notenrechner über vier Menüpunkte verteilt (CPO-04, CPO-08, CPO-14). Drittens: Feature-Freeze. In zwölf Tagen kamen 49 neue Schalter dazu, und nichts wurde abgebaut. Ab jetzt gilt „1 neu = 1 raus“ (CPO-10). Daneben stehen die gebrochenen Versprechen (CPO-03, CPO-13).

**UX:** Note UX **5,0/10**, unverändert seit 4.12. Ich habe 62 Seiten bewertet. Die Website liegt bei 5,9, die App bei 5,3. Am schwächsten sind USP-Vermittlung (4,2) und Aktivierung (4,3). Erstens: Der Upload in „Deine erste Seite“ scheitert an der KI-Einwilligung, die der Assistent erst in Schritt 3 einholt (UX-01). Mit dem Umweg sind es 29 Klicks bis zur ersten Frage, ohne Umweg 19. Am 4.12. waren es rund 25. Zweitens: Nach der ersten Seite „vergisst“ Heute den eigenen Stoff. Dort steht „in ein paar Minuten“, obwohl die Seite fertig ist (UX-03). Drittens: Für Neue ist „Klasse beitreten“ die erste und einzige hervorgehobene Aufgabe, und „Mitschrift hochladen“ führt in die Sackgasse `/mitschriften` (UX-04, UX-15).

**ONB:** Eine Gesamtnote habe ich nicht vergeben. Ich liefere Kennzahlen. Erstens: Die Time to First Success liegt real bei 7–13 Minuten [geschätzt] und ist nicht garantiert. Das Willkommensfenster verspricht „ca. 3 Minuten“ (ONB-04). Ursache ist der Bau mit Opus, Seite für Seite, und `stoff_bau` läuft plattformweit nur einmal gleichzeitig (ONB-05). Zweitens: Die Stoff-Vorlage verlangt kein Quiz, also ist die erste Frage gar nicht sicher (ONB-06). Drittens: Die Registrierung fragt zehn Angaben ab, nötig sind zwei (ONB-08). Dazu kommt der Statistik-Hinweis, der als Pflicht-Haken getarnt ist (ONB-09). Mein Vorschlag ist Variante D „Blitz-Check“ (ONB-07).

**DES:** Note Design **5,5/10** (4.12.: 6,0). Erstens: Nach dem Bau gibt es keinen Ergebnis-Screen. Die fertige Lernseite ist nur ein Listenlink unter dem Formular (DES-01). Zweitens: Auf dem Handy zeigt der erste Bildschirm beim Hochladen nur Text und kein Upload-Element (DES-02). Drittens: Website und App sprechen zwei Designsprachen. Auf der Website ist der Primärknopf lime, in der App schwarz (DES-07). Im Code finden sich 45 Schriftgrößen und 140 Hex-Werte (DES-19). Der Fokusring hat seit dem 4.12. einen Kontrast von 1,48:1 (DES-04).

**GRW:** Eine Gesamtnote habe ich nicht vergeben. Erstens: Die Messbasis ist besser als am 4.12. Es gibt PostHog EU, Trichter, UTM und neun Ereignisse. Aber genau der Aktivierungsteil, also `app/erste-seite`, sendet keine Ereignisse (GRW-04). Zweitens: Prüfungserinnerungen bekommen nur Kurs-Prüfungen, nicht die eigenen (GRW-03, `lib/erinnerungen.ts:189–193`). Das war schon am 4.12. offen. Drittens: Nach dem 30.1. ist Plus nicht kaufbar, und Gründer-Plus läuft bis etwa 30.4., also mitten in die Matura-Saison (GRW-08). Dazu verdeckt der Cookie-Banner den CTA (GRW-05), und die Startseite verspricht Gratis-„Übungen“ (GRW-06).

**TXT:** Eine Gesamtnote habe ich nicht vergeben. Erstens: Die KI-Zustimmung ist „im Tutor“ versteckt, und die Fehlermeldung hat keinen Link (UXW-01). Zweitens: „Mitschrift hochladen“ bedeutet an einer Stelle „Lernseite bauen“ und an einer anderen „Datei an Lehrkraft oder Admin schicken“ (UXW-02). Drittens: In der App herrscht Begriffschaos, etwa Stapel, Lernstapel, Stoff, Material und vier Namen für den Probetest (UXW-05). Dagegen steht mein Glossar G1–G33. Die Website-Texte sind stark. Insgesamt habe ich 196 problematische Stellen gefunden (TXT-001 bis TXT-196).

**LERN:** Note Lernwissenschaft **5,5/10** (4.12.: 5,0). Erstens: Die KI-Lernkarten haben kein Wiederholungssystem (`BloeckeAnzeige.tsx:286–340`), obwohl `docs/funktionen.md:59` und die Website es versprechen (LERN-01). Wiederholt werden nur Fehler und Vokabeln (LERN-02). Zweitens: Übungen entstehen aus der KI-Zusammenfassung statt aus dem Original, und niemand prüft die Lösungen unabhängig (LERN-06, LERN-07). Evals fehlen ganz (LERN-20). Drittens: Der Bereit-Wert misst das Falsche. Anschauen zählt bis 20 %, es gilt der Bestwert, und Vergessen kommt nicht vor (LERN-05). Positiv ist das Fehlerheft mit Leitner-Stufen 1/3/7/14. Es ist rund um den Fehler besser als bei den meisten KI-Lernwerkzeugen.

**SCH (Simulation):** Note **3 (Befriedigend), Tendenz 4**, auf der Schulnotenskala. Mein Maßstab ist ChatGPT. Erstens: der Einwilligungsfehler beim ersten Foto (SCH-01), Ausstiegsrisiko sehr hoch. Danach startet der Assistent wieder bei „1 von 5“ (SCH-02). Zweitens: In der Demo führt der Hauptknopf „+ Hochladen“ auf eine 404-Seite (SCH-03), Risiko sehr hoch. Drittens: Nach 6 Minuten 40 Sekunden Warten kommt „Fehler der KI (?)“ ohne „Nochmal versuchen“ (SCH-09). Positiv fand die Persona Hero, Willkommensfenster, Lernseite und Kurz-Check. Der Satz für den Freund wäre: „…wenn's eilig ist, nimm ChatGPT.“

**CEO:** Eine Gesamtnote habe ich nicht vergeben. Erstens: Prepped hat kein Alleinstellungsmerkmal bei den Funktionen mehr. Knowunity (107.471 Bewertungen) wirbt mit Lernplan zum Prüfungsdatum und KI-Probeklausuren. Gemini Study Notebooks gibt es seit Oktober 2026 im EWR gratis über Schulkonten. Zweitens: Der Marktplatz Lernapps 2026/27 ist verpasst. Einreichung war bis 15.04.2026, bestellt wurde vom 01.09. bis 20.11.2026, frühestens geht es also 2027/28 (CEO-09). Drittens: Die Website verspricht für Lernkarten „Was du nicht kannst, kommt öfter“, und das ist falsch (CEO-01, P0). Meine Richtung ist „Schularbeits-App deiner Klasse“, Oberstufe ab 14, Option B.

**Moderator:** Festzuhalten ist: Vier Fachleute vergeben Zahlnoten zwischen 4,0 und 5,5, SCH eine Schulnote, vier keine Gesamtnote. Keiner sieht eine Verbesserung um mehr als eine halbe Note. Design hat sich verschlechtert.

---

## Runde 2 – Doppelte Befunde und Widersprüche

### 2.1 Was mehrere unabhängig gefunden haben (hohe Sicherheit)

**Moderator:** Ich lese vor, was in drei oder mehr Berichten unabhängig vorkommt. Widerspricht jemand der Zuordnung?

| # | Befund | Gefunden von | Anzahl |
|---|---|---|---|
| 1 | Upload scheitert an der KI-Einwilligung (403), die erst in Schritt 3 kommt. Meldung ohne Link. Im Code bestätigt. | CPO-01, UX-01/02, ONB-01/02, GRW-01/02, UXW-01, SCH-01, CEO-11 | **8 von 9** |
| 2 | Heute nach dem ersten Bau zeigt einen falschen Zustand, der eigene Stoff ist unsichtbar | UX-03, ONB-16, GRW-11, SCH-06, DES-01 (kein Ergebnis-Screen) | 5 |
| 3 | Heute für Neue: „Klasse beitreten“ zuerst, Mitschrift-Sackgasse, mehrere Onboarding-Systeme | UX-04, ONB-17/18, DES-06, GRW-12, CPO-05, UXW-09, SCH-10 | 7 |
| 4 | „Mitschrift hochladen“ meint zwei verschiedene Dinge | CPO-11, UX-15, ONB-17, UXW-02, GRW-12 | 5 |
| 5 | Lernkarten ohne Wiederholung, aber so beworben | CPO-03/07, LERN-01/02, CEO-01/02 | 3 (dafür jeweils als P0 oder P1) |
| 6 | Cookie-Banner verdeckt Hero oder CTA am Handy | UX-19, ONB-12, DES-03, GRW-05, UXW-11, SCH-14 | 6 |
| 7 | App-Tour mit 12–13 Schritten, ohne Hochladen | UX-10, ONB-19, SCH-10, DES-06 | 4 |
| 8 | Demo: „+ Hochladen“ führt auf 404, der USP ist nicht erlebbar | UX-05, ONB-23, GRW-16, SCH-03, CEO-13 | 5 |
| 9 | Gratis verspricht „Übungen“, die Preistabelle nicht | CPO-03 (Kontext), GRW-06, UXW-03 | 3 |
| 10 | Registrierung zu lang, Statistik-Haken getarnt | ONB-08/09, UX-14, GRW-09, SCH-04/08, UXW-08, CEO-12 | 7 |
| 11 | Fachauswahl unvollständig (Geschichte fehlt) | UX-12, SCH-07, CPO-06, CEO-11 | 4 |
| 12 | KI-Fehler erst nach 6:40 Minuten, unverständlicher Text | UX-09, SCH-09, UXW-06, DES-21 | 4 |
| 13 | Menü „Lernen“ mit 12 Einträgen, Merkzettel doppelt | UX-06, CPO-04, CEO-10, UXW-17, SCH-13, DES-10 | 6 |
| 14 | Übungen-Hub mit 11–12 gleichrangigen Kacheln und 7–8× BETA | DES-09, UX-16, SCH-13, UXW-13, LERN (15 Übungswege) | 5 |
| 15 | Checkliste und Merkzettel speichern nur im Browser | CPO-06, UX-13 | 2 |
| 16 | Kein Rückblick nach der Prüfung | CPO-17, CEO-06, LERN-21 | 3 |
| 17 | Startphase endet ohne Preis | CPO-02, GRW-08, CEO-07 | 3 |
| 18 | Aktivierung wird nicht gemessen | GRW-04/10, CPO-09, ONB-24, CEO-04 | 4 |
| 19 | Schüler-Uploads werden mit dem Lehrkraft-Prompt gebaut | CPO-12, LERN-08 | 2 |
| 20 | Unter 14: Kern gesperrt, kein klarer Weg, `/erste-seite` liefert 404 | ONB-20, GRW-18, UX-20 | 3 |

**UX:** Einverstanden. Nummer 1 ist der einzige Befund, den fast alle gefunden haben, und der Code bestätigt ihn (KONTEXT, Korrekturen: `app/api/material/hochladen/route.ts` liefert 403, die Zustimmung kommt erst in `Assistent.tsx` Schritt 3). Daran gibt es nichts zu deuten.

**LERN:** Zu Nummer 5 muss ich etwas sagen. Dass ihn „nur“ drei Berichte haben, heißt nicht, dass er unsicher ist. Er ist im Code und in der Doku belegt (LERN-01 mit `BloeckeAnzeige.tsx:286–340` gegen `docs/funktionen.md:59`, CEO-01 mit `app/landing-texte.ts:132`). Die anderen haben nicht danach gesucht.

**Moderator:** Angenommen. Die Anzahl der Funde misst, wie sichtbar ein Problem ist, nicht wie sicher. Nummer 5 und Nummer 19 sind im Code belegt und gelten deshalb als sicher.

**SCH:** Mir ist wichtig, dass die Ausstiegsstellen aus meiner Simulation fast alle in dieser Tabelle stehen: Moment 9 ist Nummer 1, Moment 10 die Folge davon (SCH-02), Moment 4 ist Nummer 10, Moment 17 Nummer 8, Moment 19 Nummer 12, Moment 14 Nummer 2. Die Simulation zeigt also nichts Neues. Aber sie zeigt, dass diese Stellen nacheinander im selben Weg liegen.

### 2.2 Widersprüche

#### a) Hero „Schularbeit am Freitag? Passt.“: behalten oder ersetzen?

**CPO:** Behalten (Variante A). Nur die Unterzeile weg von „Foto vom Stoff“ hin zu Termin, Stoff, Plan. „Foto rein“ beschreibt nur die Kategorie (CPO-14).

**CEO:** Behalten. Es ist der beste Satz im Markt, und er bezieht sich auf den Termin (KEEP in Abschnitt 17). Auch ich will nur die Unterzeile ersetzen (CEO-03), und zwar durch „Termin eintragen, Stoff von dir, deiner Klasse oder deiner Lehrkraft rein. Prepped plant dich bis Freitag durch …“.

**TXT:** Ich widerspreche nur halb. Die Frage bleibt, die Antwort „Passt.“ hat aber keinen Mechanismus (UXW-07). Mein Favorit ist „Schularbeit am Freitag? Fang heute an.“, und zwar im A/B-Test gegen das Original. Ich habe zehn Alternativen ausgearbeitet. Den Hero komplett zu tauschen und die Arbeitshypothese „Dein Stoff. Deine Übungen …“ zu nehmen, lehne ich ab.

**SCH:** In der Simulation war der Hero ein positiver Moment. Jonas fühlt sich verstanden. Ich würde ihn nicht anfassen.

**DES:** Ich kritisiere den Aufbau, nicht den Satz: vier CTAs, Schulsuche, Mini-Quiz und eine fünfteilige Collage (DES-13).

**GRW:** Mein Test A3 ist „Hero mit einem Weg“. Getestet wird also die Zahl der Optionen und nicht die Headline.

**LERN:** Eine Warnung zur Unterzeile. TXT schlägt als USP-Satz vor: „… und zeigt dir jeden Tag, wie weit du bist“. Das hängt am Bereit-Wert, und der misst heute Anschauen und Bestwert statt Können (LERN-05). Den Satz darf man erst schreiben, wenn LERN-05 behoben ist.

**TXT:** Den Einwand nehme ich an. Er betrifft die USP-Zeile, nicht die Headline.

**Moderator – Entscheidung:** Die Headline bleibt. Sechs von neun wollen sie behalten, und TXT will die Frage ebenfalls behalten. Ersetzt wird **jetzt** nur die Unterzeile, mit Termin vorn (CPO-14, CEO-03, UXW-07). Die Formulierung kommt von TXT, die Reihenfolge Termin → Stoff → Plan von CPO und CEO. Die Bereitschafts-Aussage bleibt draußen, bis LERN-05 umgesetzt ist. Der A/B-Test „Passt.“ gegen „Fang heute an.“ ist erlaubt, aber erst, wenn GRW-04 misst. GRW selbst sagt, dass kleine Zahlen nur Tendenzen liefern. Zuerst wird der Hero entrümpelt (DES-13, GRW A3), denn das ist sicherer als ein Wort-Test.

#### b) Aktivierungsmetrik: „erste Frage“ oder „Woche-1-Lerner“?

**ONB:** Mein Erfolgsmaß ist die Time to First Success, also die erste selbst beantwortete Frage aus dem eigenen Stoff. Das Ziel sind 60–90 s nach der Registrierung, heute sind es 7–13 Minuten (ONB-Kennzahlentabelle).

**GRW:** Die erste korrekte Frage ist ein Aha-Signal, aber keine Aktivierung. „Korrekt“ ist pädagogisch falsch und hängt vom Plan ab: Nach der Startphase baut Gratis keine Übungsseiten, und Lernkarten zählen nicht. Meine Empfehlung ist Aktivierung = „Woche-1-Lerner“, also eigene Seite und mindestens zwei Lerntage in sieben Tagen. „Erster Abruf aus eigenem Stoff“ dient als Frühindikator, TTFV als Tempomaß. Nach etwa acht Wochen wird geprüft, was D30 vorhersagt.

**LERN:** Ich unterstütze GRW in einem Punkt. „Korrekt“ zu belohnen, widerspricht allem, was wir über Abrufen wissen. Auch ein falscher Versuch ist Lernen. Ich verweise auf LERN-14: Tagesziel und Serie zählen sogar leere Antworten. Gemessen werden darf weder „korrekt“ noch „irgendeine Eingabe“, sondern ein echter Abrufversuch.

**ONB:** Kein Widerspruch zu GRW. Meine Kennzahl misst die erste Minute, seine die erste Woche. Ich habe nie gesagt, dass die erste Frage Aktivierung *ist*.

**CEO:** Beide messen Einzelne. Meine Kennzahl ist der Anteil einer Klasse, der vor einer Schularbeit an mindestens drei Tagen gelernt hat, und wöchentlich „Prüfungen mit Prepped vorbereitet“ (CEO-04).

**Moderator – Entscheidung:** Der Widerspruch ist kleiner, als er aussieht. Es gibt drei Ebenen und eine Hauptkennzahl. **Hauptkennzahl für Aktivierung ist GRW „Woche-1-Lerner“.** Frühindikator ist der erste Abrufversuch aus eigenem Stoff, nicht „korrekt“ (GRW Kandidat A, LERN-14). Tempomaß ist ONBs Time to First Success. CEOs Klassenkennzahl gilt nur für Pilotklassen. Sie ist eine Erfolgsschwelle, keine Aktivierungsmetrik. Messbar ist das alles erst mit GRW-04 und CPO-09. Bis dahin hat keine dieser Kennzahlen einen Wert.

#### c) Lehrkraft und Klasse zuerst oder Schüler B2C?

**CEO:** Zuerst „B2C2C über die Klasse“, mit der Lehrkraft als Beschleuniger. Einzel-B2C gegen Knowunity, Gemini und ChatGPT verliert ein Ein-Personen-Team ohne Store, ohne Social Login und ohne Budget. Klassen müssen auch ohne Lehrkraft entstehen können (CEO-05). Ab 14, Pilot Jänner bis März mit vier Schwellen, sonst Wechsel zu Option C.

**GRW:** Ich widerspreche dem Zeitpunkt. Schulkonten beenden heute die Messung (`hatSchulbezug`, GRW-10). Eine Klassenstrategie lässt sich also gar nicht messen. Und jeder Klassenschüler läuft durch denselben kaputten Aktivierungsweg. Erst muss die Einzelaktivierung repariert und gemessen werden, dann kommt die Klasse.

**UX:** Die B2B-Richtung vom 4.12. hat die App überfrachtet. Die Klassenwelt ist für Selbstlernende sichtbar, und „Klasse beitreten“ ist die erste Aufgabe für Neue (UX-04). Wer allein kommt, sieht eine Schul-App.

**SCH:** Die Simulation stützt UX. Schulsignale wie „Finde deine Schule“, „Sacré Coeur?“ und „an eurer Schule“ haben bei Jonas Distanz erzeugt (SCH-11). Er will für sich lernen, nicht mit der Lehrkraft.

**CPO:** Ich will die Doppelzielgruppe weder streichen noch eine Seite gewinnen lassen. Die Brücke ist die Prüfung als Objekt, egal ob sie von der Lehrkraft, der Klasse oder mir selbst kommt (CPO-16). Darum widerspreche ich „nur B2B“ ebenso wie dem Umbau der App auf „Klasse zuerst“.

**CEO:** Ich habe nicht „nur B2B“ gesagt, das ist Option C. Ich sage, dass die Klasse die Einheit ist. Aber ich gebe GRW recht: Wenn Schulbezug die Messung beendet, kann mein Pilot seine eigenen Schwellen nicht prüfen.

**ONB:** B2B ist kein Grund, das Onboarding zu vernachlässigen. Der Klassen-Schüler macht dieselbe erste Seite wie der Einzelne.

**Moderator – Entscheidung (Moderator ist Partei):** Die Reihenfolge ist fest, das Ziel bleibt offen. **Erstens** wird die Einzelaktivierung repariert, weil sie auch der Klassenweg ist. Das ist unstrittig, denn alle P0 aus Runde 4 betreffen beide Wege. **Zweitens** wird die Messung so umgebaut, dass Schulbezug sie nicht mehr beendet (GRW-10). **Drittens** startet der Klassenpilot nach CEO mit seinen Schwellen, aber erst, wenn die Messung steht. Das ist realistisch frühestens Ende Jänner. Der Pilotzeitraum bis Ende März wird deshalb knapp. Für Neue sinkt „Klasse beitreten“ von der ersten Stelle ab (UX-04), bleibt aber als Weg erhalten. Dissens bleibt bestehen: CEO will die Klasse zum **Standardweg** machen, UX und SCH wollen für Einzelne den Einzelweg als Standard. Das entscheidet der Pilot und nicht dieses Gremium.

#### d) Spaced Repetition jetzt oder später?

**LERN:** Jetzt. LERN-01 (Lernkarten mit Bewertung) und LERN-02 (Karteikasten für allen Stoff) haben P0. Ohne Wiederholung des richtig Gelernten gibt es bis zur Schularbeit kein „sitzt's“. Danach kommen prüfungsgebundene Intervalle (LERN-03).

**UX:** Ich widerspreche jeder Forderung nach *mehr* Mechaniken. Heute hat schon 12 Module (UX-11), und es gibt 15 Übungswege.

**CPO:** Hier stimme ich LERN als einzige Ausnahme vom Freeze zu (CPO-07). Das ist keine neue Mechanik. Es macht eine beworbene Funktion wahr. Gleichzeitig nehme ich Tagesziel und Serie heraus (CPO REMOVE, LERN-14). Das ist mein „1 neu = 1 raus“.

**CEO:** Der Text wird sofort korrigiert (CEO-01, P0, Aufwand S), gebaut wird danach (CEO-02, P1, M). Das Leitner-Muster aus den Vokabeln (`lib/sprachen-speicher.ts:81–151`) lässt sich wiederverwenden.

**LERN:** LERN-02 hat Aufwand L. Ich sehe ein, dass das für eine Person nicht sofort geht. Aber LERN-01 mit „Nochmal / Kann ich“ und Fälligkeit hat nur M.

**Moderator – Entscheidung:** In drei Stufen. **P0** ist die Textkorrektur auf Website und Funktionsseiten (CEO-01, CPO-03). **P1** ist die Lernkarten-Bewertung mit Fälligkeit nach dem Vokabel-Muster (LERN-01, CEO-02, CPO-07), und im selben Zug fallen Tagesziel und Serie weg. LERN-02 (alle Items, L) und LERN-03 (prüfungsgebundene Intervalle) kommen **nach** dem Pilot. LERN hält LERN-01 weiter für P0. Das wird als Dissens festgehalten.

#### e) Variante D (Blitz-Check mit kleinem Modell): Qualitätsrisiko?

**ONB:** D garantiert eine erste Frage in 60–110 s und braucht 7 Klicks. Haiku stellt drei Fragen aus dem Foto, mit Zitat aus dem Heft. Falsche Antworten landen im Fehlerheft. Aufwand M, rund eine Woche. Den Nachteil habe ich selbst genannt: Es ist eine neue KI-Strecke mit eigener Qualitätsfrage, gerade im ersten Moment. Sie braucht „Frage falsch? melden“ und die Regel „nur Fragen, deren Antwort wörtlich im Foto steht“.

**LERN:** Genau da liegt mein Problem. Heute gibt es keine unabhängige Lösungsprüfung (LERN-07) und keine Evals (LERN-20). Ein kleines Modell auf einem unleserlichen Heftfoto (LERN-16) bewertet im ersten Moment eine falsche Lösung als richtig. Dann ist das Vertrauen weg. Ich stimme D nur unter drei Bedingungen zu: der Wörtlich-Regel, dem Melden-Knopf und einer Eval-Stichprobe vor dem Start.

**SCH:** Für Jonas wäre D der Moment, in dem er sagt: „Das ist mein Stoff.“ Positiv war in der Simulation der Kurz-Check. D zieht ihn nach vorn. Aber eine falsche Frage im ersten Moment ist schlimmer als gar keine.

**CPO:** D ist eine neue Funktion, also gilt „1 neu = 1 raus“ (CPO-10). Raus könnte das Mini-Quiz „Probier's gleich“ mit fremdem Mathe-Stoff (ONB-15).

**CEO:** D kostet je neuem Nutzer zusätzlich KI (ONB). Bei einem Gratis-Plan ohne Preis ist das ein Kostenrisiko (CEO-16). ONB begrenzt das mit einem Blitz-Check und einem Bau vor der Mailbestätigung. Das reicht mir.

**Moderator – Entscheidung:** D wird gebaut, aber **nicht vor** den P0-Reparaturen und **nicht ohne** LERNs drei Bedingungen. Die Eval-Stichprobe aus LERN-20 ist damit für D eine Voraussetzung, kein Nachtrag. „Probier's gleich“ (ONB-15) fällt im Gegenzug weg. Das Qualitätsrisiko ist real und nicht gemessen. Bis Daten vorliegen, gilt D als Experiment mit Abbruchmöglichkeit.

#### f) Variante B (Foto ohne Konto)

**SCH:** Jonas will *sein* Foto testen, ohne Konto (SCH-05, P1, L). ChatGPT verlangt keine fünf Felder.

**ONB:** B ist am schnellsten (3 Klicks, 40–70 s), aber rechtlich schwierig: anonyme Uploads Minderjähriger an einen US-Anbieter. Dazu kommen hohe Kosten, Aufwand L und wenig wiederverwendbarer Code. B kommt erst, wenn D Zahlen liefert.

**UX:** Ich bin gegen Registrierung vor dem Wert. Aber B verlangt rechtlich, was ein Solo-Gründer nicht leisten kann. Mein Weg ist die Demo mit Beispiel-Heftfoto (UX-05).

**CEO:** Auch bei mir ist „Ausprobieren ohne Konto“ eine Lücke in der Matrix. Mein Vorschlag ist ein vorgefertigter Upload ohne Live-KI (CEO-13).

**Moderator – Entscheidung:** B kommt **vorerst nicht**. Was SCH will, wird über zwei Wege angenähert: eine Demo mit vorgefertigtem Beispielblatt (UX-05, CEO-13) und eine kurze Registrierung (ONB-08). SCH hält das für einen schwächeren Ersatz. Das wird als Dissens festgehalten.

#### g) Gamification, Gruppen-Pass, Freunde-Programm

**GRW:** Behalten: Gruppen-Pass, das Heute zur Rückkehr und das Fehlerheft. Das Freunde-Programm ist heute wertlos, weil Plus-Tage erst nach Ende von Gründer-Plus einlösbar sind (GRW-14). Repariert, nicht gestrichen.

**LERN:** Gegen Streaks, Ranglisten und „In Folge“. Sie bestrafen Fehler sichtbar (LERN-14). Tagesziel und Serie zählen leere Antworten.

**CPO:** Gegen das Freunde-Programm als Hebel. Erst den Kernablauf messen, dann Viralität. Gegen Tagesziel und Serie (REMOVE).

**CEO:** Gruppen-Pass bleibt als Wachstumsmotor, nicht als Umsatz. Challenges und Ranglisten werden versteckt, der Klassen-Puls reicht.

**Moderator – Entscheidung:** Gruppen-Pass und Fehlerheft bleiben (GRW, CEO, LERN einig). Tagesziel, Serie und „In Folge“ fallen weg (CPO, LERN, CEO). Das Freunde-Programm bekommt keinen Ausbau. Ob die Belohnung repariert wird, hängt an der Startphase-Entscheidung (siehe Runde 3, Monetarisierung). GRW möchte die Reparatur früher.

#### h) Design: lauter oder ruhiger?

**DES:** Die Marke besteht zu rund 80 % aus dem Trend Neo-Brutalismus. Eigenständig sind Haken, Heft und Schulartefakte. Mein Vorschlag ist „Heft, Haken, Füller“ mit Füllerblau #1D3F9E für „dein Stoff“ und **einem** Token-Set (DES-07). Ich habe erwartet, dass Growth sagt, eine laute Website konvertiere.

**GRW:** Das sage ich nicht. Ich zähle auf der Startseite 55 Klickziele und 6 Registrier-CTAs (GRW-17) und will einen Weg im Hero (A3). In der Menge sind wir uns einig. Zur Farbe habe ich keine Daten.

**CEO:** Name und Ton sind die stärksten Assets (CEO-17). Ein Rebrand würde Wochen kosten, ohne belegten Nutzen.

**Moderator – Entscheidung:** Der erwartete Streit „laut gegen ruhig“ findet nicht statt. Weniger Elemente wollen alle. Die eigentliche Frage ist neue Farbe gegenüber bestehender Marke. Entscheidung: Token konsolidieren (DES-07, DES-19) und Fokusring beheben (DES-04) kommen jetzt. Das ist Barrierefreiheit und Wartung. Füllerblau und die neue Markenlinie kommen vorerst **nicht**. DES hält das für eine verpasste Chance.

#### i) Feature-Freeze gegen neue Funktionen

**Moderator:** Mehrere von euch fordern Neues, während CPO und CEO einen Stopp wollen. Auf dem Tisch liegen der Blitz-Check (ONB-07), Lernkarten-Wiederholung (LERN-01, CEO-02), Rückblick nach der Prüfung (CEO-06, CPO-17, LERN-21), Klasse ohne Lehrkraft (CEO-05), Erinnerungen für eigene Prüfungen (GRW-03) und Evals (LERN-20).

**CPO:** „1 neu = 1 raus“ (CPO-10). Erlaubt ist nur, was den Weg Termin → Stoff → Üben → Probetest → Rückblick schließt.

**CEO:** Das ist auch mein Filter (Abschnitt 13.2). Meine eigenen Vorschläge CEO-05 und CEO-06 bestehen ihn.

**GRW:** GRW-03 ist keine neue Funktion. Die Erinnerungen gibt es schon, nur nicht für eigene Prüfungen. Aufwand S.

**Moderator – Entscheidung:** Der Filter gilt. GRW-03, LERN-01 und LERN-20 sind Reparaturen oder Voraussetzungen und kommen. Blitz-Check und Rückblick schließen den Weg und kommen gegen ein „raus“. CEO-05 (Klasse ohne Lehrkraft) bleibt bis zum Pilotstart offen, siehe Runde 6.

---
## Runde 3 – Zielkonflikte

### 3.1 Funktionsumfang gegen Einfachheit

**Pro Umfang:**
- **GRW:** Gruppen-Pass, das Heute zur Rückkehr und das Fehlerheft dürfen nicht gestrichen werden. Sie sind die einzigen Rückkehr-Anker.
- **LERN:** Pauschales Streichen der Lernformate lehne ich ab. Pretesting, „Erklär's mir zurück“ und das Fehlerheft sind echte Fortschritte seit dem 4.12.
- **CEO:** Im Code nicht löschen, nur standardmäßig verbergen. Code für die Lehrkraft ist der Rückfallplan C.

**Contra Umfang:**
- **CPO:** 94 Schalter, 120 Seiten, 30 Menüziele (CPO-04, CPO-10).
- **UX:** 12 Punkte unter „Lernen“, „Mein Stoff“ steht an letzter Stelle (UX-06).
- **DES:** 11 gleichrangige Übungskacheln, davon 7 BETA (DES-09).
- **SCH:** 12 Menükacheln und 12 Übungskacheln. Jonas sucht nur „Foto rein“ (SCH-13).
- **CEO:** Breite ist Moat 0. Knowunity und Gemini haben mehr.

**Umsetzbarkeit:** Verstecken kostet bei einem Ein-Personen-Team fast nichts, denn die Schalter gibt es schon. Löschen kostet Zeit und nimmt Optionen.

**Moderator – Entscheidung:** Verbergen statt löschen (CEO Abschnitt 17). Simulationen, SQL/ER/Code, Karte, Begriffsnetz, Avatar, Podcast-Werbung, Challenges und Lernräume gehen auf „schule“ oder „tester“. „Lernen“ hat danach höchstens 5 Einträge (UX-06, CEO-10). Ziel-Navigation nach CPO: **Heute · Prüfungen · Fächer · +Neu · Tutor**. Die Fünferliste des CEO (Prüfungen, Fächer, Üben, Matura saisonal, Mein Stoff) gilt für das Untermenü. „Dein Stoff“ fasst Mein Stoff und Fächer zusammen (UX-07). Gruppen-Pass und Fehlerheft bleiben sichtbar. Für jede neue Funktion gilt „1 neu = 1 raus“.

### 3.2 Individualisierung gegen schnellen Einstieg

**Pro Individualisierung:**
- **LERN:** Die Schulstufe fehlt beim Schüler-Upload (`stufe: null`, LERN-09). Ohne sie passen Niveau und Aufgaben nicht.
- **ONB:** Variante C (Lernziel, also Termin) liefert die stärkste Wiederkehr-Mechanik. Ich übernehme den Termin-Teil in D (D6).
- **CPO:** Für Neue stelle ich genau eine Frage: „Wann ist deine nächste Schularbeit?“ (CPO-05).

**Pro schneller Einstieg:**
- **ONB:** 2 von 10 Registrierungsangaben sind nötig (ONB-08). C allein braucht 10–12 Klicks.
- **SCH:** Alle Fächer, Google-Login oben, und sonst nichts (SCH-07, SCH-08).
- **UX:** Neue brauchen eine Aufgabe, kein Dashboard (UX-04).

**Moderator – Entscheidung:** Individualisiert wird **im Assistenten, nicht in der Registrierung**. Die Registrierung fragt nur E-Mail und Passwort ab oder bietet Google (ONB-08, SCH-08). Im Assistenten kommen Fach (volle Liste, UX-12, SCH-07), Schulstufe (LERN-09) und Termin freiwillig (ONB D6, CPO-05) auf eine Seite. Schule und Codes kommen später (ONB-10). Der Kompromiss Schulstufe im Assistenten ist eine Entscheidung des Moderators. ONB hält schon ein Feld mehr für Reibung.

### 3.3 Registrierung gegen sofortiges Ausprobieren (Recht unter 14, KI-Kosten)

**Pro sofort ausprobieren:**
- **SCH:** Mein Foto ohne Konto (SCH-05).
- **UX:** Keine Registrierung vor dem Wert.
- **CEO:** Bei „Ausprobieren ohne Konto“ liegt Prepped in der Matrix hinten.

**Pro Registrierung:**
- **ONB:** Anonyme Uploads Minderjähriger an einen US-Anbieter sind für ein Solo-Projekt nicht tragbar. Die Mailbestätigung kommt nach dem Erfolg. Vorher gelten enge Grenzen (ein Blitz-Check, ein Bau), damit Wegwerf-Adressen keine Kosten verursachen.
- **CEO:** Der Seitenbau läuft mit Opus. Ein großzügiger Gratisplan ist ein Kostenrisiko (CEO-16).
- **GRW:** Ich widerspreche dem Datenschutz-Reflex. Aber unter 14 ist der Kern heute bis zur Elternzustimmung gesperrt und lässt sich nicht messen (GRW-18).
- **SCH:** Ich habe kein Problem mit Datenschutz an sich, nur mit dem Ort, an dem er abgefragt wird.

**Unter 14:** ONB-20, GRW-18 und UX-20 beschreiben denselben Zustand. Die Eltern-Mail ist optional, `/erste-seite` liefert 404, und die Tour verspricht Stoff. CEO: Unter 14 nur über Schulen.

**Moderator – Entscheidung:** Ein Konto ist Pflicht vor jedem eigenen Upload. Danach gilt: Registrierung kurz (ONB-08), Google-Login für alle ab 14 oben (SCH-08, CEO-12), Statistik-Haken als echte, sichtbare Einwilligung oder ganz weg (ONB-09, SCH-04, UXW-08). Die KI-Einwilligung wird **einmal im Ablauf** vor dem ersten Upload eingeholt (P0-1). Die Mailbestätigung darf nach dem ersten Erfolg kommen, aber nur mit ONBs Grenzen. Unter 14 bekommt keinen B2C-Ausbau. Repariert wird nur, dass der Weg nicht in einem 404 endet und ehrlich sagt, dass Eltern zustimmen müssen (ONB-20, UX-20). Wie das Recht genau aussieht, hat kein Bericht geprüft. Das ist eine offene Lücke.

### 3.4 Modernes Design gegen Übersichtlichkeit

**Pro modern:**
- **DES:** Die Marke braucht etwas Eigenes. Neo-Brutalismus ist ein Trend, Heft, Haken und Füller wären unverwechselbar.
- **CEO:** Der Ton ist stark.

**Pro übersichtlich:**
- **DES selbst:** 542 Emoji, 46 Badge-Klassen, 155 Schatten (DES-17 bis DES-19).
- **UX:** Website 10.490 px lang (UX-18).
- **SCH:** 17 Bildschirme am Handy (SCH-14).
- **DES:** Schwebende Elemente überdecken Inhalt (DES-11). Der Hilfetext hat Kontrast 3,09:1 (DES-20).

**Moderator – Entscheidung:** Übersichtlichkeit hat Vorrang. Ein Token-Set, ein Primärknopf (DES-07, DES-08), Fokusring und Kontrast (DES-04, DES-20), schwebende Elemente zusammenlegen (DES-11). Die neue Markenlinie wird nach dem Pilot neu bewertet.

### 3.5 Monetarisierung gegen Aktivierung (Startphase endet 30.1.2027)

**Pro Monetarisierung jetzt:**
- **CEO:** Bezahlen jetzt für eine kleine Gruppe einschalten („tester“ oder „schule“) und den Schularbeits-Pass für 3,99 € sowie den Matura-Pass für 29 € testen (CEO-07). Ohne echten Preis ist jede Umsatzaussage Spekulation. Die Preise sind ausdrücklich Hypothesen.
- **GRW:** Den Preis bis 15.1. kommunizieren, Bezahlen bis April ermöglichen (GRW-08). Mein Test A5 ist der Schularbeits-Pass. Die Startphase-Mail ginge laut Vorlauf um den 31.12. hinaus, also in den Ferien [Annahme] (GRW-20).

**Pro Aktivierung zuerst:**
- **CPO:** Endet die Startphase hart, verlieren Gratis-Nutzer Übungen, Probetest und Probeschularbeit (CPO-02). Das trifft genau den Kern, den wir gerade reparieren.
- **GRW:** Ich bin gegen ein hartes Ende der Startphase.
- **GRW zur Messung:** Nach der Startphase würde die Gratis-Aktivierung strukturell schwerer, und meine Metrik würde dann Pläne messen statt Aktivierung.

**Moderator – Entscheidung:** Bis **15.1.2027** fällt eine Entscheidung, die drei Dinge verbindet. **Erstens:** Die Startphase endet nicht hart. Entweder wird sie verlängert, oder Übungsseite und Probeschularbeit bleiben für Gratis (CPO-02). **Zweitens:** Ein Preis wird für eine kleine Gruppe sichtbar und kaufbar, als Pass und nicht als Abo (CEO-07, GRW A5). **Drittens:** Die Mitteilung an Nutzer geht nicht in den Ferien hinaus (GRW-20). Ob die Mitteilung „verlängert“ oder „Gratis bleibt so“ lautet, entscheidet Alex. Dafür fehlen Kostendaten (CEO-16). CEO hält auch die Verlängerung für falsch, wenn kein Bezahltest parallel läuft. Deshalb ist der Bezahltest Teil der Entscheidung und kein Zusatz.

### 3.6 KI-Funktionen gegen konkreten Lernnutzen

**Pro KI:**
- **ONB:** Ein kleines Modell macht den ersten Erfolg schnell (ONB-07). Opus für den Erstbau lehne ich ab.
- **CEO:** Die KI-Kosten pro Kopf sinken in der Klasse: einmal bauen, 25-mal lernen.

**Pro Lernnutzen:**
- **LERN:** Übungen sollen aus dem Original entstehen (LERN-06), mit zweitem Prüflauf (LERN-07) und Schulstufe (LERN-09). Probeschularbeiten sollen offene Aufgaben haben statt nur Ankreuzen (LERN-10). Evals sind Pflicht (LERN-20). Nur die Prompts zu verbessern, reicht nicht.
- **CPO:** Schüler-Uploads werden mit dem Lehrkraft-Prompt gebaut (CPO-12, LERN-08). GoodNotes und PowerPoint werden ehrlicher beworben (CPO-13).
- **TXT:** Der Tutor „nicht aus dem Internet“ widerspricht „sucht im Internet“ (UXW-04). „Mia aus deiner Klasse“ als KI ist seit dem 4.12. offen (UXW-12).

**Moderator – Entscheidung:** Ab jetzt muss jede KI-Änderung zeigen, dass sie den Lernnutzen messbar trifft. Das heißt: Evals vor neuen Strecken (LERN-20 als Voraussetzung für D), Schüler-Prompt statt Lehrkraft-Prompt (CPO-12, LERN-08), Schulstufe übergeben (LERN-09). Für den Erstbau prüft ein Kosten- und Qualitätsvergleich, ob ein günstigeres Modell reicht (ONB-05, CEO-16). Dafür gibt es noch keine Messung, und das Gremium entscheidet die Modellwahl nicht blind. Die KI-Kennzeichnung (UXW-12) und der Internet-Widerspruch (UXW-04) sind Textkorrekturen und kommen sofort.

### 3.7 Erklärungen gegen intuitive Bedienung

**Pro Erklärung:**
- **TXT:** Die KI-Zustimmung muss verständlich sein (UXW-01). Fehlertexte brauchen drei Teile: Was ist passiert, warum, was jetzt (Tonalitäts-Leitfaden).
- **LERN:** Wer falsch liegt, braucht Rückmeldung vor der Lösung, also einen zweiten Versuch (LERN-11).

**Pro intuitiv:**
- **UX, ONB, SCH:** Die Tour mit 12–13 Schritten ist kein Onboarding (UX-10, ONB-19, SCH-10). Es gibt drei Onboarding-Systeme parallel (ONB-18).
- **TXT:** Ich bin gegen mehr Hinweistext. Viele Texte erklären nur, was das Design nicht zeigt.
- **DES:** Die Tour ist keine Hilfe.

**Moderator – Entscheidung:** Erklärt wird nur, was rechtlich nötig ist oder einen Fehler auflöst: KI-Einwilligung, Fehlertexte nach dem Drei-Teile-Muster, Elternzustimmung. Alles andere muss sich aus dem Ablauf ergeben. Die Tour schrumpft auf 4 Schritte inklusive Hochladen (UX-10, SCH-10). Von den drei Onboarding-Systemen bleibt eines (ONB-18). Der zweite Versuch vor der Lösung (LERN-11) ist P2, weil er in jede Übungsart eingreift.

### 3.8 Differenzierung gegen vertraute Bedienmuster

**Pro Differenzierung:**
- **CEO:** Prepped unterscheidet sich nur dort, wo Klasse, Lehrkraft und österreichisches Format zusammenkommen.
- **DES:** Visuell über Heft und Haken.
- **TXT:** Österreichischer Ton als Unterscheidungsmerkmal.

**Pro vertraute Muster:**
- **SCH:** Der Maßstab ist ChatGPT. Simulationen und Ähnliches sind für Jonas keine Differenzierung (SCH Widersprüche). „Kein Schummeln. Nur Kapieren.“ spricht Eltern an. Am Vorabend will der Schüler manchmal den Lösungsweg (SCH-20).
- **CEO:** Lernkarten mit „Nochmal / Kann ich“ sind ein Standard, den alle haben. Prepped fehlt er.
- **SCH, CEO-12:** Google-Login ist erwartet.

**Moderator – Entscheidung:** Unterscheiden soll sich Prepped beim **Inhalt** (Termin, eigener Stoff, Notenschlüssel, SRDP), nicht bei der **Bedienung**. Lernkarten, Login, Upload und Fehlermeldung folgen bekannten Mustern. Ob der Tutor-Ton zu SCH-20 passt, bleibt offen. Für die Startseite schlägt CEO-15 vor, nur drei Unterschiede zu bewerben: Klasse und Termin, Stoff deiner Lehrkraft, Probetest mit eurer Notenlogik. CPO will dabei die Lehrkraft nicht zur Voraussetzung machen. Entscheidung: „Stoff von dir, deiner Klasse oder deiner Lehrkraft“, wie in der CEO-Unterzeile.

---

## Runde 4 – Gemeinsame Prioritäten

**Moderator:** Doppelte Einträge sind zusammengeführt. Wo sich die Quellen bei der Priorität widersprechen, steht die Entscheidung dabei.

### 4.1 P0 – vor allem anderen, Ziel: bis Weihnachtsferien bzw. spätestens 15.1.

| # | Maßnahme | Quell-IDs | Aufwand laut Quelle | Anmerkung |
|---|---|---|---|---|
| P0-1 | KI-Einwilligung im Assistenten **vor** dem Upload. Alle Meldungen „Bitte stimme zuerst im Tutor …“ bekommen einen Link mit Rücksprung. | CPO-01, UX-01/02, ONB-01/02, GRW-01/02, UXW-01, SCH-01, CEO-11 | S–M | 8 von 9 Berichten, im Code bestätigt |
| P0-2 | Der Assistent merkt sich seinen Stand (Fach, Fotos) | ONB-03, SCH-02 | S | ONB hatte P1. Hochgestuft, weil es die Folge von P0-1 ist. |
| P0-3 | Falsche Versprechen entfernen: Lernkarten-Wiederholung, Gratis-„Übungen“, „ca. 3 Minuten“ und „28 Sekunden“, Tutor „nicht aus dem Internet“, „Mia“ als Mitschülerin | CEO-01, CPO-03, GRW-06, UXW-03, ONB-04, UXW-04, UXW-12 | S | Mehrere Quellen hatten P1. Hochgestuft, weil es nur Textarbeit ist und Vertrauen bei Eltern und Schulen kostet. |
| P0-4 | Heute nach dem ersten Bau: „Deine Seite ist fertig, hier geht's weiter“, eigener Stoff sichtbar, Kurz-Check zählt. Dazu ein Ergebnis-Screen nach dem Bau. | UX-03, ONB-16, GRW-11, SCH-06, DES-01, UX-26 | S (UX-03), M (DES-01) | |
| P0-5 | Heute für Neue: eine Aufgabe („Lernseite aus deinem Heft“), „Klasse beitreten“ nach hinten, „Mitschrift hochladen“ zeigt auf den richtigen Weg | UX-04, ONB-17, DES-06, UXW-02, CPO-11 (Teil) | S | UXW-02 als P0 übernommen |
| P0-6 | Statistik-Haken in der Registrierung: sichtbar als Einwilligung oder weg | SCH-04, ONB-09, UXW-08 | S | ONB hatte P1. Hochgestuft wegen SCH-Moment 4 (Simulation, nicht beobachtet). |
| P0-7 | Demo: „+ Hochladen“ darf nicht auf 404 führen (Knopf ausblenden oder Beispiel zeigen) | SCH-03, UX-05, ONB-23, GRW-16 | S für die Sofortlösung | Die volle Demo ist P1. |
| P0-8 | Erinnerungen auch für eigene Prüfungen | GRW-03 | S | Rückkehr-Anker der Prüfungs-Strategie, seit 4.12. offen |
| P0-9 | Entscheidung zur Startphase bis 15.1.: kein hartes Ende, kleiner Bezahltest, Mitteilung nicht in den Ferien | CPO-02, GRW-08/20, CEO-07 | Entscheidung, Umsetzung M | |
| P0-10 | Funnel-Ereignisse für `erste-seite`, Upload-Fehler, Bau, erste Frage. Schulbezug beendet die Messung nicht mehr. | GRW-04/10, CPO-09, ONB-24, CEO-04 | M | Die Quellen hatten P1. Hochgestuft, weil ohne Messung weder Pilot noch Startphase-Entscheidung überprüfbar sind. GRW stimmt zu, CPO auch. |

**Nicht als P0 übernommen, mit Gegenstimme:**
- LERN-01 Lernkarten-Bewertung (LERN: P0, hier P1)
- LERN-02 Karteikasten (LERN: P0, hier nach dem Pilot)
- LERN-20 Evals (LERN: P0, hier P1, aber Voraussetzung für den Blitz-Check)
- DES-02 Hochladen am Handy (DES: P0, hier P1 zusammen mit UX-08)

### 4.2 P1 – Jänner bis März 2027

| # | Maßnahme | Quell-IDs |
|---|---|---|
| P1-1 | Vollständige österreichische Fächerliste in Assistent, Hochladen und Prüfung. Fach als Pflichtfeld markieren. | UX-12, SCH-07, CPO-06, CEO-11 |
| P1-2 | Checkliste und Merkzettel auf dem Server speichern | CPO-06, UX-13 |
| P1-3 | Registrierung: E-Mail und Passwort, Google oben für alle ab 14, Schulfelder nach hinten | ONB-08/10, UX-14, GRW-09, SCH-08, CEO-12 |
| P1-4 | Cookie-Banner: verdeckt keinen CTA, Kurztext ehrlich | UX-19, ONB-12, DES-03, GRW-05, UXW-11, SCH-14 |
| P1-5 | KI-Fehler nach spätestens 90 s mit „Nochmal versuchen“ und verständlichem Text, Dollar-Budget nicht zeigen | UX-09, SCH-09, UXW-06, DES-21, GRW-07 |
| P1-6 | Erstbau: Warteschlange so, dass der erste Bau nicht hinter allen anderen wartet. Kosten und Modell messen. | ONB-05, CEO-16 |
| P1-7 | Die erste Seite enthält garantiert Übungen mit Eingabe | ONB-06, SCH-12 |
| P1-8 | Blitz-Check (Variante D) mit Wörtlich-Regel, Melden-Knopf und Eval-Stichprobe. Dafür fällt „Probier's gleich“ weg. | ONB-07, LERN-07/20, ONB-15 |
| P1-9 | Lernkarten mit „Nochmal / Kann ich“ und Fälligkeit. Dafür fallen Tagesziel und Serie weg. | LERN-01, CEO-02, CPO-07, LERN-14 |
| P1-10 | Fehlerheft-Schlupfloch schließen | LERN-04 |
| P1-11 | Bereit-Wert: Anschauen zählt nicht als Können, aktueller Stand statt Bestwert | LERN-05 |
| P1-12 | Bau-Prompt: Schüler-Prompt, Original als Quelle, Schulstufe, Heft-Fehler kennzeichnen | CPO-12, LERN-06/08/09 |
| P1-13 | Evals für Inhaltsqualität und zweiter Prüflauf für Lösungen | LERN-20, LERN-07 |
| P1-14 | Probeschularbeit mit offenen Aufgaben | LERN-10 |
| P1-15 | Prüfungsseite als Zentrale mit **einem** Plan statt drei Planern | CPO-08, LERN-13 |
| P1-16 | Heute für erfahrene Nutzer: 5 Module bzw. drei Zonen | CPO-05, UX-11, DES-05, LERN-17 |
| P1-17 | Navigation: „Lernen“ mit höchstens 5 Punkten, „Dein Stoff“ als ein Ort, Spezialwerkzeuge verborgen | UX-06/07, CPO-04, CEO-10, UXW-17, SCH-13, DES-09/10, UX-16 |
| P1-18 | Mitschrift in Hochladen zusammenführen | CPO-11, UX-15 |
| P1-19 | Hochladen-Formular: Upload oben, am Handy sichtbar, weniger Felder | UX-08, DES-02, SCH-17 |
| P1-20 | Ein Onboarding statt drei, Tour mit 4 Schritten | ONB-18/19, UX-10, SCH-10 |
| P1-21 | Positionierung: Unterzeile mit Termin vorn, Hero mit einem Weg | CPO-14, CEO-03, UXW-07, DES-13, GRW-17 |
| P1-22 | Glossar G1–G33 in der App umsetzen | UXW-05, CPO-18, UX-21 |
| P1-23 | Demo mit vorgefertigtem Beispielblatt | UX-05, CEO-13 |
| P1-24 | Rückblick nach der Prüfung („Wie ist's gelaufen?“) | CEO-06, CPO-17, LERN-21 |
| P1-25 | Unter 14: kein 404, ehrlicher Weg zur Elternzustimmung | ONB-20, GRW-18, UX-20 |
| P1-26 | Fokusring und ein Token-Set | DES-04, DES-07 |
| P1-27 | Freeze-Regel „1 neu = 1 raus“ einführen | CPO-10 |
| P1-28 | Marktplatz 2027/28 vorbereiten: Rechtsform, OeAD-Kriterien (Papierarbeit) | CEO-09 |
| P1-29 | Klasse ohne Lehrkraft (Gruppe vom Typ „Klasse“) | CEO-05 — **strittig, siehe Runde 6** |

Bei einer Person ist diese Liste nicht in drei Monaten zu schaffen. Die Reihenfolge innerhalb von P1 lautet deshalb: P1-1 bis P1-7 (Aktivierung), dann P1-8, P1-9, P1-13 (Lernkern), dann der Rest.

### 4.3 Sofort löschen

- `/fuer-firmen` (CPO-16)
- Tagesziel und Serie, „In Folge“ (CPO REMOVE, LERN-14)
- Merkzettel-Dublette im Menü (CEO Abschnitt 17, UX-06)
- „Sacré Coeur? Hier anmelden“ auf der allgemeinen Anmeldeseite (UX-28, UXW-22)
- Video-Platzhalter „Video kommt bald“ (DES-16)
- „BETA – Du bist Tester“ achtfach (UXW-13); stattdessen „Neu“ (Glossar)
- Werbetext „Was du nicht kannst, kommt öfter“ für Lernkarten (CEO-01)
- „ca. 3 Minuten“, solange der Blitz-Check nicht steht (ONB-04)
- Mini-Quiz „Probier's gleich“ mit fremdem Mathe-Stoff, sobald D läuft (ONB-15)

### 4.4 Sofort vereinfachen

- Registrierung (ONB-08/09, UX-14)
- Heute für Neue (UX-04, DES-06)
- Tour (UX-10)
- „Lernen“-Menü (UX-06)
- Übungen-Hub (DES-09, UX-16)
- Hero auf einen Weg (DES-13, GRW A3)
- Registrier-CTAs der Startseite (GRW-17)
- Pläne und Produktnamen (UXW-16, UX-24)
- Konto-Check ohne rote Punkte für Passkey und 2FA (UX-23)
- Erfolgsseite mit nur einer Hauptaktion „Lernseite öffnen“ (UX-26)

### 4.5 Unbedingt behalten

- Hero-Frage „Schularbeit am Freitag? …“ (CPO, CEO, TXT, SCH)
- Fehlerheft mit Leitner-Stufen und Kurz-Revanche (LERN, CEO, GRW)
- Prüfung als Objekt mit Notenschlüssel, Checkliste und Erinnerungen 7/3/1 (CEO, CPO)
- Probeschularbeit und Probe-Matura im österreichischen Format (CEO), mit LERN-10 verbessern
- Gruppen-Pass und Klassen-Puls (GRW, CEO)
- Elternzustimmung unter 14 für alle (CEO Abschnitt 16)
- Assistent-Schritt „Lernst du für etwas Bestimmtes?“ mit Datum (UX A04 „vorbildlich“)
- Notenrechner als SEO-Einstieg (CEO)
- Website-Ton (TXT)
- PostHog-EU-Basis (GRW)
- Name „Prepped“ (CEO-17)

### 4.6 Neu entwickeln (nur diese)

1. Blitz-Check (ONB-07), mit den Bedingungen von LERN
2. Lernkarten-Wiederholung (LERN-01, CEO-02)
3. Evals (LERN-20)
4. Rückblick nach der Prüfung (CEO-06)
5. Funnel-Ereignisse (GRW-04)
6. Demo mit Beispielblatt (UX-05, CEO-13)
7. Ergebnis-Screen nach dem Bau (DES-01)
8. Bedingt: Klasse ohne Lehrkraft (CEO-05)

### 4.7 Vorerst NICHT entwickeln

- Variante B ohne Konto (ONB, gegen SCH-05)
- Native Apps, LMS-Integrationen, Expansion nach Deutschland, menschlicher Tutor-Chat (CEO 13.3)
- Neue Simulationen, Challenges, Avatar und Podcast-Varianten (CEO, CPO)
- Ausbau des Freunde-Programms (CPO, GRW-14 nur Reparatur)
- Karteikasten für alle Items und prüfungsgebundene Intervalle (LERN-02, LERN-03), erst nach dem Pilot
- Neue Markenlinie und Füllerblau (DES)
- Apple-Login (CEO-12)
- B2C-Ausbau für unter 14 (CEO)
- A/B-Tests, bevor gemessen wird (GRW-04 als Voraussetzung)

---

## Runde 5 – Gesamtbewertung

**Moderator:** ONB, GRW, TXT und CEO haben keine Gesamtnote vergeben. Für ihre Dimensionen setze ich eine Moderator-Note und begründe sie nur mit ihren Befunden. Diese Noten sind weicher als die der Fachleute.

| Dimension | Fachnote | Konsolidiert | Begründung | 4.12. (vergleichbarer Bereich) |
|---|---|---|---|---|
| Produkt | CPO 4,0 | **4,0** | Bausteine wie Prüfung, Fehlerheft und Erinnerungen sind besser verbunden als am 4.12., aber die Schalter haben sich verdoppelt und die Startphase hat keinen Preis | 3,5 |
| UX | UX 5,0 | **4,5** | UX-Teilwerte: Aktivierung 4,3, USP 4,2. Der Kernweg ist für alle blockiert (8 Funde). SCH sieht dieselben Abbruchstellen. UX selbst bleibt bei 5,0 (Dissens). | 5,0 |
| Onboarding | keine | **3,5** | TTFS 7–13 min statt „3 min“ und nicht garantiert (ONB-04/06), 29 Klicks, P0-Fehler im ersten Upload, drei Onboarding-Systeme | – |
| Design | DES 5,5 | **5,5** | Fokusring unverändert 1,48:1, zwei Designsprachen, kein Ergebnis-Screen | 6,0 |
| Conversion | keine | **4,0** | Messbasis besser, aber Aktivierung ungemessen (GRW-04), Banner über dem CTA, kein Preis, Demo-404 | 4,0 (Wachstum) |
| Texte | keine | **5,5** | Website stark und österreichisch, App mit Begriffschaos und 196 Stellen, 2 P0 (UXW-01/02) | – |
| Lernwirkung | LERN 5,5 | **5,5** | Fehlerheft-Schleife gut, Lernkarten ohne Wiederholung, keine Evals, Bereit-Wert irreführend. Alles nur am Mock geprüft. | 5,0 |
| Wettbewerbsposition | keine | **3,5** | Kein Burggraben heute, nur angelegt; Funktionsbreite zählt 0 (CEO Abschnitt 10), Knowunity und Gemini haben aufgeholt, Marktplatz verpasst, keine Zahlungsdaten | 4,0 (Strategie) |

**Gewichtung (offen begründet):**
- Produkt 20 %
- Wettbewerbsposition 20 %
- Onboarding 15 %
- Lernwirkung 15 %
- UX 10 %
- Conversion 10 %
- Design 5 %
- Texte 5 %

Warum so: Produkt und Position entscheiden, ob Prepped überhaupt einen Grund zur Existenz hat. Onboarding und Lernwirkung entscheiden, ob ein Schüler bleibt und ob es ihm nützt. Design und Texte wirken über die anderen Dimensionen und werden sonst doppelt gezählt.

**Ergebnis:**
- 4,0 × 0,20 = 0,80
- 3,5 × 0,20 = 0,70
- 3,5 × 0,15 = 0,525
- 5,5 × 0,15 = 0,825
- 4,5 × 0,10 = 0,45
- 4,0 × 0,10 = 0,40
- 5,5 × 0,05 = 0,275
- 5,5 × 0,05 = 0,275

**Gewichtet 4,25, gerundet 4,3/10.** Ungewichtet sind es 4,5/10.

**Vergleich mit dem 4.12. (4,69/10):** Die Zahlen sind nicht direkt vergleichbar. Am 4.12. bewerteten 14 Fachbereiche, darunter Architektur, QA, Sicherheit, KI-Engineering und Performance, die tendenziell höher lagen (Cluster Technik 5,07). Heute fehlen diese Bereiche, und Onboarding und Texte sind neu. Vergleichbar sind sechs Dimensionen: Produkt, UX, Design, Lernen, Wachstum/Conversion und Strategie/Position. Ihr Mittel lag am 4.12. bei **4,58**, heute bei **4,50**. **In zwölf Tagen mit 49 neuen Schaltern hat sich die Produktqualität insgesamt nicht verbessert.** Produkt und Lernwirkung haben sich je um 0,5 verbessert, Design und Position je um 0,5 verschlechtert. Bei UX steht es 0 oder −0,5, je nachdem, wessen Note man nimmt.

**UX:** Ich widerspreche der 4,5. Meine 5,0 enthält den Einwilligungsfehler schon. Wird er einer einzigen Dimension angelastet, zählt er doppelt, nämlich in UX und Onboarding.

**Moderator:** Der Einwand ist berechtigt. Mit UX 5,0 läge das gewichtete Ergebnis bei 4,30, also unverändert gerundet 4,3. Ich bleibe bei 4,5 und halte den Dissens fest.

**GRW:** Conversion 4,0 ist gnädig. Ohne Aktivierungsmessung kennt niemand die Conversion. Die Note bewertet die Voraussetzungen, nicht das Ergebnis.

**CEO:** 3,5 für die Position halte ich für fair. Mehr kann es erst geben, wenn eine Klasse belegt gemeinsam lernt.

**SCH:** Meine Schulnote 3 bis 4 passt zur 4,3. Ich rechne sie aber nicht um. Sie ist eine Simulation.

---

## Runde 6 – Offener Dissens

1. **Klasse als Standardweg oder Einzelweg als Standard.** CEO: Klasse zuerst (Option B, CEO-05). UX, SCH und GRW: Einzelaktivierung zuerst, Schulsignale schrecken Einzelne ab (SCH-11, UX-04). Der Moderator legt nur die Reihenfolge fest. Das Ziel entscheidet der Pilot.
2. **Priorität von CEO-05 (Klasse ohne Lehrkraft, M).** CEO: P1. CPO und GRW: erst, wenn die Messung Klassen erfasst (GRW-10). Ungeklärt.
3. **Lernkarten-Wiederholung als P0 oder P1.** LERN: P0 (LERN-01/02). Moderator: P1, der Text bleibt P0.
4. **Evals als P0.** LERN: P0 (LERN-20). Moderator: P1, aber Voraussetzung für D.
5. **Variante B (ohne Konto).** SCH: P1 (SCH-05). ONB und Moderator: vorerst nicht.
6. **UX-Note 5,0 oder 4,5.** Siehe Runde 5.
7. **Neue Markenlinie (Füllerblau).** DES: P2 bis P1. Moderator: nach dem Pilot. CEO: kein Rebrand.
8. **Startphase verlängern oder Funktionen gratis lassen.** CPO: beide Wege möglich. CEO: Bezahltest jetzt, sonst ist eine Verlängerung falsch. GRW: kein hartes Ende, Preis bis 15.1. Die konkrete Variante entscheidet Alex.
9. **Hero-Wort „Passt.“ oder „Fang heute an.“** TXT will testen. Die Mehrheit will behalten. Test erst mit Messung.
10. **Fokus Lernfächer oder Mathe.** CEO: Lernfächer halten, Mathe zieht herein. Kein anderer Bericht hat das geprüft. Es bleibt eine Annahme des CEO.
11. **Tutor-Ton „Kein Schummeln“.** SCH-20: spricht Eltern an. Kein Bericht verteidigt den Text ausdrücklich. Offen, weil die Zielgruppe „Eltern zahlen“ (CEO Abschnitt 12) dafür spricht.
12. **Modell für den Erstbau.** ONB: kein Opus für den Erstbau. CEO: Kosten messen. LERN: Qualität vor Kosten. Ohne Messung nicht entscheidbar.
13. **Zweiter Versuch vor der Lösung (LERN-11).** LERN: wichtig. Moderator: P2 wegen Eingriffstiefe.

---

## Runde 7 – Empfehlung: Onboarding-Variante und strategische Richtung

### 7.1 Onboarding

**Moderator:** Empfohlen wird ONBs **Variante D auf Basis von A, mit dem Termin-Teil aus C**. Das Ziel lautet:
Landing → kurze Registrierung (oder Google) → **KI-Einwilligung im Ablauf** → Fach, Schulstufe, Termin (freiwillig) → Foto → Blitz-Check mit 3 Fragen → die große Seite baut im Hintergrund → Heute zeigt „Deine Seite ist fertig“ und die Prüfung.

ONB schätzt 7 Klicks und 60–110 s bis zur ersten eigenen Frage. Heute sind es 29 Klicks und 7–13 Minuten.

**Reihenfolge:**
1. Zuerst P0-1 bis P0-7. Damit funktioniert Variante A auch ohne D. ONB schätzt dann 8–10 Klicks und 5–9 Minuten.
2. Danach D als Experiment mit LERNs drei Bedingungen. Gemessen wird nach P0-10.

**Gegenstimmen:**
- **SCH:** Auch D verlangt ein Konto vor dem ersten eigenen Foto. ChatGPT tut das nicht. Variante B bleibt aus Schülersicht der bessere Einstieg.
- **LERN:** D darf nicht starten, bevor eine Eval-Stichprobe zeigt, dass ein kleines Modell auf echten Heftfotos richtige Fragen stellt.
- **CPO:** D ist eine neue Funktion. Ich trage sie nur mit „Probier's gleich“ als Gegenstück mit.
- **CEO:** D ist ein Einzelweg. Für Klassen braucht es zusätzlich „Stoff der Klasse übernehmen“ ohne eigenen Bau. Das spart dort KI-Kosten.

### 7.2 Strategische Richtung

**Moderator (Partei):** Empfohlen wird **„Prüfung im Zentrum, Einzelweg repariert, Klasse als Pilot“**.

- **Produkt.** Zentrales Objekt ist die Prüfung, egal von wem sie kommt (CPO-08, CPO-16). Der Ablauf lautet Termin → Stoff → Üben → Probetest → Rückblick (CEO 13.2, CPO-17).
- **Zielgruppe.** Oberstufe ab 14 (CEO). Unter 14 nur über Schulen, im B2C kein Ausbau.
- **Kanal.** Bis Ende Jänner werden Einzelaktivierung und Messung repariert. Danach folgt der Klassenpilot nach CEO Option B mit festen Schwellen. CEO nennt dafür 4 Schwellen, etwa „≥ 40 % einer Klasse lernen an ≥ 3 Tagen vor der Schularbeit“, als Hypothesen. Der Zeitplan rutscht dadurch. Der Pilot sollte bis **Ende April** laufen statt bis Ende März, weil er erst später messbar startet. Das ist eine Moderator-Ableitung aus GRW-10 und CEO-04.
- **Umfang.** Der Freeze gilt. Zwei Drittel der Schalter kommen aus der Navigation (CEO), Code bleibt erhalten.
- **Geld.** Bis 15.1. wird entschieden: kein hartes Ende der Startphase, kleiner Bezahltest mit Pässen (CEO-07, GRW-08).
- **Positionierung.** Die Headline bleibt. Die Unterzeile stellt den Termin vor den Stoff. Auf der Startseite stehen drei Unterschiede (CEO-15). Die Arbeitshypothese „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ wird **nicht** übernommen. CPO, CEO und TXT widersprechen ihr: Sie beschreibt die Kategorie, und „dein Stoff“ allein haben Knowunity und Gemini auch.
- **Parallel als Papierarbeit.** Marktplatz 2027/28 (CEO-09), Rechtsform mit rechtlicher Beratung. Alex ist minderjährig oder Schüler. Die Geschäftsfähigkeit muss geprüft werden (CEO 13.3).
- **Kapazität.** Ein Schüler-Gründer hat in den eigenen Prüfungswochen keine Zeit. Release-Stopps sollten in diese Wochen gelegt werden, und der Betrieb muss ohne Eingriff laufen (CEO 13.3).

**Gegenstimmen:**
- **CEO:** Die Richtung ist richtig, aber zu vorsichtig. Wer die Klasse erst nach der Reparatur angeht, verliert die Schularbeits-Saison Februar und März. CEO-05 gehört parallel in den Jänner.
- **UX und SCH:** Auch der Pilot darf Neue ohne Klasse nicht in eine Schul-App führen. „Klasse beitreten“ bleibt zweitrangig, solange der Einzelweg nicht belegt funktioniert.
- **GRW:** Einverstanden, unter einer Bedingung: Der Pilot startet erst, wenn `hatSchulbezug` die Messung nicht mehr beendet. Sonst ist er wertlos.
- **LERN:** Einverstanden. Aber der Satz „Bis zur Schularbeit sitzt's“ darf erst auf die Website, wenn Lernkarten wiederholt werden und der Bereit-Wert ehrlich ist.
- **DES:** Einverstanden, aber Barrierefreiheit (DES-04) gehört nicht in „später“. Sie ist seit dem 4.12. offen.

**Moderator – Schluss:** Kein Bericht hat eine echte Nutzerreaktion gesehen. Alle Prioritäten beruhen auf Code, Rundgang und Simulation. Der wichtigste Satz dieses Protokolls ist deshalb P0-10: Ohne Messung lässt sich keine der hier getroffenen Entscheidungen im Februar überprüfen.
