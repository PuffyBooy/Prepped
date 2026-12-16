# Agent 6 – UX Writing & Brand Strategy: Prepped (Stand 16.12.2026)

Rolle: Senior UX Writer & Brand Strategist. Geprüft wurden alle sichtbaren Texte der öffentlichen Website (live, `texte-web/*.txt`, Screenshots `shots/web/`), der angemeldeten App (`rundgang.md` Abschnitt 11, `texte/*.txt`, Screenshots `shots/app/`) und die Sprachdateien im Code (`app/landing-texte.ts`, `app/heute-texte.ts`, `app/heute-dran-texte.ts`, `app/heute-interaktiv-texte.ts`, `app/demo/texte.ts`, `app/erste-seite/texte.ts`, `app/hochladen/texte.ts`, `components/StoffTexte.ts`, `components/tour-texte.ts`, `lib/navigation.ts`, `lib/texte/rahmen.ts`, Fehlermeldungen per grep nach „Bitte“, „Fehler“, „konnte nicht“ in `app/`, `lib/`, `components/`). Dazu zwei Ratgeber-Artikel als Stichprobe (`ratgeber_schularbeit-vorbereiten.txt`, `ratgeber_matura-countdown.txt`).

Kennzeichnung: **[Beobachtung]** = im Text, Screenshot oder Code belegt · **[Annahme]** = meine Einschätzung ohne Nutzerdaten · **[Empfehlung]** = mein Vorschlag.

**Grenzen dieser Prüfung**
- Kein Nutzertest. Wie Schüler:innen die Texte verstehen, ist hier abgeleitet, nicht gemessen [Annahme].
- KI-Texte (Tutor-Antworten, Lernseiten) sind im Test ein Mock („P75 …“) und werden nicht bewertet.
- Zwei Abweichungen kommen vermutlich aus der lokalen Testinstanz, nicht aus der Produktion: das Startphasen-Datum (App lokal „bis 31.8.2027“ = Code-Vorgabe `lib/plaene.ts:42`, Website live „bis 30. Jänner 2027“) und die Fächerliste beim Hochladen (lokal nur Chemie, Biologie, Latein, Mathematik). Ich bewerte beides nur als Text-Risiko, nicht als bestätigten Fehler.

---

## 0 Kurzurteil

[Beobachtung] Die Website-Texte sind über dem Niveau typischer Start-up-Seiten: kurze Sätze, österreichisches Vokabular („Schularbeit“, „Jänner“, „Hausübung“, „Hakerl“, „Angaben“, „Was brauche ich für den Zweier?“), ein grep nach typischen KI-Marketingfloskeln („nahtlos“, „revolutionär“, „mühelos“, „im Handumdrehen“, „next level“) findet **0 Treffer**. Germanismen („Januar“, „Abitur“, „Klassenarbeit“, „Hausaufgabe“) kommen im deutschen Text **nicht vor** (grep über `app/`, `lib/`, `components/`: nur in englischen Sprachdateien). Das bleibt eine Stärke.

[Beobachtung] Die App-Texte sind deutlich schwächer. Die drei Hauptprobleme:

1. **Ein Ding, viele Namen.** Für das, was man hochlädt, stehen „Stoff“, „Unterlagen“, „Material“, „Lernstoff“, „Mitschrift“. Für ein Upload-Paket stehen „Lernstapel“, „Stapel“, „Lernseiten bauen“. Für die Probe vor der Prüfung stehen „Probetest“, „Probeschularbeit“, „Probe-Schularbeit“, „Probe-Matura“. „Mitschrift hochladen“ bedeutet an einer Stelle „daraus baut Prepped Lernseiten“ und an einer anderen „die Datei geht an die Lehrkraft oder an den Admin“ (`texte/leer-mitschriften.txt`). Wer neu ist, kann das nicht auseinanderhalten.
2. **Die App spricht über sich selbst statt mit dem Nutzer.** Interne Begriffe kommen ungefiltert an: „Admin“, „Baukasten“, „Bausteine“, „Schalter“, „KI-Budget (… $)“, „Fehler der KI (?)“, „Du bist Tester“, „Stufe 0/4“, „Mittel aus deinen Themen“. Rechtstexte stehen dort, wo eigentlich der nächste Schritt hingehört (Hochladen: 4 Regeln plus 61 Wörter Einleitung vor dem ersten Feld).
3. **Versprechen und Produkt passen nicht überall zusammen.** Die Startseite verspricht Gratis „Lernseiten, Lernkarten, Übungen“, die Preistabelle sagt „Beim Hochladen auch Übungen und Probetests bauen – Gratis: –“. Die Funktionsseite sagt über den Tutor „Nicht mit irgendwas aus dem Internet“, die App-Tour sagt „Für Aktuelles oder Quellen sucht er selbst im Internet“. Das kostet Glaubwürdigkeit, und zwar genau bei Eltern und Lehrkräften, die solche Widersprüche lesen.

**Vergleich mit dem Audit vom 4.12.2026** (`/mnt/project-files/audit/05_design_ux_review.md` §2.9)
- Besser: Die Login-Sperrmeldung ist jetzt deutsch („Zu viele Versuche. Bitte warte ein paar Minuten.“, `app/login/texte.ts:13`). Die Stimme der Website ist erhalten geblieben.
- Unverändert offen: „Mia aus deiner Klasse (die KI)“ steht weiterhin da (`app/uebungen/texte.tsx:142`). Das KI-Budget wird weiter in Dollar angezeigt (`lib/ki-bau.ts:101`). Der KI-Hinweis vor dem Tutor ist weiter ein langer Rechtstext (`texte/s1-13-tutor-ki-hinweis.txt`). Das Glossar „ein Wort pro Ding“ wurde nicht umgesetzt.
- Neu dazugekommen: Mit den neuen Funktionen sind neue Begriffe gekommen („Dranbleiben“, „Kurz-Revanche“, „Wissenslandkarte“, „Gruppen-Pass“, „Duo“, „Schularbeits-Pass“, „Startphase-Ticket“, „Gründer-Plus“, 8× „BETA“ mit „Du bist Tester“). Die Begriffsverwirrung ist dadurch größer geworden, nicht kleiner.

---

## 1 Glossar-Vorschlag: ein Begriff pro Konzept

Regel: Das Wort in Spalte 2 ist das einzige, das in Überschriften, Knöpfen, Menüs, Fehlermeldungen und auf der Website vorkommt. Die Wörter in Spalte 3 verschwinden aus der Oberfläche (im Code dürfen sie bleiben).

| # | Konzept | **Ein Begriff** | Nicht mehr verwenden | Begründung / Beleg |
|---|---|---|---|---|
| G1 | Inhalt aus dem Unterricht, den man lernt | **Stoff** | Material, Lernstoff, Unterlagen (außer im Rechtstext), Mitschrift als Sammelbegriff | „Stoff“ ist das Wort der Zielgruppe („Was kommt dran?“, „Stoffgebiet“). Es kommt in den Texten heute 478× vor, „Unterlagen“ 71×, „Lernstoff“ 38× (Zählung über `texte/*.txt` + `texte-web/*.txt`). |
| G2 | Eine Datei/ein Foto | **Foto** bzw. **Datei** | Unterlagen, Material | konkret statt abstrakt |
| G3 | Ein Hochlade-Vorgang mit bis zu 50 Dateien | **Upload** | Lernstapel, Stapel | „Stapel“ ist eine Erfindung von Prepped. Niemand sagt „Ich hab heute zwei Stapel gemacht“. „Upload“ verstehen 14–19-Jährige ohne Erklärung [Annahme]. Belege: „0 von 20 Stapeln diesen Monat“ (`components/StoffTexte.ts:110`), „3 Lernstapel pro Monat“ (`app/landing-texte.ts:214`). |
| G4 | Das, was aus einem Upload entsteht (Container) | **Thema** | Seite (als Oberbegriff), Lernseiten (als Oberbegriff) | In der App ist ein Thema der Container für Lernseite, Lernkarten, Übungen, Probeschularbeit. „Lernseiten bauen“ als Seitentitel verschleiert das. |
| G5 | Die Zusammenfassungsseite | **Lernseite** | Stoff-Zusammenfassung, Zusammenfassung, Seite | „Seiten: Zusammenfassung, Lernkarten …“ (`texte/leer-hochladen.txt`) vs. „Lernseite“ überall sonst |
| G6 | Karteikarten | **Lernkarten** | Karten (allein), Begriffe | bleibt, ist schon konsistent |
| G7 | Übungsaufgaben (jede Art) | **Übungen** | Übungsset, KI-Übungen, Eigene Übungen mit KI, Set | „Neues Übungsset“, „Übungsset bauen“, „KI-Übungen“, „Eigene Übungen mit KI“ stehen für dasselbe. Liste heißt dann „Deine Übungen“. |
| G8 | Probe unter Prüfungsbedingungen (Uhr, Punkte, Note) | **Probeschularbeit** (zusammengeschrieben) | Probetest, Probe-Schularbeit | Heute 4 Schreibweisen: „Probetest“ (Website, Thema-Seite), „Probeschularbeit“ (Menü), „Probe-Schularbeit“ (Fehlerheft, Ratgeber), „Prüfungsmodus“ (Hilfe). Für Tests reicht der Untertitel „auch für Tests“. |
| G9 | Probe für die Matura | **Probematura** | Probe-Matura | In Österreich ist „Probematura“ das übliche Schulwort [Annahme, verbreitete Schulpraxis] |
| G10 | Termin, für den man lernt | **Prüfung** (Oberbegriff), konkret **Schularbeit**, **Test**, **Wiederholung**, **Mündliche Prüfung** | SWH, Termin (allein) | „SWH“ (`app/heute-texte.ts:7`) ist kein allgemein verständliches Kürzel; „SA“ und „HÜ“ dagegen schon |
| G11 | Liste dessen, was drankommt | **Checkliste** | „Das kommt dran“, „Was kommt dran?“ als Bereichsname | Checkliste ist auf Website und App das Hauptwort, bleibt |
| G12 | Verteilung der Themen auf die Tage bis zur Prüfung | **Lernplan** | Dranbleiben | Menüpunkt „Dranbleiben“ öffnet eine Seite mit dem Titel „Lernplan bis zur Prüfung“ (`texte/s2-21-dranbleiben.txt`) |
| G13 | Prozentwert „wie weit bin ich“ | **bereit (… %)** | „Bereit für die Tests“, „Mittel aus deinen Themen“ | einheitlich „So bereit bist du“ |
| G14 | Falsche Antworten zum Wiederholen | **Fehlerheft** | – | gut, bleibt |
| G15 | Einzelne Wiederholung eines Fehlers | **Revanche** | Fehler-Training, Kurz-Revanche, Training | „Kurz-Revanche“ ist ein gutes Wort, aber daneben steht „Fehler-Training“ für dasselbe |
| G16 | KI-Assistent | **Tutor** (Navi), beim ersten Auftreten **KI-Tutor** | „Mia“, „ich“ in Systemtexten | KI nie als Person oder Mitschülerin ausgeben |
| G17 | Unterhaltung mit dem Tutor | **Chat** | Gespräch | „Meine Chats“ (Menü) vs. „+ Neues Gespräch“, „Noch keine Gespräche“ (Tutor) |
| G18 | Wer handelt im Produkt | **Prepped** | „die KI“ (in Handlungssätzen), „ich“ (in Systemtexten) | „Die KI baut…“, „Ich baue deine Seite…“, „Prepped baut…“ stehen nebeneinander. „KI“ gehört in die Offenlegung, nicht in jeden Satz. |
| G19 | Zustimmung zur KI-Verarbeitung | **KI-Zustimmung** | Hinweis zur KI, KI-Erlaubnis, Einwilligung, „im Tutor zustimmen“ | Gilt für alle KI-Funktionen, nicht nur den Tutor |
| G20 | Lehrperson | **Lehrkraft** | Lehrer, Lehrer:in | „Fragen für den Lehrer“ (`app/fragen/texte.ts:12`), „Lehrer:in?“ (Startseite) |
| G21 | Selbst gegründete Lerngemeinschaft | **Gruppe** | Lerngruppe (als zweiter Name), Crew | |
| G22 | Echte Schulklasse mit Lehrkraft | **Klasse** | Kurs (für Schüler:innen) | Für Schüler:innen reicht „Klasse“ + Fachname („Mathe in der 6B“). „Kurs“ bleibt ein Lehrkraft-Wort. Dass `/gruppen` eine Erklärbox „Gruppe, Klasse, Kurs – was ist was?“ braucht, zeigt das Problem. |
| G23 | Code, um in eine Klasse zu kommen | **Klassen-Code** | Code von Lehrkraft oder Schule, Code der Gruppe | Gruppen bekommen einen **Einladungslink** |
| G24 | Code aus der Bestätigungs-Mail | **Bestätigungscode** | Anmelde-Code, 6-stelliger Code | |
| G25 | Code, der die Schulzugehörigkeit bestätigt | **Schul-Code**, aber nicht bei der Registrierung | – | dritter Code im selben Formular (s. TXT-046) |
| G26 | Aufgabenblätter der Lehrkraft zum Abhaken | **Hausübungen** | Abgaben, Aufgabenblätter | „Hausübung“/„HÜ“ ist das österreichische Schulwort und steht schon in Demo und FAQ |
| G27 | Benutzerkonto | **Konto** | Account | „Konto anlegen“ (Titel) vs. „Account anlegen“ (Knopf) auf derselben Seite |
| G28 | Gratis/Plus/Schule | **Plan** (Gratis, Plus, Schul-Plan) | Mitgliedschaft, Ticket, Pass (außer Gruppen-Pass) | Menü „Mitgliedschaft“ → Seite „Dein Plan“ → URL `/konto/plan` |
| G29 | Bonus für frühe Anmeldung | **Früh-dabei-Bonus** | Gründer-Vorteil, Gründer-Plus, „als Gründer:in“ | Schüler:innen sind keine Gründer:innen. Das Wort beschreibt Alex, nicht die Nutzer. |
| G30 | Neue, noch wackelige Funktion | **Neu** | BETA, „Du bist Tester“ | |
| G31 | Wer bei Prepped antwortet | **das Prepped-Team** | Admin | „sag dem Admin Bescheid“ (`app/heute-texte.ts`, `fehler.text`) |
| G32 | Editor für Lernseiten (Lehrkraft) | **bearbeiten** | Baukasten (in Texten an Schüler:innen und auf der Website) | |
| G33 | Gratis | **gratis** | kostenlos (außer im Knopf „Kostenlos starten“, der darf bleiben) | |

---

## 2 Tabelle aller problematischen Texte

Spalten wie verlangt: ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text. Quelle steht in der Spalte „Seite“ (Datei bzw. Screenshot). Reihenfolge nach Priorität der Bereiche: Startseite → Registrierung/Login → Heute → Hochladen → Fehlermeldungen → Leerzustände → Preise → übrige App → übrige Website.

### 2.1 Startseite (prepped.at, `texte-web/start.txt`, `app/landing-texte.ts`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-001 | Startseite, Hero-Headline | „Schularbeit am Freitag? Passt.“ | Die Frage ist stark (österreichisch, konkret, Termin = echter Unterschied zur Konkurrenz). „Passt.“ verspricht ein Ergebnis ohne Mechanismus und wirkt bei Unterstufe wie „wird schon“. Auf dem Handy verdeckt der Cookie-Banner „Passt.“ und die Subline ganz (`shots/web/start-handy-fold.png`). | „Schularbeit am Freitag? Fang heute an.“ (Alternativen in Teil 3) |
| TXT-002 | Startseite, Hero-Subline | „Mach ein Foto vom Stoff. Prepped baut daraus Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist.“ | „Übungen“ beim Hochladen gibt es nur mit Plus (Preistabelle: „Beim Hochladen auch Übungen und Probetests bauen – Gratis: –“; Code `SEITEN_ARTEN_GRATIS`, `lib/stoff-bau.ts:121`). Nach der Startphase ist der Satz für Gratis falsch. „Foto vom Stoff“ ist unbestimmt. | „Fotografier dein Heft oder Arbeitsblatt. Prepped macht daraus Lernseite und Lernkarten und zeigt dir bis Freitag jeden Tag, was noch fehlt.“ |
| TXT-003 | Startseite, Hero-Link | „Erst mal ohne Anmeldung ausprobieren“ | Dieselbe Sache heißt auf der Website 5-mal anders: „Ohne Anmeldung ausprobieren“, „Demo ohne Anmeldung“, „Demo öffnen“, „Demo ausprobieren“, „Ohne Login. Ohne E-Mail.“ Die Demo kann außerdem gerade das Versprechen der Headline nicht zeigen (Hochladen ist aus, `texte-web/demo.txt`). | „Demo ansehen – ohne Anmeldung“ (überall gleich) |
| TXT-004 | Startseite, Hero | „Schule suchen“ / „Finde deine Schule“ | Zweites Ziel im Hero (Schulsuche) neben „Kostenlos starten“. Für die Mehrheit ohne Schulseite ist das eine Sackgasse [Annahme]. Zwei Namen für dieselbe Funktion. | Im Hero streichen. In der Fußzeile: „Ist deine Schule schon dabei?“ |
| TXT-005 | Startseite, Bühne | „Foto rein. Lernseite raus.“ | Vierte Variante desselben Slogans („Dein Stoff rein. Alles zum Lernen raus.“, „Stoff rein. Lernseite raus.“ auf Für Schulen, „Stoff rein. Seite raus.“ in der Demo). Das Muster ist fast wörtlich der Slogan von StudySmarter („SKRIPT REIN. LERNPLAN RAUS.“, `research/wettbewerb.md:9`). | „Vom Heftfoto zur Lernseite“ – und den „rein/raus“-Slogan nur noch einmal verwenden, wenn überhaupt |
| TXT-006 | Startseite, Video | „PREPPED IN 28 SEKUNDEN / Dein Stoff rein. Alles zum Lernen raus.“ | Doppelt zum Hero. „Alles“ ist eine Übertreibung. | „So sieht das aus. 28 Sekunden, ohne Ton.“ |
| TXT-007 | Startseite, Video-Lead | „… Prepped baut Lernseite, Lernkarten, Übungen und Probetest – und plant dich bis zur Prüfung.“ | „plant dich“ ist grammatisch falsch (man plant nicht jemanden). Übungen/Probetest = Plus (s. TXT-002). | „… Prepped macht daraus Lernseite und Lernkarten, mit Plus auch Übungen und eine Probeschularbeit – und einen Plan bis zur Prüfung.“ |
| TXT-008 | Startseite, Abschnitt | „DEIN LERN-COCKPIT“ | Anglizismus und Marketing-Metapher. Niemand in der Zielgruppe nennt eine Lernübersicht „Cockpit“ [Annahme]. | „DEIN ÜBERBLICK“ |
| TXT-009 | Startseite, Cockpit-Lead | „Checkliste, Countdown und Fortschritt auf einen Blick. Kein Rätselraten mehr, ob du genug gelernt hast.“ | Verspricht Gewissheit. Der Bereit-Wert ist eine Schätzung („Mittel aus deinen Themen …“, `app/heute-dran-texte.ts:42`). | „Checkliste, Countdown und Fortschritt auf einen Blick. Du siehst, was du schon kannst und was noch fehlt.“ |
| TXT-010 | Startseite, Schritte | „Drei Schritte. Null Chaos.“ | KI-typisches Stakkato (Muster „X. Null Y.“). Die Schrittzahl widerspricht anderen Seiten: „5 Schritte“ (So funktioniert's), „acht Schritten“ (Demo), „Vier kurze Schritte“ (Heute), „1 von 5“ (Assistent). | „In drei Schritten zur Schularbeit.“ |
| TXT-011 | Startseite, Schritte-Lead | „Kein Abschreiben, kein Zusammensuchen. Du bringst den Stoff, Prepped macht ihn lernbar.“ | „Abschreiben“ heißt in Österreich auch „schummeln“ – doppeldeutig auf einer Lernseite. „lernbar“ ist ein Kunstwort. | „Kein Abtippen, kein Zusammensuchen. Du bringst den Stoff, Prepped macht Lernkarten und Übungen daraus.“ |
| TXT-012 | Startseite, Schritt 3 | „Prüfung schaffen“ / „Checkliste abhaken, Probetest schreiben, Note sehen. Dann ruhig schlafen.“ | „Prüfung schaffen“ ist ein Ergebnisversprechen. „Note sehen“ unterschlägt, dass sie geschätzt ist (an anderer Stelle steht korrekt „ungefähre Note“). | „Bereit sein“ / „Checkliste abhaken, Probeschularbeit schreiben, ungefähre Note sehen. Dann ruhig schlafen.“ |
| TXT-013 | Startseite, Funktionen-Titel | „Alles, was du vor dem Test brauchst.“ | „Alles“ ist übertrieben. „Test“, obwohl die Seite sonst von der Schularbeit spricht. | „Was du vor der Schularbeit brauchst.“ |
| TXT-014 | Startseite, Funktionen-Lead | „Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch. Darum passt es genau zu deiner Schularbeit.“ | Der beste USP-Satz der Seite steht erst im 5. Abschnitt. „genau“ ist absolut. | Nach oben ziehen (direkt unter den Hero): „Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch. Darum passt es zu dem, was bei deiner Schularbeit kommt.“ |
| TXT-015 | Startseite, Checkliste | „Was kommt dran? Steht alles da. Abhaken, Balken wächst, Kopf wird frei.“ | „Steht alles da“ stimmt nur, wenn man die Themen selbst einträgt (`texte/s2-13-pruefung-detail.txt`: „Noch keine Themen … Themen wählen“). | „Du trägst ein, was drankommt. Dann abhaken, bis der Balken voll ist.“ |
| TXT-016 | Startseite, Lernseiten-Kachel | „Kurz erklärt, Formeln sauber gesetzt.“ | „gesetzt“ ist Druckerei-Sprache. | „Kurz erklärt, Formeln gut lesbar.“ |
| TXT-017 | Startseite, Tutor-Titel | „Hilft dir drauf. Sagt's dir nicht vor.“ | „jemandem draufhelfen“ ist keine übliche Wendung; üblich ist „jemanden draufbringen“. Die zweite Hälfte ist gut. | „Bringt dich drauf. Sagt's dir nicht vor.“ |
| TXT-018 | Startseite, Tutor-Lead | „… Statt fertiger Lösungen bekommst du den Tipp, der dir fehlt. Genau das bleibt bei der Schularbeit hängen.“ | Lernwirkung als Tatsache behauptet, ohne Beleg. | „… Statt fertiger Lösungen bekommst du den Tipp, der dir fehlt. Was du selbst rausfindest, merkst du dir leichter.“ |
| TXT-019 | Startseite, Tutor-Liste | „Wie einer 10-Jährigen / „Erklär's mir einfach“ funktioniert wirklich.“ | Nur weibliche Form, leicht herablassend für 17-Jährige; „funktioniert wirklich“ ist unbelegt (KI-Qualität nicht beobachtet). | „Ganz einfach erklärt / Sag „Erklär's mir, als wär ich 10“ – dann kommt ein Beispiel statt Fachsprache.“ |
| TXT-020 | Startseite, Schulen-Block | „Lehrer:in? Gib deinen Stoff einfach frei.“ | Duzt Lehrkräfte (die App siezt sie, `app/erste-seite/texte.ts` `titelLehrkraft`). „Lehrer:in“ statt „Lehrkraft“. „einfach“ ist Füllwort. | „Sie unterrichten? Geben Sie Ihrer Klasse Ihren Stoff frei.“ |
| TXT-021 | Startseite, Preis-Block Gratis | „Lernseiten, Lernkarten, Übungen“ | Widerspricht der Preistabelle (Übungen beim Hochladen nur Plus). | „Lernseiten und Lernkarten aus deinem Stoff“ |
| TXT-022 | Startseite, Preis-Block Gratis | „3 Lernstapel pro Monat“ | „Lernstapel“ ist unerklärt (Glossar G3). | „3 Uploads pro Monat (je bis zu 50 Fotos)“ |
| TXT-023 | Startseite, Preise | „Gründer-Vorteil“ | Die Nutzer sind keine Gründer:innen. | „Früh-dabei-Bonus“ |
| TXT-024 | Startseite, Preise | „Unter 14? Die KI-Funktionen schalten wir frei, sobald deine Eltern per Mail zugestimmt haben. Alles andere geht sofort.“ | „Alles andere geht sofort“ überschätzt: Ohne KI kann man aus eigenen Fotos keine Lernseite bauen. Für Selbstlernende ohne Klasse bleibt fast nichts. | „Unter 14? Für die KI-Funktionen – auch das Bauen aus deinen Fotos – brauchen wir das OK deiner Eltern per Mail.“ |
| TXT-025 | Startseite, Schluss | „Die nächste Schularbeit kommt bestimmt. Mit Prepped übst du gezielt dafür.“ | in Ordnung; „gezielt“ ist leer | „Die nächste Schularbeit kommt bestimmt. Fang mit einem Foto an.“ |
| TXT-026 | Startseite, Meta-Titel | „Prepped – Lernplattform für Schulen in Österreich: Schularbeit & Matura“ | B2B-Wort „Lernplattform für Schulen“ im Suchergebnis für Schüler:innen; wer „Schularbeit lernen App“ sucht, erkennt sich nicht [Annahme]. | „Prepped – Für Schularbeit und Matura lernen, mit deinem eigenen Stoff“ |
| TXT-027 | Alle Seiten, Cookie-Banner | „Ein paar Cookies braucht Prepped, damit du angemeldet bleibst. Wenn du magst, hilfst du uns, Prepped besser zu machen: Wir sehen dann, welche Seiten und Knöpfe genutzt werden – ohne deinen Namen und ohne das, was du eintippst. Außerdem lädt Prepped schneller. Unter 14? Dann wähl bitte „Nur nötige“.“ | 58 Wörter, verdeckt auf dem Handy den Hero. „Außerdem lädt Prepped schneller“ ist unklar (meint eine eigene Cache-Kategorie, `lib/texte/rahmen.ts` `cache`). Die Statistik-Kategorie umfasst laut Detailtext „auch Aufzeichnungen mit verdeckten Texten (PostHog …)“ – das steht im Kurztext nicht. | „Nötige Cookies halten dich angemeldet. Erlaubst du mehr, sehen wir, welche Seiten genutzt werden (auch als Aufzeichnung, Eingaben verdeckt) und Prepped lädt schneller. Unter 14? Bitte „Nur nötige“.“ |

### 2.2 Registrierung und Login (`texte-web/registrieren.txt`, `texte/s1-02…s1-07`, `app/registrieren/texte.ts`, `app/login/texte.ts`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-028 | Registrieren, Schritt 1 | „Mit oder ohne Code deiner Lehrkraft oder Schule. Schon registriert? Anmelden“ | Die erste Info handelt von Codes, die die meisten nicht haben. „Schon registriert?“ steht auf derselben Seite zweimal (auch in der linken Spalte). | „Dauert eine Minute. Einen Code brauchst du nicht.“ |
| TXT-029 | Registrieren, Benutzername | „Zum Anmelden. 3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich.“ | Regelkatalog vor dem Tippen. Die Details gehören in die Fehlermeldung. | „Damit meldest du dich an. 3 bis 30 Zeichen, ohne Leerzeichen.“ |
| TXT-030 | Registrieren, E-Mail | „Für den Anmelde-Code, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wir verkaufen deine Adresse nicht und schicken keine Werbung.“ | „Anmelde-Code“ heißt in Schritt 3 „6-stelliger Code“. „Nachrichten deiner Lehrkraft“ betrifft Selbstlernende nicht. „Kein Verkauf, keine Werbung“ steht auf der Seite zweimal. | „Für den Bestätigungscode und falls du dein Passwort vergisst. Keine Werbung.“ |
| TXT-031 | Registrieren, Datenschutz-Absatz | „Name, Benutzername und E-Mail-Adresse brauchen wir für dein Konto (Anmelden, Bestätigungs-Mail, Lehrkräfte und Gruppen finden dich). Verantwortlich ist der Betreiber von Prepped; bist du über deine Schule hier, gilt für den Unterricht die Schule. Kein Verkauf, keine Werbung. Mehr in der Datenschutzerklärung.“ | Juristendeutsch mitten im Formular, für 14-Jährige kaum verständlich („Verantwortlich ist …, gilt für den Unterricht die Schule“) [Annahme]. | „Was wir mit deinen Daten machen, steht kurz und verständlich in der Datenschutzerklärung.“ (Rechtliche Zuständigkeit in die Datenschutzerklärung verschieben – mit Rechtsberatung abklären.) |
| TXT-032 | Registrieren, Schritt 2 | „Schule und Code sind freiwillig, du kannst sie auch später im Konto ergänzen. Nur die Frage zu deinem Alter brauchen wir.“ | Stimmt nicht: Auch der Haken „Verstanden“ beim Statistik-Hinweis ist Pflicht (`rundgang.md` 2.1 #8). | „Pflicht ist nur eine Frage: dein Alter. Schule und Code kannst du später ergänzen.“ (und Statistik-Haken streichen, s. TXT-036) |
| TXT-033 | Registrieren, Klassen-Code | „Code von Lehrkraft oder Schule · optional · Optional – bringt dich gleich in die richtige Klasse.“ | „optional“ zweimal hintereinander. „Lehrkraft oder Schule“ vermischt mit dem Schul-Code darunter. | „Klassen-Code (falls du einen hast) – damit landest du gleich in deiner Klasse.“ |
| TXT-034 | Registrieren, Schul-Code | „Schul-Code · falls du einen hast · Bestätigt, dass du an der gewählten Schule bist. Bekommst du von deiner Schule.“ | Dritter Code-Begriff im selben Schritt (Klassen-Code, Schul-Code, später Bestätigungscode). | Aus der Registrierung entfernen. Im Konto unter „Schule“: „Schul-Code eingeben (bekommst du von deiner Schule)“ |
| TXT-035 | Registrieren, Alter | „Prepped nutzt fast überall KI. Unter 14 brauchst du dafür das OK deiner Eltern. Wir speichern kein Geburtsdatum, nur deine Antwort.“ | Ehrlich und gut. „fast überall KI“ klingt eher nach Warnung als nach Erklärung. | „Unter 14 brauchst du für die KI-Funktionen das OK deiner Eltern. Wir speichern nur deine Antwort, kein Geburtsdatum.“ |
| TXT-036 | Registrieren, Statistik | „Hinweis zur Statistik · Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest und wie viele Fragen du dem KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Das sieht nur der Admin. … Verstanden“ | 70 Wörter Passiv; sieht aus wie ein Hinweis, ist aber ein Pflicht-Haken ohne Kennzeichnung. „Admin“ ist für Neue unbekannt. | Ohne Haken, eine Zeile: „Damit wir Prepped verbessern können, zählen wir, welche Seiten du öffnest und wie oft du den Tutor fragst. Nach 30 Tagen ohne Namen. Deine Chats sieht nur du.“ |
| TXT-037 | Registrieren, Knopf | „Account anlegen“ | Titel derselben Seite: „Konto anlegen“. | „Konto anlegen“ |
| TXT-038 | Login | „Noch kein Account? Registrieren“ | „Account“ statt „Konto“. | „Noch kein Konto? Registrieren“ |
| TXT-039 | Login | „Sacré Coeur? Hier anmelden“ | Eine einzelne Pilotschule auf der Anmeldeseite für alle. Für alle anderen ist das verwirrend und wirkt wie ein Schulprojekt [Annahme]. | „Mit Schul-Konto anmelden“ (Schule danach wählen) |
| TXT-040 | Login, linke Spalte | „Noch keine Schule dabei? Demo ausprobieren“ | Unklar, was „Schule dabei“ heißt. | „Noch nicht registriert? Erst die Demo ansehen“ |
| TXT-041 | Login | „Auf diesem Gerät merken – beim nächsten Mal steht hier „Willkommen zurück“ mit deinem Namen. Nicht auf geteilten Geräten.“ | 22 Wörter für eine Checkbox. | „Benutzernamen merken (nicht auf geteilten Geräten)“ |
| TXT-042 | Login | „Mit Passkey anmelden · Face ID, Fingerabdruck“ | „Passkey“ ist Fachbegriff. | „Mit Face ID oder Fingerabdruck anmelden“ |

### 2.3 Heute (`texte/leer-heute.txt`, `s1-25…`, `s2-14…`, `s6-11…`, `app/heute-texte.ts`, `app/heute-dran-texte.ts`, `app/heute-interaktiv-texte.ts`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-043 | Heute, Untertitel | „Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.“ | Drei Einstiege laufen gleichzeitig (Willkommensfenster, „Erste Schritte“, dieser Satz, `rundgang.md` 5.1). „Prepped startklar“ – startklar sein soll der Nutzer, nicht die App. | „Schön, dass du da bist. Fang mit einem Foto aus deinem Heft an.“ |
| TXT-044 | Heute, Gruß | „Gute Nacht“ (`gruss`, 0–5 Uhr) | „Gute Nacht“ ist eine Verabschiedung, keine Begrüßung. | „Noch wach?“ |
| TXT-045 | Heute, Startphase | „Startphase: Plus gratis bis 31.8.2027“ | In der lokalen Instanz weicht das Datum von der Website ab („bis 30. Jänner 2027“). Das ist vermutlich eine lokale Einstellung (`lib/plaene.ts:42`) [Annahme]. Unabhängig davon: Datumsformat uneinheitlich („31.8.2027“ vs. „30. Jänner 2027“). | „Startphase: Plus gratis bis 30. Jänner 2027“ (ein Format; Datum aus derselben Einstellung wie die Website) |
| TXT-046 | Heute, Erste Schritte | „Mitschrift hochladen · Foto vom Heft oder ein PDF – daraus übst du später.“ | Führt auf `/mitschriften`. Dort geht die Datei „an die Lehrkraft deines Kurses (oder an den Admin)“ (`texte/leer-mitschriften.txt`), und es entsteht keine Lernseite. Der wichtigste Einstieg führt also in eine falsche Funktion. | „Erstes Foto hochladen · Prepped macht daraus deine erste Lernseite.“ (Ziel `/erste-seite`) |
| TXT-047 | Heute, Erste Schritte | „Erste Übung machen · Die KI baut dir ein paar Fragen zu einem Thema.“ | Ohne eigenen Stoff gibt es kein Thema. Außerdem Plus. | „Erste Übung machen · Sobald dein Stoff da ist, baut Prepped dir Fragen dazu.“ |
| TXT-048 | Heute, Erste Schritte | „Klasse beitreten · Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.“ | Steht an erster Stelle, obwohl die meisten Selbstlernenden keinen Code haben [Annahme]. | An letzte Stelle: „Klassen-Code? Dann siehst du Stoff und Termine deiner Klasse.“ |
| TXT-049 | Heute, Erste Schritte | „Prüfung eintragen · Dann zählt Heute runter und der Tutor weiß, was drankommt.“ | „Heute“ als Eigenname liest sich wie ein Fehler („zählt heute runter“). | „Prüfung eintragen · Dann siehst du hier den Countdown, und der Tutor weiß, was drankommt.“ |
| TXT-050 | Heute, Üben | „Neues Übungsset · Plus · – Plus-Funktion · aus deinem Stoff“ | „Plus“ steht zweimal. „Übungsset“ s. G7. | „Neue Übungen · Plus“ |
| TXT-051 | Heute, Üben | „Tagesziel · 0 % · Serie 0 Tage“ | Begrüßt neue Nutzer mit drei Nullen. | Bis zur ersten Übung ausblenden; danach „Tagesziel: 40 %“ |
| TXT-052 | Heute, Wochenziel | „0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.“ | Gute Idee, am ersten Tag aber zu viel. „Ausweichtag“ muss man erst verstehen. | Erst ab Tag 2 zeigen: „Ziel: 5 Lerntage pro Woche. Ein Tag Pause ist drin.“ |
| TXT-053 | Heute, Prüfungszeile | „Nächste Prüfung: Schularbeit Geschichte in Mathematik. In 10 Tagen.“ (Vorlage `unter.naechste`) | Die Vorlage hängt Titel + „in“ + Fach zusammen. Mit selbst vergebenen Titeln kommt Unsinn heraus (`texte/s2-14-heute-mit-pruefung.txt`). | Vorlage: „Nächste Prüfung: ${fach}, ${abstand}.“ → „Nächste Prüfung: Mathematik, in 10 Tagen.“ |
| TXT-054 | Heute, Tutor-Vorschlag | „Was kommt bei Schularbeit Geschichte Mathematik dran?“ (Vorlage `vorschlag.pruefung`) | Dasselbe Vorlagenproblem. | „Was kommt bei der ${art} in ${fach} dran?“ → „Was kommt bei der Schularbeit in Mathematik dran?“ |
| TXT-055 | Heute, Weiterlernen | „Noch nichts angefangen · Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.“ | Steht auch nach dem Bau der ersten eigenen Seite noch da (`rundgang.md` 2.4) – der Text behauptet etwas Falsches. | „Hier erscheint, was du zuletzt gelernt hast.“ (und eigene Vorschauen mitzählen) |
| TXT-056 | Heute, Karte | „Deine erste Seite · Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite. · Weitermachen“ | Bleibt stehen, obwohl die Seite fertig ist (`rundgang.md` 2.4). | Je nach Zustand: „Deine erste Lernseite ist fertig. · Ansehen“ |
| TXT-057 | Heute, Bereit | „Bereit für die Tests“ | Sagt „Tests“, zählt aber auch Schularbeiten. | „So bereit bist du“ |
| TXT-058 | Heute, Bereit-Info | „Mittel aus deinen Themen: angeschaut, geübt, erklärt. Offene Fehler ziehen ab.“ | „Mittel“ ist Statistik-Jargon. | „Steigt, wenn du Themen liest, übst und erklärst. Offene Fehler ziehen ab.“ |
| TXT-059 | Heute, Bereit | „Themen fehlen“ | Klingt nach einem Fehler, ist aber eine Aufgabe. | „Noch keine Themen gewählt – jetzt wählen“ |
| TXT-060 | Heute, Revanche | „Stufe 0/4“ | Jargon aus dem Wiederholungssystem. | „Noch 4× richtig, dann ist der Fehler weg.“ |
| TXT-061 | Heute, Fehlerseite | „Das hat nicht geklappt · Bitte versuch es gleich noch einmal. Wenn der Fehler bleibt, sag dem Admin Bescheid.“ | Selbstlernende haben keinen „Admin“. | „Das hat nicht geklappt. Versuch es gleich nochmal. Klappt es wieder nicht, schreib uns über „Feedback“ – mit der Fehler-Nr.“ |
| TXT-062 | Heute, Tutor-Chips | „Was kommt als Nächstes?“ | Gleicher Wortlaut wie der Bereich „Als Nächstes“ daneben, aber andere Bedeutung. | „Womit fang ich an?“ |
| TXT-063 | Heute, Lernplan-Hinweis | „Kein Stress, ich hab's auf ${tage} verteilt.“ | Die App spricht hier als „ich“, sonst als „Prepped“ oder „die KI“ (G18). | „Kein Stress: Prepped hat es auf ${tage} verteilt.“ |

### 2.4 Hochladen, Assistent „Deine erste Seite“, Mein Stoff (`texte/leer-hochladen.txt`, `s1-10…s1-21`, `s2-02…s2-07`, `leer-mitschriften.txt`, `leer-hochladen-meins.txt`, `app/hochladen/texte.ts`, `components/StoffTexte.ts`, `app/erste-seite/texte.ts`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-064 | Hochladen, Titel | „Lernseiten bauen“ (Navi: „Hochladen“) | Menü und Seitentitel heißen verschieden. Gebaut wird ein Thema, nicht nur Lernseiten. | „Stoff hochladen“ |
| TXT-065 | Hochladen, Lead | „Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.“ | 61 Wörter, drei Themen (was, wer sieht es, Plus). „Ohne Freigabe“ ist hier unverständlich. | „Lad Fotos vom Heft, Arbeitsblätter oder PDFs hoch. Prepped macht daraus Lernseite und Lernkarten, mit Plus auch Übungen und eine Probeschularbeit. Sehen kannst nur du – und deine Lehrkraft im Fach.“ |
| TXT-066 | Hochladen, Regeln | „Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.“ | Rechtston („Nutzung auf eigene Verantwortung“) vor dem ersten Feld. Schreckt eher ab, als dass er hilft [Annahme]. | „Prepped kann sich irren. Vergleich die Lernseite mit deinem Heft und melde Fehler direkt auf der Seite.“ (Haftungssatz in die Nutzungsbedingungen) |
| TXT-067 | Hochladen, Regeln | „Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).“ + „Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.“ | Steht unten noch einmal als Haken („Das sind meine eigenen Unterlagen … keine Fotos von Personen.“). Doppelt. Paarform statt Doppelpunkt (uneinheitlich). | Regelbox streichen, nur der Haken bleibt: „Das ist Stoff aus dem Unterricht. Keine Fotos von Personen.“ |
| TXT-068 | Hochladen, KI-Zustimmung | „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu. Zum Tutor“ | Schickt aus dem Hochladen in den Tutor, ohne Rückweg (`rundgang.md` 3 #3). Die Zustimmung hat mit dem Tutor nichts zu tun. | Direkt hier: „Damit Prepped deinen Stoff lesen kann, nutzt es eine KI (Claude von Anthropic). Dein Name wird nicht mitgeschickt. [Einverstanden] · Mehr dazu“ |
| TXT-069 | Hochladen, Feld 1 | „Wofür baust du?“ (Auswahl mit Fächern) | Die Frage passt nicht zu den Antworten (Fächer). Darunter kommt ein zweites „Wofür?“ mit anderer Bedeutung. | „Fach“ |
| TXT-070 | Hochladen, Feld 1, Option | „Nur für mich – die KI erkennt das Fach“ | Vermischt Sichtbarkeit („nur für mich“) und Fach-Erkennung. | „Fach automatisch erkennen“ |
| TXT-071 | Hochladen, Feld 2 | „Wofür? (z. B. Hausübung, Wiederholung) optional“ | zweites „Wofür“ (s. TXT-069) | „Wofür lernst du? (freiwillig)“ |
| TXT-072 | Hochladen, Fächerliste | „Chemie · Biologie · Latein · Mathematik“ | Lokal fehlen Englisch, Deutsch, Geschichte, obwohl die Startseite 10 Fächer zeigt. Die Fächerliste hängt an der Datenbank [Annahme: in Produktion anders]. Es fehlt ein Text für den Fall „mein Fach fehlt“. | Unter der Auswahl: „Dein Fach fehlt? Nimm „automatisch erkennen“ – Prepped legt es an.“ |
| TXT-073 | Hochladen, Kontingent | „0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus – Startphase: Plus gratis bis 31.8.2027, Probetest Plus – Startphase: Plus gratis bis 31.8.2027“ | Bandwurmzeile mit zweimal demselben Plus-Hinweis, „Stapel“ und „Zusammenfassung“ (G3, G5). | „Diesen Monat: 0 von 20 Uploads. Prepped baut Lernseite und Lernkarten, mit Plus auch Übungen und Probeschularbeit (in der Startphase gratis).“ |
| TXT-074 | Hochladen, Dateitypen | „Fotos, PDFs, Word, PowerPoint, GoodNotes, Code“ | „Code“ irritiert Nicht-Informatiker:innen. | „Fotos, PDF, Word, PowerPoint, GoodNotes“ (Programmcode nur im Fach Informatik nennen) |
| TXT-075 | Hochladen, Hinweis | „Hinweis für die KI optional“ | „Hinweis für die KI“ ist technisch. | „Worauf soll Prepped achten? (freiwillig)“ |
| TXT-076 | Hochladen, Checkbox | „Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)“ | Verneinte Checkbox mit 18-Wörter-Klammer. | Umgedreht, standardmäßig an: „Vorher kurz nachfragen – Prepped zeigt dir zuerst, was es erkannt hat.“ |
| TXT-077 | Hochladen, Status | „Die KI liest und denkt …“ | „denkt“ vermenschlicht die KI. | „Prepped liest deinen Stoff …“ |
| TXT-078 | Hochladen, Status | „Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.“ | in Ordnung, aber zu lang | „Prepped liest deinen Stoff und meldet sich gleich unten mit einem Vorschlag.“ |
| TXT-079 | Hochladen, Status nach Bau | „freigegeben“ (bei „nur für dich“, `texte/s2-07-bau-fertig.txt`) | „freigegeben“ klingt nach „für andere sichtbar“. | „fertig – nur für dich“ |
| TXT-080 | Hochladen, Fehlerzustand | „Alle übrigen verwerfen“ | Unklar, was „übrigen“ meint; ein „Nochmal versuchen“ fehlt. | „Nochmal versuchen“ · „Abbrechen und löschen“ |
| TXT-081 | Hochladen, Link | „Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen“ | „Mitschrift hochladen“ heißt hier „an die Lehrkraft schicken“ – Gegenteil von TXT-046. | Nur mit Lehrkraft zeigen: „Datei nur an deine Lehrkraft schicken (ohne Lernseite)“ |
| TXT-082 | Mitschriften, Titel/Lead | „Mitschrift hochladen · Gute Mitschrift oder Arbeitsblatt? Lad sie hoch, daraus können Lernseiten werden.“ | Die entscheidende Info („geht an die Lehrkraft … oder an den Admin“) steht ganz unten. | „Datei an deine Lehrkraft schicken · Deine Lehrkraft sieht die Datei und macht vielleicht Lernstoff für die Klasse daraus. Die Klasse sieht sie nicht.“ |
| TXT-083 | Mitschriften, Fußtext | „Deine Datei geht an die Lehrkraft deines Kurses (oder an den Admin), die Klasse sieht sie nicht.“ | Ohne Kurs landet ein Schülerfoto bei einer unbekannten Person („Admin“). Das ist datenschutzrelevant und erklärungsbedürftig. | Ohne Kurs Funktion nicht anbieten. Mit Kurs: „Nur deine Lehrkraft in ${fach} sieht die Datei.“ |
| TXT-084 | Mein Stoff, Lead | „Lernseiten, die du selbst gebaut hast. „Nur für dich“ sehen außer dir nur deine Lehrkräfte im Fach und der Admin – bis der Admin sie für alle oder deine Klasse freigibt oder du sie selbst mit deiner Klasse teilst.“ | Das Etikett „Nur für dich“ wird im selben Satz widerlegt. Dass „der Admin“ eigene Uploads „für alle“ freigeben kann, ist für Nutzer:innen überraschend und gehört geprüft, nicht nur umformuliert. | Etikett „Privat“. Lead: „Was du hochgeladen hast. Sehen können es nur du und deine Lehrkräfte im Fach. Ob du es mit deiner Klasse teilst, entscheidest du.“ (Admin-Freigabe ohne Zustimmung abklären) |
| TXT-085 | Mein Stoff, leer | „Noch nichts gebaut. Lad deine Unterlagen hoch – die KI macht Lernseiten daraus.“ | korrekt, aber ohne Zeitangabe oder Nutzen | „Noch nichts da. Lad dein erstes Foto hoch – in ein paar Minuten hast du deine erste Lernseite. [Foto hochladen]“ |
| TXT-086 | Assistent, Schritt 1 | „Weiß ich nicht – KI erkennt es“ | G18 | „Weiß nicht – Prepped erkennt es“ |
| TXT-087 | Assistent, Schritt 2 | „Ich darf diese Unterlagen hochladen. Nur Schulstoff und keine Fotos von Personen. Eine KI prüft die Dateien zuerst.“ | Drei Aussagen in einem Haken | „Das ist Stoff aus dem Unterricht – keine Fotos von Personen.“ (Satz „Eine KI prüft …“ als Kleintext darunter) |
| TXT-088 | Assistent, Fehler | „heft-bio-1-zelle.jpg: Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ (×3) | Dreimal dieselbe Meldung, ohne Link. Führt laut Rundgang zu 10 Extra-Klicks (`rundgang.md` 2.3). | Eine Meldung mit Knopf, vor dem Datei-Auswählen: „Kurz noch: Damit Prepped deine Fotos lesen kann, brauchen wir dein OK zur KI. [Einverstanden]“ |
| TXT-089 | Assistent, Schritt 3 | „Freiwillig. Wenn du ein Datum sagst, trage ich die Prüfung gleich ein und Heute zählt runter.“ | „ich“ (G18); „sagst“, obwohl man tippt; „Heute zählt runter“ (TXT-049). | „Freiwillig. Mit Datum trägt Prepped die Prüfung ein und zeigt dir den Countdown.“ |
| TXT-090 | Assistent, Bau | „Ich baue deine Seite …“ | G18 | „Prepped baut deine Lernseite …“ |
| TXT-091 | Vorschau eigener Seite | „← Lernseiten bauen · VORSCHAU“ | Eine fertige eigene Seite heißt „Vorschau“ und der Rückweg führt ins Formular statt zur eigenen Seitenliste. | „← Mein Stoff“ (ohne „Vorschau“) |
| TXT-092 | Willkommensfenster | „Du wählst ein Fach und gibst mir etwas Stoff aus dem Unterricht. Ich baue daraus eine Lernseite mit Lernkarten, und du lernst die App dabei nebenbei kennen.“ | „mir“/„ich“ (G18); „dabei nebenbei“ doppelt | „Wähl ein Fach und lad etwas Stoff hoch. Prepped baut dir daraus eine Lernseite mit Lernkarten. So lernst du die App gleich kennen.“ |
| TXT-093 | Willkommensfenster | „Nur kurz umschauen · der Rundgang durch die App“ | Die Tour zeigt 12 Schritte Navigation ohne Inhalt; „kurz“ stimmt nicht (`rundgang.md` 5.2). | „Erst mal umschauen · 1 Minute Rundgang“ (und Tour auf 5 Schritte kürzen) |

### 2.5 Fehlermeldungen (grep über `app/`, `lib/`, `components/`; Screenshots `s7-*`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-094 | Hochladen (KI aus) | „Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)“ (`lib/stoff-bau.ts:598`, 9 Stellen) | „(?)“ ist ein leerer HTTP-Status. Das Wort „Fehler“ steht zweimal. Es fehlt: Liegt es an meinem Foto? Zählt der Upload? Was jetzt? Kam erst nach 6 min 40 s (`rundgang.md` 8.2). | „Das Bauen hat diesmal nicht geklappt – an deinen Fotos liegt's nicht. Der Upload zählt nicht. [Nochmal versuchen] (Fehler-Nr. QN5MLB)“ (die Aussage „zählt nicht“ muss im Code stimmen) |
| TXT-095 | Tutor (KI aus) | „⚠ Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.“ + „heute noch 49 von 50 Fragen“ | Die fehlgeschlagene Frage wurde gezählt (`texte/s7-06-tutor-ki-aus.txt`). Ohne Code-Änderung ist jeder ehrliche Text unangenehm. | „Der Tutor antwortet gerade nicht. Versuch es in einer Minute nochmal – diese Frage zählt nicht.“ (Zähler anpassen) |
| TXT-096 | Übungsset (KI aus) | „Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. ZSRRTE) · Nochmal versuchen“ | wie TXT-094 | „Die Übungen konnten gerade nicht gebaut werden. [Nochmal versuchen] (Fehler-Nr. ZSRRTE)“ |
| TXT-097 | diverse KI-Funktionen | „Die Antwort der KI war unvollständig. Bitte nochmal versuchen.“ (15 Stellen) | Technischer Grund, keine Hilfe. | „Das hat nicht ganz geklappt. Bitte nochmal versuchen.“ |
| TXT-098 | Übungen | „Die KI hat zu wenige brauchbare Aufgaben geliefert. Bitte nochmal versuchen.“ | Wahrscheinliche Ursache (zu wenig Stoff) wird nicht genannt. | „Aus diesem Stoff kamen zu wenige Aufgaben heraus. Wähl ein zweites Thema dazu oder versuch es nochmal.“ |
| TXT-099 | Baukasten/Lernseite | „Die KI hat keine Bausteine geliefert. Bitte nochmal versuchen.“ | „Bausteine“ ist ein internes Datenwort. | „Die Seite konnte nicht gebaut werden. Bitte nochmal versuchen.“ |
| TXT-100 | diverse | „Die Antwort der KI passt nicht zum Format. Bitte nochmal versuchen.“ | technisch | „Da ist etwas schiefgegangen. Bitte nochmal versuchen.“ |
| TXT-101 | Hochladen | „Kein lesbares Material.“ (`lib/stoff-bau.ts:549`) | Kein Satz, keine Hilfe. Das ist der typische Fehler bei Heftfotos. | „Auf deinen Fotos konnten wir nichts lesen. Fotografier die Seite gerade, hell und ohne Schatten – dann nochmal.“ |
| TXT-102 | Hochladen/Tutor | „Dein KI-Budget für diesen Monat (${dollar(budget)}) ist aufgebraucht. Ab dem 1. geht es wieder.“ (`lib/ki-bau.ts:101`) | Dollar-Betrag und internes Wort „KI-Budget“ für Schüler:innen. „Ab dem 1.“ ohne Monat. War schon am 4.12. ein Befund. | „Du hast diesen Monat schon viel gebaut. Neue Uploads gehen wieder ab 1. Jänner. Deine fertigen Lernseiten kannst du weiter nutzen.“ |
| TXT-103 | PDF/Transkript | „Das KI-Budget für diesen Monat ist aufgebraucht. Ab dem 1. geht es wieder.“ (`lib/pdf-auszug.ts:142`, `lib/transkript.ts:128`) | wie TXT-102 | wie TXT-102 |
| TXT-104 | Prüfung eintragen | „Bitte ein Fach wählen.“ | Das Feld ist nicht als Pflicht markiert. Die Meldung bleibt stehen, auch wenn man danach ein Fach wählt (`rundgang.md` 3 #11–12). | Feld beschriften: „Fach (Pflicht)“. Meldung: „Wähl noch ein Fach aus.“ |
| TXT-105 | Formulare allgemein | „Bitte ein gültiges Datum wählen.“ / „Bitte einen Titel eingeben.“ / „Bitte gib deinen Vornamen ein.“ | Zwei Stile gemischt: Infinitiv (Amtston) und Imperativ (du). | Einheitlich du-Imperativ ohne „Bitte“: „Wähl ein Datum aus.“ / „Gib einen Titel ein.“ |
| TXT-106 | Formulare allgemein | „Bitte prüfe deine Eingaben.“ / „Bitte prüf deine Eingaben.“ / „Bitte prüfe deine Angaben.“ | Drei Varianten, und alle sagen nicht, welches Feld. | Feldgenau: „Die E-Mail-Adresse fehlt noch.“ |
| TXT-107 | Sitzung | „Bitte melde dich an.“ (19 Stellen) | Klingt nach Abweisung; sagt nicht, ob etwas verloren ist. | „Du bist nicht mehr angemeldet. Melde dich kurz neu an – dein Stand ist gespeichert.“ |
| TXT-108 | Hintergrundjobs | „Abgebrochen (der Server wurde neu gestartet). Bitte nochmal versuchen.“ | Servertechnik im Nutzertext. | „Unterbrochen. Bitte nochmal starten – deine Dateien sind noch da.“ (wenn zutreffend) |
| TXT-109 | Mails | „Der Mail-Versand ist gerade nicht eingerichtet. Bitte sag deiner Lehrkraft Bescheid.“ | Selbstlernende haben keine Lehrkraft. | „Wir können gerade keine Mails schicken. Versuch es später nochmal oder schreib an hallo@prepped.at.“ |
| TXT-110 | Upload | „Diesen Upload gibt es nicht (mehr). Bitte neu starten.“ | Klammer-„(mehr)“ wirkt maschinell. | „Dieser Upload ist nicht mehr da. Lad die Dateien bitte nochmal hoch.“ |
| TXT-111 | Upload | „Der Inhalt passt nicht zur Dateiendung. Bitte die Originaldatei hochladen (nicht umbenennen).“ | technische Ursache | „Diese Datei können wir nicht öffnen. Lad bitte die Originaldatei hoch, z. B. als PDF exportiert.“ |
| TXT-112 | Registrierung | „Bitte gib deinen echten Namen ein. Falls das wirklich dein Name ist, schreib uns kurz über „Feedback“ – wir schalten ihn frei.“ | Unterstellt Lügen. | „Das sieht nach einem Spitznamen aus. Ist das dein echter Name? Dann schreib uns kurz über „Feedback“.“ |
| TXT-113 | Probematura | „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu – dann baut die KI deine Probe-Matura.“ | Kein Link, kein Formular (`rundgang.md` 5.3). | Zustimmung direkt auf der Seite (wie TXT-068) |
| TXT-114 | Erklär's zurück | „Damit der Tutor deine Erklärung lesen darf, stimm zuerst im Tutor dem Hinweis zur KI zu.“ | „stimm“ vs. „stimme“ an anderen Stellen; wieder „im Tutor“. | Zustimmung direkt auf der Seite |
| TXT-115 | Fehlerheft | „Ohne KI-Erlaubnis kannst du keinen Fehlertext bauen lassen – lösen geht aber.“ | „KI-Erlaubnis“ (vierter Name für die Zustimmung), „Fehlertext“ unklar. | „Ohne dein OK zur KI gibt's keine Erklärung – lösen kannst du trotzdem.“ |
| TXT-116 | Upload Gruppe | „Teilen in der Gruppe geht nur mit eigenen Mitschriften. Bitte bestätige, dass die Datei keine Fotos oder Kopien aus Schulbüchern, Arbeitsheften oder fremden Arbeitsblättern enthält – solche Unterlagen lädst du besser unter „+ Hochladen“ nur …“ | Über 40 Wörter in einer Fehlermeldung. | „In der Gruppe darfst du nur eigene Mitschriften teilen – keine Buchseiten oder fremden Arbeitsblätter. Die lädst du unter „Hochladen“ nur für dich hoch.“ |
| TXT-117 | Elternseite (Bremse) | „Bitte warten Sie eine Viertelstunde und versuchen Sie es dann nochmal.“ | in Ordnung (Sie für Eltern korrekt); nur „nochmal“ → „noch einmal“ im Sie-Register | „Bitte warten Sie eine Viertelstunde und versuchen Sie es dann noch einmal.“ |

### 2.6 Leerzustände (`rundgang.md` 5.3, `texte/leer-*.txt`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-118 | /suche | „Suchen“ (sonst nichts) | Leere Seite ohne Hinweis. | „Such nach Themen, Prüfungen oder Begriffen – z. B. „Mitose“.“ |
| TXT-119 | /uebungen/fehlerheft/training | „Heute ist nichts dran · Heute ist kein Fehler dran. Schau morgen wieder vorbei!“ | doppelt | „Heute nichts zu wiederholen. Gut so.“ |
| TXT-120 | /faecher | „Fächer · Aller Stoff, den es gibt.“ | Vage; ein neues Konto sieht fremde Testinhalte (`rundgang.md` 9). | „Fächer · Dein Stoff und der deiner Klasse, nach Fach sortiert.“ |
| TXT-121 | /abgaben | „Abgaben · Hak ab, was du gerechnet hast. Hängst du, stell eine Frage. · Tritt deiner Klasse bei · Hier landen die Aufgabenblätter deiner Lehrkraft. Gib dafür ihren Klassen-Code ein.“ | „Abgaben“/„Aufgabenblätter“ statt „Hausübungen“ (G26). Ohne Klasse eine Sackgasse. | „Hausübungen · Hier siehst du die Hausübungen deiner Lehrkraft und hakst ab, was du gerechnet hast. Dafür brauchst du den Klassen-Code.“ |
| TXT-122 | /merkzettel | „Gilt nur in diesem Browser.“ | Die Checkliste sagt „Abhaken wird nur auf diesem Gerät gespeichert.“ Zwei Formulierungen für dieselbe Einschränkung. | einheitlich „Wird nur auf diesem Gerät gespeichert.“ |
| TXT-123 | /chats | „Meine Tutor-Chats“ / Tutor: „+ Neues Gespräch“, „Noch keine Gespräche“ | Chat vs. Gespräch (G17) | „Meine Chats“ / „+ Neuer Chat“ / „Noch keine Chats“ |
| TXT-124 | /uebungen, Kacheln | „BETA – DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.“ (8×, `components/BetaAbzeichen.tsx:9`) | Interner Tester-Status auf 8 von 11 Kacheln, nur männliche Form, Großbuchstaben. Ob jedes Konto diesen Text sieht, ist [n. z.]. | Abzeichen „Neu“, Tooltip „Neu – kann noch holpern. Sag uns, was nicht passt.“ |
| TXT-125 | /uebungen, Intro | „Neu hier? Fang mit Neues Übungsset an: Thema wählen, los.“ | Ohne Stoff gibt es kein Thema; „Fang mit Neues Übungsset an“ ist grammatisch holprig. | „Noch kein Stoff da? Lad zuerst ein Foto hoch – dann baut Prepped dir Übungen dazu.“ |
| TXT-126 | /uebungen, Erklär's mir | „Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht und fragt nach.“ | KI als Mitschülerin mit Namen. Schon am 4.12. als zu entfernen markiert. | „Dreh den Spieß um: Du erklärst ein Thema, die KI fragt nach wie jemand, der die Stunde verpasst hat.“ |
| TXT-127 | /uebungen, Namen | „Erklär's mir“ (Bereich) / „Erklär's mir zurück“ (Kachel) / „„Erklär's mir einfach““ (Tutor) | Drei fast gleiche Namen für zwei verschiedene Funktionen. | Umgekehrter Modus: „Erklär's zurück“. Tutor-Knopf: „Einfacher erklären“. |
| TXT-128 | /gruppen | „Gruppe, Klasse, Kurs – was ist was?“ | Dass es eine Erklärbox braucht, zeigt das Problem. | Für Schüler:innen nur „Gruppe“ und „Klasse“ (G21/G22); Box entfällt. |
| TXT-129 | /kurse | „Noch in keinem Kurs · Mit dem Code deiner Lehrkraft kommst du in ihren Kurs – mit Stoff, Prüfungen und Abgaben.“ | „Kurs“ für Schüler:innen (G22), Code-Begriff uneinheitlich (G23) | in „Klasse“ zusammenführen: „Noch in keiner Klasse · Mit dem Klassen-Code deiner Lehrkraft siehst du Stoff, Prüfungen und Hausübungen.“ |
| TXT-130 | /fragen | „Fragen für den Lehrer“ (Menü: „Frage an die Lehrkraft“) | zwei Namen, männliche Form | „Fragen an deine Lehrkraft“ |
| TXT-131 | /tutor, Beispiel | „Wo im Video wird … erklärt?“ | Neue Konten haben keine Videos. | nur zeigen, wenn Lehrkraft-Videos existieren |
| TXT-132 | /tutor | „Du schreibst mit einer KI, nicht mit einem Menschen. Sie kann Fehler machen. …“ + unten „Du schreibst mit einer KI. Antworten können Fehler enthalten.“ | doppelt auf einer Seite | oben streichen, unten bleibt |
| TXT-133 | /tutor, Begrüßung | „Frag mich zu deinem ganzen Stoff – ich kenne den Stoff deiner Kurse und deine nächsten Prüfungen.“ | Stimmt für neue Konten nicht (noch kein Stoff, keine Kurse). | Ohne Stoff: „Frag mich, was du willst. Sobald du Stoff hochlädst, antworte ich genau dazu.“ |
| TXT-134 | /wissenslandkarte | „0 von 3 Themen sitzen · noch ohne Voraussetzungen“ | „Voraussetzungen“ ist Fachsprache | „0 von 3 Themen sitzen“ (Zusatz streichen) |

### 2.7 Preise, Plan, Mitgliedschaft (`texte-web/preise.txt`, `texte/leer-konto-plan.txt`, `app/konto/plan/texte.ts`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-135 | /preise | „STARTPHASE-TICKET · Alles drin. 0 €.“ | Vierter Produktname neben Gratis, Plus, Pass („Ticket“) | „STARTPHASE · Alles drin. 0 €.“ |
| TXT-136 | /preise | „Monatlich / Jährlich“ + „Preise für Plus folgen vor Ende der Startphase“ | Umschalter ohne Preise. | Umschalter weg. „Den Preis für Plus sagen wir dir mindestens 4 Wochen vor Ende der Startphase. Du musst nichts tun.“ |
| TXT-137 | /preise | „Ehrlich und vollständig.“ / „Kurz und ehrlich.“ (+ Funktionen „EHRLICH GESAGT“, Über uns „Ehrlich bei den Kosten“) | Viermal Selbstlob „ehrlich“. Wer es betont, macht misstrauisch [Annahme]. | „Alles im Vergleich.“ / „Fragen zu Preisen“ |
| TXT-138 | /preise, Gratis | „3 Lernstapel pro Monat“ | G3 | „3 Uploads pro Monat“ |
| TXT-139 | /preise, Tabelle | „Beim Hochladen auch Übungen und Probetests bauen“ | korrekt, widerspricht aber Startseite (TXT-021) | bleibt; Startseite anpassen |
| TXT-140 | /preise, Gründer | „GRÜNDER-VORTEIL · Früh dabei? Lohnt sich.“ | G29 | „FRÜH-DABEI-BONUS · Früh dabei? Lohnt sich.“ |
| TXT-141 | /konto/plan | „Danach hast du als Gründer:in noch 3 Monate Plus.“ | G29 | „Weil du früh dabei bist, bekommst du danach noch 3 Monate Plus.“ |
| TXT-142 | /konto/plan | „Dein Gründer-Plus läuft ab am ${d}. Danach bist du wieder bei Gratis.“ (`app/konto/plan/texte.ts:107`) | Grammatik: „läuft ab am“ | „Dein Bonus-Plus läuft am ${d} ab. Danach hast du wieder Gratis.“ |
| TXT-143 | /konto/plan | „FÜR DICH UND EINE FREUNDIN · Duo“ | Nur weibliche Form | „ZU ZWEIT · Duo“ |
| TXT-144 | /konto/plan | „Fotos und mündlich im Tutor“ | Kein Satz; heißt anderswo „Foto deiner Rechnung prüfen“ bzw. „Foto prüfen“. | „Foto-Check und mündlich abfragen“ |
| TXT-145 | /konto/plan | „Podcasts, 20 Lernstapel“ | G3; „Podcast“ heißt anderswo „Podcast und Hörfassung“ | „Zum Anhören, 20 Uploads im Monat“ |
| TXT-146 | /konto/benachrichtigungen | „Hinweise zu meinem Plan – einmal, bevor die Startphase endet und Plus-Funktionen einen Code brauchen“ | „einen Code brauchen“ ist unerklärt (Bezahlen?). | „… einmal, bevor die Startphase endet und Plus etwas kostet“ |
| TXT-147 | Für Eltern, Kosten | „Plus gibt es derzeit über die Startphase, die Schule oder einen Code.“ | „Code“ unerklärt | „… oder einen Gutschein-Code.“ |
| TXT-148 | /preise, FAQ-Lead | „Auch für deine Eltern. Noch was offen? Schreib uns über Kontakt.“ | in Ordnung | bleibt |

### 2.8 Navigation, Tour, Konto, übrige App (`lib/navigation.ts`, `components/tour-texte.ts`, `texte/leer-konto*.txt`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-149 | Menü Lernen | „Dranbleiben“ | Die Seite heißt „Lernplan bis zur Prüfung“ (G12). | „Lernplan“ |
| TXT-150 | Menü Lernen + Konto | „Merkzettel“ (zweimal) | doppelt | nur im Lernen-Menü |
| TXT-151 | Menü Lernen | 12 Einträge („Alle Fächer … Mein Stoff“) | Zu viel für ein Menü; „Notenrechner“ und „Formelsammlung“ sind Werkzeuge, kein Lernen. | Lernen: Fächer · Prüfungen · Übungen · Fehlerheft · Mein Stoff. Rest unter „Werkzeuge“. |
| TXT-152 | Menü Lernen | „Abgaben“ | G26 | „Hausübungen“ |
| TXT-153 | Konto-Menü | „Freunde einladen“ (Startseite: „Freund:innen einladen“) | uneinheitlich | „Leute einladen“ |
| TXT-154 | Konto-Menü | „Mitgliedschaft“ (Seite: „Dein Plan“) | G28 | „Plan & Plus“ |
| TXT-155 | Konto-Menü | „Einstellungen“ (Seite: „Darstellung & Hilfe“) | Menü und Seite heißen verschieden | „Darstellung“ |
| TXT-156 | Lehrkraft-Menü | „Schüler einladen“ (Heute-Kachel: „Schüler:innen per Link oder Code“) | uneinheitlich | „Schüler:innen einladen“ |
| TXT-157 | Tour, Schritt 3 | „Für Aktuelles oder Quellen sucht er selbst im Internet.“ | Widerspricht der Website („Nicht mit irgendwas aus dem Internet.“, `texte-web/funktionen.txt`). | „Er antwortet aus deinem Stoff. Fragst du nach Aktuellem, sucht er im Internet – und sagt dir dann, woher es kommt.“ (Website anpassen, TXT-176) |
| TXT-158 | Tour, Schritt 5 | „Neu dabei – Diese Funktionen sind ganz neu – probier sie aus:“ + 16 Punkte | Changelog im Onboarding, inkl. „SQL üben“, „ER-Diagramm“ für 14-Jährige. | Schritt streichen; Neuigkeiten in „Was ist neu?“ |
| TXT-159 | Tour, Schritt 10 | „Mit Strg+K (am Mac ⌘K) findest du jede Seite …“ (auch auf dem Handy) | Tastenkürzel auf dem Handy | Handy: „Tipp oben auf die Lupe – dann findest du jedes Thema und jede Prüfung.“ |
| TXT-160 | Tour, Ende | „Du bist startklar! … Fächer ansehen · Tutor fragen · Freunde einladen“ | Der wichtigste nächste Schritt (Hochladen) fehlt. | „… Erstes Foto hochladen · Tutor fragen · Fächer ansehen“ |
| TXT-161 | Tour, Schritt 4 | „Alle Fächer mit Lernseiten, Lernkarten, Übungen und Probetests – dazu Prüfungen mit Kalender, deine Abgaben mit freiwilligen Bonus-Beispielen, das Fehlerheft, die Matura, die Formelsammlung und dein Merkzettel.“ | Aufzählung von 9 Dingen in einem Tour-Schritt. | „Dein ganzer Stoff nach Fach – mit Prüfungen, Übungen und Fehlerheft.“ |
| TXT-162 | /konto | „KONTO-CHECK 2 / 5 · 3 kleine Schritte fehlen noch. … Passkey hinzufügen (offen) · Zwei-Faktor einschalten (offen)“ | Sicherheits-Extras als „fehlend“ markiert, für 14-Jährige Fachsprache. | „Optional: Anmeldung mit Face ID einrichten“ (Zwei-Faktor nur in „Sicherheit“) |
| TXT-163 | /konto | „Daten & Privatsphäre – KI-Tutor noch nicht erlaubt“ | Die Zustimmung gilt für alle KI-Funktionen, nicht nur den Tutor. | „KI noch nicht erlaubt“ |
| TXT-164 | /tutor, Zustimmung | „Ich bin mindestens 14 Jahre alt – oder meine Eltern haben über den Link in ihrer E-Mail zugestimmt.“ + Knopf „Einverstanden, Tutor nutzen“ | Gilt für alle KI-Funktionen. Einwilligungstext davor ca. 190 Wörter (schon am 4.12. bemängelt). | Zwei Sätze + „Mehr dazu“: „Für Tutor, Hochladen und Übungen nutzt Prepped eine KI (Claude von Anthropic, USA). Wir schicken deine Fragen und deinen Stoff hin, deinen Namen nicht.“ Knopf: „Einverstanden – KI nutzen“ |
| TXT-165 | Prüfung, Art-Kürzel | „SWH“ | G10 | „Wiederholung“ |
| TXT-166 | Probematura | „Einmal Matura, bevor sie zählt.“ / Kachel „Probe-Matura“ | Satz gut, Name s. G9 | „Probematura“ |
| TXT-167 | Fehlerheft/Ratgeber | „Probe-Schularbeit aus deinen Fehlern“ / Menü „Probeschularbeit“ | G8 | „Probeschularbeit aus deinen Fehlern“ |
| TXT-168 | Eltern-Mail (unter 14) | Betreff „Tim möchte den KI-Tutor nutzen – bitte um Ihre Zustimmung“ | Die Zustimmung gilt für alle KI-Funktionen, auch das Hochladen. Eltern stimmen sonst einem engeren Zweck zu, als tatsächlich gemeint ist. | „Tim möchte mit Prepped lernen – Ihre Zustimmung zur KI“ |

### 2.9 Übrige Website-Seiten und Ratgeber (`texte-web/*.txt`)

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-169 | Für Eltern, Daten | „Wenn du den KI-Tutor nutzt, schicken wir deine Frage und den nötigen Stoff an unseren KI-Anbieter Anthropic … Dein Name wird dabei nie mitgeschickt. … Du kannst deine Daten jederzeit herunterladen und dein Konto löschen.“ | Seite siezt Eltern, dieser Absatz duzt plötzlich. | „Wenn Ihr Kind den KI-Tutor nutzt, schicken wir die Frage und den nötigen Stoff an Anthropic … Der Name Ihres Kindes wird nie mitgeschickt. … Sie können die Daten jederzeit herunterladen und das Konto löschen.“ |
| TXT-170 | Für Eltern, unter 14 | „Ohne Zustimmung: Lernseiten, Lernkarten, Gruppen und alles ohne KI gehen trotzdem. Gesperrt sind KI-Tutor, Hochladen mit KI und KI-Übungen.“ | Klingt, als könne das Kind ohne Zustimmung eigene Lernseiten nutzen. Ohne Klasse/Lehrkraft gibt es aber keine (die entstehen nur mit KI). | „Ohne Zustimmung kann Ihr Kind Lernseiten nutzen, die eine Lehrkraft freigegeben hat, und in Gruppen mitmachen. Aus eigenen Fotos Lernseiten bauen geht erst mit Ihrer Zustimmung.“ |
| TXT-171 | Für Schulen, Hero | „Du lädst dein Tafelbild hoch. Die KI baut Lernseite, Lernkarten und Quiz. Du prüfst und gibst frei.“ | Duzt Lehrkräfte; die App siezt sie. | „Sie laden Ihr Tafelbild hoch. Prepped baut Lernseite, Lernkarten und Quiz. Sie prüfen und geben frei.“ |
| TXT-172 | Für Schulen | „Eine Plattform. Vier Blicke.“ | KI-typisches Stakkato, sagt nichts | „Für Lehrkräfte, Direktion, IT und Träger“ |
| TXT-173 | Für Schulen | „Du bleibst die Instanz.“ | „Instanz“ ist Amtsdeutsch; Duzen | „Sie entscheiden, was die Klasse sieht.“ |
| TXT-174 | Für Schulen | „Neue Funktionen per Schalter“ | internes Wort | „Neue Funktionen schalten Sie selbst ein“ |
| TXT-175 | Für Schulen | „BAUKASTEN · MATHE 7B“ / „Alles im Baukasten änderbar.“ | „Baukasten“ ohne Erklärung | „ENTWURF · MATHE 7B“ / „Alles lässt sich danach bearbeiten.“ |
| TXT-176 | Funktionen, Tutor | „Er antwortet mit dem, was in deinem Heft steht. Nicht mit irgendwas aus dem Internet.“ | Widerspricht der App-Tour (TXT-157). | „Er antwortet aus deinem Stoff. Wenn er doch im Internet nachsieht, sagt er dir das.“ |
| TXT-177 | Funktionen, Tutor-Titel | „Hilft dir drauf. Nicht drüber.“ | „Nicht drüber“ versteht man nicht. | „Bringt dich drauf. Sagt's dir nicht vor.“ |
| TXT-178 | Funktionen, Lernseiten | „Kurz erklärt, in deinen Worten.“ | Falsch: Die KI formuliert in eigenen Worten (Urheberrecht, `rundgang.md` 10 #6), nicht in denen der Schüler:innen. | „Kurz erklärt, nah an deinem Heft.“ |
| TXT-179 | Funktionen, Hero | „Dein Stoff. Endlich lernbar.“ | „Endlich“ unterstellt, dass es vorher nicht ging; „lernbar“ ist ein Kunstwort. | „Aus deinem Heft wird Lernstoff.“ |
| TXT-180 | So funktioniert's, Badge | „5 Schritte, einmal eingerichtet“ | „einmal eingerichtet“ bleibt unklar | „In 5 Schritten zur Schularbeit“ |
| TXT-181 | So funktioniert's, Video | „Video kommt bald · Bis dahin: der interaktive Rundgang, ohne Anmeldung.“ | Die Startseite hat ein Video („▶ Video abspielen“, „Prepped in 28 Sekunden“). | Das Startseiten-Video einbinden oder Satz streichen. |
| TXT-182 | So funktioniert's, Schritt 2 | „Nur dein Stoff, nicht irgendwas aus dem Internet“ | Die KI fügt Bilder aus freien Bilddatenbanken ein (`rundgang.md` 10 #6). | „Aus deinem Stoff, nicht aus einem fremden Lehrbuch“ |
| TXT-183 | So funktioniert's, Schritt 3 | „Trag den Termin ein. Prepped zeigt dir, was drankommt.“ | Prepped weiß es nur, wenn man Themen auswählt. | „Trag den Termin ein und wähl, was drankommt. Daraus wird deine Checkliste.“ |
| TXT-184 | So funktioniert's, Schritt 4 | „Probetest. Wie die echte.“ | Übertreibt; anderswo ehrlich „ungefähre Note“ | „Probeschularbeit. Bevor es zählt.“ |
| TXT-185 | Demo-Rundgang, Schluss | „Be prepared.“ | Überall sonst „Be prepped.“ | „Be prepped.“ |
| TXT-186 | Demo-Rundgang, Schritt 7 | „Stoff rein. Seite raus.“ | fünfte Variante des Slogans (TXT-005) | „Tafelbild fotografieren, Lernseite bekommen.“ |
| TXT-187 | Fußzeile / Seite | „Firmen & Sponsoring“ (Fußzeile) / „Zusammenarbeit & Sponsoring.“ (Seitentitel) | zwei Namen | einheitlich „Zusammenarbeit & Sponsoring“ |
| TXT-188 | Für Schulen, Formular | „Du bist · … Schülerin/Schüler · Eltern“ | Schrägstrich-Form, sonst Doppelpunkt | „Schüler:in“ |
| TXT-189 | Hilfe, Artikel 1 | „Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.“ | Der meistgelesene Hilfe-Artikel setzt einen Lehrkraft-Code voraus; „Account“ (G27). | „Registrieren geht mit deiner E-Mail in einer Minute. Einen Code brauchst du nur für deine Klasse.“ |
| TXT-190 | Hilfe | „Wer die Unterlagen hochgeladen hat und die Gruppen-Admins können die Lernseiten der Gruppe im Baukasten ändern.“ | „Baukasten“ (G32) | „… können die Lernseiten der Gruppe bearbeiten.“ |
| TXT-191 | Hilfe | „Du erklärst ein Thema, Mia (die KI) fragt wie eine Mitschülerin nach.“ | wie TXT-126 | „Du erklärst ein Thema, die KI fragt nach, bis es sitzt.“ |
| TXT-192 | Ratgeber „Schularbeit vorbereiten“ | „SO GEHT'S IN PREPPED · Probe-Schularbeit mit Uhr und Note · Der Probetest in Prepped läuft ähnlich wie eine Schularbeit …“ | Zwei Namen in Überschrift und erstem Satz (G8). | „Probeschularbeit mit Uhr und Note · Die Probeschularbeit in Prepped läuft wie eine echte: Zeit läuft, lösen, abgeben.“ |
| TXT-193 | Ratgeber „Schularbeit vorbereiten“ | „Wenn du deinen Stoff in Prepped hochlädst, bekommst du daraus eine Lernseite, Lernkarten und Übungen …“ | Übungen nur mit Plus | „… bekommst du daraus eine Lernseite und Lernkarten (mit Plus auch Übungen) …“ |
| TXT-194 | Ratgeber, CTA | „Kostenlos ausprobieren“ (Website-Knöpfe sonst: „Kostenlos starten“) | uneinheitlich | „Kostenlos starten“ |
| TXT-195 | Über uns | „Gratis heißt gratis. Ein Abo startet nie von selbst.“ | Gut. Aber: Die Startseite verspricht Gratis „Übungen“, die es nicht gibt (TXT-021). Das untergräbt genau diesen Satz. | bleibt – erst nach Korrektur von TXT-021/TXT-002 glaubwürdig |
| TXT-196 | FAQ | „Eine Lern-Web-App für Schüler:innen in Österreich, von der Unterstufe bis zur Matura.“ | „Lern-Web-App“ ist Technikwort | „Eine App zum Lernen für Schularbeit, Test und Matura – im Browser, ohne Store.“ |

**Summe: 196 Zeilen.** Davon Startseite 27, Registrierung/Login 15, Heute 21, Hochladen 30, Fehlermeldungen 24, Leerzustände 17, Preise 14, Navigation/Konto/übrige App 20, übrige Website 28.

---

## 3 Positionierung

### 3.1 Prüfung der Arbeitshypothese „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“

| Kriterium | Urteil | Begründung |
|---|---|---|
| Verständlichkeit | mittel | Jedes Wort versteht man, aber man weiß danach nicht, was man tun soll und was passiert. |
| Natürlichkeit | schwach | „Prüfungsvorbereitung“ ist ein Wort für Elternabende und Broschüren. Jugendliche sagen „lernen“, „für die Schularbeit lernen“ [Annahme]. |
| Differenzierung | schwach | Beschreibt die Kategorie. StudySmarter („SKRIPT REIN. LERNPLAN RAUS.“) und sofatutor versprechen dasselbe (`research/wettbewerb.md` §5). „Deine Übungen“ kann jeder KI-Chat. |
| Form | KI-typisch | Dreiklang mit dreimal „Dein/Deine“ ist das häufigste Muster generierter Slogans. Er klingt nach Agentur, nicht nach Prepped. |
| Zielgruppe | passt zu Eltern/Schulen, nicht zu 14–19 | Klingt nach Zuständigkeit, nicht nach Erleichterung. |
| Wahrheitsgehalt | eingeschränkt | „Deine Übungen“ entstehen im Gratis-Plan beim Hochladen nicht (Plus). |

**Urteil [Empfehlung]:** Als interne Positionierung (ein Satz für Pitch, Presse, Schulen) taugt der Gedanke „dein eigener Stoff“. Als Headline nicht. Für die Headline ist der **Termin** stärker als der Stoff: Er ist das einzige, was große Anbieter nicht kennen (Wettbewerbsanalyse §5 „Was noch nicht Standard ist“), und er erzeugt Dringlichkeit.

### 3.2 Prüfung der aktuellen Hero-Headline „Schularbeit am Freitag? Passt.“

Stärken [Beobachtung]:
- Österreichisches Schlüsselwort „Schularbeit“ in der ersten Zeile. Kein Konkurrent spricht so.
- Konkret (Wochentag), situativ, kurz. Sie trifft die Lage der Zielgruppe: Der Termin steht fest.
- Sie zeigt schon den stärksten Unterschied zur Konkurrenz (Termin) – ohne ihn auszusprechen.
- Schon das Audit vom 4.12. nannte sie eine Stärke (`05_design_ux_review.md:231, 240`).

Schwächen:
- „Passt.“ verspricht ein Ergebnis, ohne zu sagen, wie. Für jemanden, der schon nervös ist, kann das abwinkend klingen (wie „wird schon“) [Annahme].
- Die Headline nennt weder den eigenen Stoff noch den Plan; erst die Subline erklärt das, und die beschreibt dann nur die Kategorie („Foto → Lernseite“).
- Sie spricht nicht an: Matura, Tests, Unterstufe ohne Schularbeit am Freitag. (Das ist vertretbar – eine Headline muss nicht alle meinen.)
- Auf dem Handy ist sie zur Hälfte vom Cookie-Banner verdeckt (`shots/web/start-handy-fold.png`). Das ist kein Text-, aber ein Wirkungsproblem.

**Urteil:** Behalten oder minimal ändern. Die Frage ist das Asset; die Antwort „Passt.“ und die Subline sind verbesserbar. Ohne Nutzerdaten würde ich nicht komplett tauschen, sondern A/B-testen: Original vs. Alternative 1 vs. Alternative 3 (Messgröße: Klicks auf „Kostenlos starten“ und abgeschlossene erste Lernseite).

### 3.3 Zehn Alternativen (Headline + Subline)

Regeln, die alle einhalten: keine Superlative, keine „KI-Revolution“, Österreichisch, nichts versprechen, was Gratis nicht kann, höchstens 8 Wörter Headline.

| # | Headline | Subline | Begründung |
|---|---|---|---|
| 1 | **Schularbeit am Freitag? Fang heute an.** | Fotografier dein Heft. Prepped macht daraus Lernseite und Lernkarten und zeigt dir bis Freitag jeden Tag, was noch fehlt. | Behält das stärkste Asset (Frage + Termin). Die Antwort ist eine Handlung statt eines Versprechens. Die Subline verbindet eigenen Stoff und Termin – genau der Unterschied laut Wettbewerbsanalyse. Mein Favorit. |
| 2 | **Lern genau das, was bei deiner Schularbeit kommt.** | Aus deinem Heft, deinen Arbeitsblättern und dem, was deine Lehrkraft angesagt hat – nicht aus irgendeinem Lehrbuch. | Der USP („eigener Stoff“) als Nutzen formuliert, nicht als Funktion. „angesagt“ ist Schulsprache. Schwäche: „genau“ ist ein Versprechen, das an der KI-Qualität hängt. |
| 3 | **Wie bereit bist du für Freitag?** | Trag die Schularbeit ein und lad deinen Stoff hoch. Prepped zeigt dir, was du schon kannst und was noch fehlt. | Frage statt Behauptung. Führt das Bereit-Meter ein, das kein großer Anbieter für Schularbeitstermine hat. Gut für Unentschlossene. |
| 4 | **Dein Heft weiß, was drankommt.** | Fotografier es. Prepped macht daraus Lernkarten, Übungen und eine Probeschularbeit – nur aus deinem Stoff. | Überraschende Perspektive, merkbar. Achtung: „Übungen“/„Probeschularbeit“ nur mit Plus – nach der Startphase Subline anpassen. |
| 5 | **Von „Was kommt dran?“ zu „Kann ich.“** | Prepped macht aus deinem Stoff eine Checkliste und hakt mit dir ab, bis die Schularbeit kommt. | Beschreibt die Verwandlung in Schülersprache. Etwas lang für das Handy. |
| 6 | **Noch vier Tage. Ein Plan.** | Prepped verteilt deinen Stoff auf die Tage bis zur Prüfung. Jeden Tag ein paar Minuten, am letzten Tag Wiederholung. | Termin + Plan, sehr konkret. Spricht die an, die zu spät dran sind (realistischer Normalfall [Annahme]). Kann Druck machen – Tonalität prüfen. |
| 7 | **Üben mit deinem Stoff. Nicht mit irgendeinem.** | Lad Heftfotos oder Arbeitsblätter hoch. Prepped macht Lernkarten daraus, der Tutor gibt Tipps statt Lösungen. | Klar und ehrlich, aber näher an der Kategorie (Wettbewerb kann das auch). Gut als zweite Zeile weiter unten. |
| 8 | **Für Schularbeit und Matura. Mit deinem Stoff.** | Lernseiten, Lernkarten und ein Plan bis zur Prüfung – gemacht für die österreichische Schule. | Sachlich, gut für Suche und Eltern. „österreichische Schule“ ist der lokale Vorteil. Wenig Charme – eher als Meta-Titel/Unterseite. |
| 9 | **Einer lädt hoch. Die ganze Klasse lernt.** | Gründe eine Gruppe, teilt euren Stoff und lernt gemeinsam für dieselbe Schularbeit. | Netzwerkeffekt (Klasse + Termin), den Quizlet/Knowt so nicht haben. Als Hero zu früh, solange Gruppen kein Hauptweg sind; stark für eine eigene Sektion. |
| 10 | **Schularbeit am Freitag? Wir fangen mit einem Foto an.** | Mach ein Foto vom Heft. In ein paar Minuten hast du Lernseite und Lernkarten – und einen Plan bis Freitag. | Nah an Variante 1, aber mit erstem Schritt und Zeitangabe. Die Zeitangabe nur verwenden, wenn die echte Bauzeit gemessen ist (im Test Mock, `rundgang.md` 0). |

Nicht empfohlen (und warum): „Lernen mit KI“, „Dein smarter Lernbegleiter“, „Nie wieder Stress vor Prüfungen“ (Floskel, unhaltbar), „Dein persönlicher KI-Tutor“ (Kategorie, gratis bei Gemini/ChatGPT).

### 3.4 USP-Vermittlung heute

[Beobachtung] Der Unterschied zur Konkurrenz steckt auf der Startseite verteilt in Einzelteilen: Termin (Hero-Frage), Countdown und Checkliste (Abschnitt „Lern-Cockpit“), eigener Stoff (erst Abschnitt 5: „Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch“), Klasse (Abschnitt „Gemeinsam lernen“), österreichische Note 1–5 (Probetest). Nirgends steht er zusammengefasst in einem Satz.

[Empfehlung] Ein Satz direkt unter dem Hero, der die drei Unterschiede verbindet:
> „Prepped kennt den Termin deiner Schularbeit, lernt aus deinem Heft und zeigt dir jeden Tag, wie weit du bist.“

Nicht als USP verkaufen (weil Standard, siehe `research/wettbewerb.md` §6.6): „KI macht Lernkarten“, „Tipps statt Lösungen“, „Podcast“. Diese bleiben als Funktionen, nicht als Versprechen.

---

## 4 Tonalitäts-Leitfaden (1 Seite)

**Wer spricht?** Prepped klingt wie eine Person aus der Oberstufe, die gut erklären kann: locker, direkt, ehrlich, nie von oben herab. Nicht wie eine Lehrkraft, nicht wie eine Werbeagentur, nicht wie ein Influencer.

**1. Anrede**
- Schüler:innen: **du**. Eltern: **Sie**. Lehrkräfte, Direktion, Bildungsdirektion: **Sie** – auch auf der Website (heute duzt `/fuer-schulen` Lehrkräfte, die App siezt sie). Firmen: Sie.
- Nie mischen auf einer Seite (heute Mischung auf `/fuer-eltern`, TXT-169).

**2. Wer handelt?**
- Das Produkt heißt im Satz **Prepped**: „Prepped baut deine Lernseite.“
- „Die KI“ nur dort, wo es um Offenlegung geht (Hinweise, Datenschutz, Einwilligung).
- **„Ich“ nur im Tutor-Chat.** Systemtexte, Assistent und Heute sprechen nie als „ich“.
- Die KI bekommt keinen Namen und keine Rolle als Mitschülerin.

**3. Wörter**
- Österreichisch, wo es ein Schulwort gibt: Schularbeit, Hausübung, Jänner, Angabe, Beispiel (für Rechenaufgabe), Hakerl, Wiederholung, Zweier, Matura, Kompensationsprüfung. Keine Germanismen (Klassenarbeit, Hausaufgabe, Januar, Abi).
- Ein Wort pro Ding (Glossar Teil 1). Neue Produktwörter nur, wenn es kein normales Wort gibt.
- Interne Wörter nie an Nutzer:innen: Admin, Baukasten, Bausteine, Schalter, Stapel, Budget, Tester, Format, Server, Status-Codes.
- Anglizismen nur, wenn sie Alltagssprache der Zielgruppe sind (Upload, Chat, Link, App, Challenge). Nicht: Cockpit, Passkey, Feature, Dashboard.
- Keine künstliche Jugendsprache („lit“, „cringe“, „no cap“). Umgangssprachlich ja („checken“, „draufkommen“, „passt“), Slang nein.

**4. Sätze**
- Ein Gedanke pro Satz. Höchstens 15 Wörter in der App, 20 auf der Website.
- Aktiv statt Passiv („Prepped speichert“ statt „wird gespeichert“).
- Erst der Nutzen, dann die Bedingung: „Mit Datum zeigt dir Prepped den Countdown“ statt „Wenn du ein Datum angibst, wird …“.
- Knöpfe sind Verben: „Foto hochladen“, „Prüfung eintragen“, „Nochmal versuchen“. Kein „OK“, kein „Weiter“, wenn ein konkretes Verb passt.
- Stakkato-Slogans („X rein. Y raus.“, „Drei Schritte. Null Chaos.“) höchstens einmal pro Seite. Sie sind heute das auffälligste KI-Muster der Website.

**5. Ehrlichkeit**
- Nichts versprechen, was der Gratis-Plan nicht kann; Plus-Funktionen immer mit „mit Plus“ kennzeichnen.
- Keine Ergebnisversprechen („Prüfung schaffen“). Schätzungen heißen Schätzungen („ungefähre Note“, „bereit ca. 70 %“).
- Nicht „ehrlich“ über sich selbst sagen. Ehrlich sein reicht.
- Zeitangaben („in ein paar Minuten“, „ca. 3 Minuten“) nur, wenn sie gemessen sind.

**6. Fehlermeldungen – immer drei Teile**
1. Was ist passiert (ohne Schuld beim Nutzer, ohne Technik): „Das Bauen hat nicht geklappt.“
2. Was ist mit meinem Zeug / Kontingent: „Deine Fotos sind noch da. Der Upload zählt nicht.“
3. Was jetzt: Knopf „Nochmal versuchen“ und, wenn nötig, „Fehler-Nr. ABC123 – schreib uns über Feedback“.
- Form: du-Imperativ, ohne „Bitte“ bei einfachen Formularfehlern („Wähl ein Datum aus.“). „Bitte“ nur, wenn wir um etwas Ungewöhnliches bitten.
- Feldfehler nennen das Feld.

**7. Leerzustände – immer drei Teile**
Was kommt hier hin → warum es nützt → ein Knopf zum ersten Schritt. Beispiel Fehlerheft (gut): „Noch leer – gut so!“

**8. Gendern**
- Bevorzugt neutrale Wörter: Lehrkraft, Leute, alle, wer, Klasse, Schulmitglieder.
- Wo das nicht geht: Doppelpunkt (Schüler:innen), wie heute schon überwiegend. Nicht mischen mit Schrägstrich („Schülerin/Schüler“), Paarform („Mitschülerinnen und Mitschülern“) oder nur männlich/weiblich („Tester“, „eine Freundin“, „einer 10-Jährigen“).
- In Knöpfen, Headlines und Menüs möglichst ohne Doppelpunkt (Lesefluss): „Leute einladen“ statt „Freund:innen einladen“.
- Zielgruppen-Einschätzung [Annahme]: Für 14–19-Jährige ist der Doppelpunkt aus Schulmaterial bekannt und kein Hindernis. Für einen Teil der Eltern kann er ein Reizthema sein. Neutral formulieren entschärft beides.

**9. Zahlen, Daten, Formate**
- Datum: „30. Jänner 2027“ im Fließtext, „30.1.2027“ nur in Tabellen. Nie „Ab dem 1.“ ohne Monat.
- Geldbeträge in Euro, nie Dollar. Kontingente in Nutzerwährung („3 Uploads“), nie in Kosten.
- Emojis: in Systemtexten sparsam (höchstens als Symbol vor Bereichen, z. B. „📅 Lernplan“). Nicht in Fehlermeldungen außer ⚠.

**10. Prüffragen vor jedem neuen Text**
Versteht es eine 14-Jährige beim ersten Lesen? Steht das Wort so im Glossar? Spricht „Prepped“ (nicht „ich“, nicht „die KI“)? Ist es für den Gratis-Plan wahr? Gibt es einen nächsten Schritt?

---

## 5 Verbesserungen im Audit-Format

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| UXW-01 | Hochladen, Assistent, Probematura, Schritte, Erklär's zurück | KI-Zustimmung ist „im Tutor“ versteckt; Meldung „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“ ohne Link bzw. mit Umweg | `texte/s1-12…`, `rundgang.md` 2.3 (10 Extra-Klicks), 5.3 | Erste Lernseite scheitert beim ersten Versuch; Abbruch vor dem Aha-Moment [Annahme] | Zustimmung kurz (2 Sätze) direkt dort, wo sie gebraucht wird; ein Name „KI-Zustimmung“ | Aktivierung | M | **P0** | `components/StoffTexte.ts`, `app/erste-seite/texte.ts`, `lib/probe-matura.ts:295`, `app/uebungen/*` |
| UXW-02 | Heute „Erste Schritte“, /mitschriften, /hochladen | „Mitschrift hochladen“ heißt einmal „Lernseite bauen“, einmal „Datei an Lehrkraft/Admin schicken“ | `texte/leer-heute.txt`, `texte/leer-mitschriften.txt` | Neue landen im falschen Weg; Fotos gehen ggf. an „den Admin“ | Erste-Schritte-Karte → „Erstes Foto hochladen“ (/erste-seite); /mitschriften umbenennen „Datei an Lehrkraft schicken“, nur mit Lehrkraft | Aktivierung, Vertrauen | S | **P0** | `app/heute-texte.ts`, App-Heute-Karte, `app/mitschriften/*`, `lib/navigation.ts` |
| UXW-03 | Startseite, Ratgeber, Video | Gratis-Versprechen „Übungen“ widerspricht Preistabelle | `app/landing-texte.ts:20, 89, 214`; `texte-web/preise.txt`; `lib/stoff-bau.ts:121` | Enttäuschung nach Startphase; Glaubwürdigkeit „Gratis heißt gratis“ | Überall „Lernseite und Lernkarten (mit Plus auch Übungen)“ | Vertrauen, Churn nach 30.1.2027 | S | **P1** | `app/landing-texte.ts`, `lib/ratgeber/artikel/*` |
| UXW-04 | Funktionen, So funktioniert's, App-Tour | Tutor „nicht aus dem Internet“ vs. „sucht selbst im Internet“ | `texte-web/funktionen.txt`, `components/tour-texte.ts` `tutor.text` | Eltern/Lehrkräfte finden den Widerspruch → Misstrauen | Eine wahre Formulierung (TXT-157/176/182) | Vertrauen B2B/Eltern | S | **P1** | `app/funktionen/texte.tsx`, `app/so-funktionierts/texte.tsx`, `components/tour-texte.ts` |
| UXW-05 | gesamte App | Kein Glossar: Stapel/Lernstapel, Stoff/Material/Unterlagen, Übungsset/Übungen, 4 Probe-Namen, Konto/Account, Chat/Gespräch | Teil 1, Zählung | Lernaufwand für jede Seite, Fehlbedienung | Glossar G1–G33 verbindlich machen; per Suchen/Ersetzen in Sprachdateien | Aktivierung, Support | M | **P1** | alle `*texte*.ts`, `lib/navigation.ts` |
| UXW-06 | KI-Fehlermeldungen | „Fehler der KI (?)“, „keine Bausteine geliefert“, „Kein lesbares Material.“, Dollar-Budget | TXT-094…103 | Nutzer:innen wissen nicht, ob es an ihnen liegt, ob der Upload zählt, was jetzt | Drei-Teile-Formel (Leitfaden §6); Kontingent bei Fehler nicht abziehen | Vertrauen, Wiederkehr | M | **P1** | `lib/stoff-bau.ts`, `lib/ki-bau.ts`, `lib/probe*.ts`, `lib/podcast.ts`, `lib/fehlertext*` |
| UXW-07 | Startseite Hero | „Passt.“ ohne Mechanismus; Subline = Kategorie; Cookie-Banner verdeckt Hero mobil | TXT-001/002/027, `start-handy-fold.png` | Erster Eindruck, Klickrate [nicht gemessen] | Alternative 1 testen; USP-Satz unter den Hero; Banner auf 2 Zeilen | Conversion | S | **P1** | `app/landing-texte.ts`, `lib/texte/rahmen.ts` |
| UXW-08 | Registrierung | 3 Code-Arten, Pflicht-Haken „Verstanden“ als Hinweis getarnt, Rechtsabsatz, „Account/Konto“ | TXT-028…037, `rundgang.md` 2.1 #8 | Unnötige Reibung vor dem ersten Erfolg | Schritt 2 auf Alter + optionalen Klassen-Code reduzieren; Statistik als Satz | Aktivierung | S | **P1** | `app/registrieren/texte.ts` + Formular |
| UXW-09 | Heute | 3 parallele Einstiege; Vorlagen ergeben „Schularbeit Geschichte in Mathematik“; falsche Zustände („Noch nichts angefangen“, „In ein paar Minuten…“ nach Fertigstellung) | TXT-043…056 | Neue verstehen nicht, was zu tun ist; App wirkt fehlerhaft | Ein Einstieg (Foto), Vorlagen umbauen, zustandsabhängige Texte | Aktivierung | M | **P1** | `app/heute-texte.ts`, `app/Heute.tsx`, `app/erste-seite/texte.ts` |
| UXW-10 | Für Eltern, Eltern-Mail | Sie/du-Mischung; „alles ohne KI geht trotzdem“ irreführend; Betreff nennt nur den Tutor | TXT-169/170/168 | Eltern stimmen einem anderen Umfang zu, als gemeint; Vertrauen | Sie-Form durchziehen; Umfang der Zustimmung klar benennen | Vertrauen, Rechtssicherheit | S | **P1** | `app/fuer-eltern/texte.ts`, Eltern-Mail-Vorlage |
| UXW-11 | Cookie-Banner | Kurztext verschweigt Session-Aufzeichnung, die im Detailtext steht; „lädt schneller“ unklar | `lib/texte/rahmen.ts:46` vs. `statistik` | Transparenz gegenüber Eltern/Schulen | TXT-027 | Vertrauen | S | **P1** | `lib/texte/rahmen.ts` |
| UXW-12 | /uebungen, Hilfe | KI als „Mia aus deiner Klasse“ (seit 4.12. offen) | `app/uebungen/texte.tsx:142`, `texte-web/hilfe.txt` | KI wird als Mensch/Mitschülerin dargestellt – heikel bei Kindern | TXT-126/191 | Vertrauen, Jugendschutz | S | **P2** | `app/uebungen/texte.tsx`, `lib/hilfe.ts` |
| UXW-13 | /uebungen u. a. | „BETA – Du bist Tester: Du siehst neue Funktionen zuerst.“ 8× | `components/BetaAbzeichen.tsx:9` | Interner Status, wirkt unfertig | Abzeichen „Neu“ | Wahrgenommene Qualität | S | **P2** | `components/BetaAbzeichen.tsx`, `components/kleine-texte.ts` |
| UXW-14 | App allgemein | „Admin“ als Ansprechpartner für Schüler:innen ohne Schule | TXT-061, TXT-083, TXT-084, TXT-036 | Unklar, wer Daten sieht und wer hilft | „das Prepped-Team“; Sichtbarkeit klar benennen | Vertrauen | S | **P2** | `app/heute-texte.ts`, `app/hochladen/texte.ts`, `app/registrieren/texte.ts` |
| UXW-15 | Für Schulen, Startseite | Lehrkräfte geduzt (Website) vs. gesiezt (App); „Instanz“, „Schalter“, „Baukasten“ | TXT-020, 171–175 | Wirkt für Direktion/Bildungsdirektion unprofessionell [Annahme] | Sie-Form, interne Wörter raus | B2B-Conversion | S | **P2** | `app/fuer-schulen/texte.ts`, `app/landing-texte.ts` |
| UXW-16 | Preise, Plan | Produktnamen-Inflation (Gratis, Plus, Duo, Schularbeits-Pass, Gruppen-Pass, Startphase-Ticket, Gründer-Plus, Schul-Plan) | `texte/leer-konto-plan.txt`, `texte-web/preise.txt` | Preislogik schwer erfassbar | Auf Gratis / Plus / Schul-Plan + Früh-dabei-Bonus reduzieren; nicht verfügbare Pläne („Bald verfügbar“) ausblenden | Conversion zu Plus | M | **P2** | `app/konto/plan/texte.ts`, `app/preise/texte.tsx` |
| UXW-17 | Navigation | 12 Einträge im Lernen-Menü, „Dranbleiben“ ≠ Seitentitel, Merkzettel doppelt, „Mitgliedschaft“ ≠ „Dein Plan“ | `lib/navigation.ts:63-76, 193-200` | Orientierung | TXT-149…155 | Nutzung | S | **P2** | `lib/navigation.ts` |
| UXW-18 | Formulare | Bitte-Infinitiv/Imperativ gemischt, „prüfe/prüf“, Feld nicht genannt | grep: 12× „Bitte ein Fach wählen.“, 5× „Bitte prüfe deine Eingaben.“ | Amtston, unklare Fehler | Leitfaden §6 | Qualität | M | **P3** | `lib/texte/meldungen/*` |
| UXW-19 | Website | Selbstlob „ehrlich“ 4×; Slogan „rein/raus“ 5×; Schrittzahl 3/4/5/8 | TXT-005, 010, 137, 180 | KI-Anmutung, Beliebigkeit | Je Seite ein Slogan, „ehrlich“ streichen, Schrittzahl einheitlich | Markenwirkung | S | **P3** | `app/landing-texte.ts`, `app/preise/texte.tsx`, `app/funktionen/texte.tsx` |
| UXW-20 | Plan/Preise | „Gründer-Vorteil“, „als Gründer:in“; Grammatik „läuft ab am“ | TXT-023, 141, 142 | Missverständlich | „Früh-dabei-Bonus“ | Klarheit | S | **P3** | `app/konto/plan/texte.ts`, `app/landing-texte.ts`, `app/preise/texte.tsx` |
| UXW-21 | Startseite Meta | „Lernplattform für Schulen in Österreich“ als Suchtitel für Schüler:innen | `app/landing-texte.ts:9` | Suchtreffer sprechen falsche Zielgruppe an [Annahme] | TXT-026 | SEO/Akquise | S | **P2** | `app/landing-texte.ts` |
| UXW-22 | Login | „Sacré Coeur? Hier anmelden“ auf der allgemeinen Anmeldeseite | `app/login/texte.ts:73` | Wirkt wie Schulprojekt; verwirrt alle anderen | „Mit Schul-Konto anmelden“ | Wahrgenommene Reife | S | **P2** | `app/login/texte.ts` |

---

## 6 Reduktion: KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD

| Aktion | Element |
|---|---|
| **KEEP** | Hero-Frage „Schularbeit am Freitag?“; „Sagt's dir nicht vor.“; „Kein Schummeln. Nur Kapieren.“; „Noch leer – gut so!“ (Fehlerheft); „Noch 3 Punkte, dann bist du prepped.“; „Deine erste Seite steht!“; „Probieren, bevor es zählt.“ / „Einmal Matura, bevor sie zählt.“; „Was brauche ich für den Zweier?“; „Fragen? Abgehakt.“; „Hier gibt's nichts zum Abhaken.“ (404); „ÜBUNG · keine offizielle Matura-Aufgabe“; „Von einer KI erstellt – kann Fehler enthalten. Vergleich die Seite mit deinen Unterlagen.“; Notenrechner-Hinweis zur LBVO; österreichisches Vokabular insgesamt; „Kurz-Revanche“ als Wort; Presse „Der Haken im d.“ |
| **IMPROVE** | Hero-Antwort „Passt.“ + Subline; Hochladen-Seite (Lead, Regeln, Kontingentzeile, Checkbox); alle KI-Fehlermeldungen; Registrierung Schritt 2; Heute-Vorlagen; Für Eltern (Sie-Form, Umfang Zustimmung); Cookie-Banner |
| **REMOVE** | „Du bist Tester“-Tooltip; „Mia aus deiner Klasse“; Tour-Schritt „Neu dabei“ (16 Punkte); Schul-Code in der Registrierung; Statistik-Pflichthaken; „Sacré Coeur?“-Link; Monatlich/Jährlich-Umschalter ohne Preise; „Startphase-Ticket“; „Ehrlich und vollständig.“ / „Kurz und ehrlich.“; Dollar-Beträge in Schülertexten; Begriff „Stapel“ |
| **MERGE** | Probetest + Probeschularbeit + Probe-Schularbeit → „Probeschularbeit“; Übungsset/KI-Übungen/Eigene Übungen mit KI → „Übungen“; Kurs + Klasse (Schülersicht) → „Klasse“; Fehler-Training + Kurz-Revanche → „Revanche“; Chat + Gespräch → „Chat“; „Erklär's mir“ + „Erklär's mir zurück“ → „Erklär's zurück“; die 5 Demo-Linktexte → „Demo ansehen – ohne Anmeldung“; die 5 „rein/raus“-Slogans → einer |
| **HIDE** | „Bald verfügbar“-Pläne (Duo, Schularbeits-Pass) bis sie buchbar sind; Tagesziel/Serie/Wochenziel bis zur ersten Lernaktion; Tutor-Beispiel „Wo im Video …“ ohne Videos; /mitschriften und /fragen ohne Lehrkraft; „Klasse beitreten“ als erste Erste-Schritte-Karte |
| **MOVE** | USP-Satz „Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch“ direkt unter den Hero; Haftungshinweis vom Hochladen-Formular in die Nutzungsbedingungen; Zuständigkeits-Absatz von der Registrierung in die Datenschutzerklärung; Schulsuche aus dem Hero in die Fußzeile/Schulen-Sektion; Notenrechner/Formelsammlung aus „Lernen“ in „Werkzeuge“ |
| **ADD** | Glossar als Datei im Repo (z. B. `docs/glossar.md`) und Prüfung im Review; Drei-Teile-Formel für Fehler; Leertext für /suche; „Dein Fach fehlt?“-Hinweis beim Hochladen; Zustand „fertig“ für die Erste-Seite-Karte; USP-Satz unter dem Hero; „diese Frage zählt nicht“ bei Tutor-Fehlern (mit Code-Änderung) |

---

## Meine 5 wichtigsten Punkte

1. **Die KI-Zustimmung blockiert den ersten Erfolg – und der Text schickt Nutzer:innen in den falschen Bereich.** „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“ kostet im Rundgang 10 Extra-Klicks bei der ersten Lernseite. Zwei Sätze Zustimmung direkt am Hochladen-Knopf lösen das (UXW-01, P0).
2. **„Mitschrift hochladen“ bedeutet zwei gegensätzliche Dinge.** Der erste Schritt auf Heute führt zu einer Seite, die Fotos an „die Lehrkraft … oder an den Admin“ schickt, statt eine Lernseite zu bauen (UXW-02, P0).
3. **Ein Glossar, und zwar jetzt.** Stapel, Material, Unterlagen, Übungsset, vier Probe-Namen, drei Code-Arten, Konto/Account, Kurs/Klasse/Gruppe: Mit 33 festen Begriffen (Teil 1) wird die App spürbar einfacher, ohne eine Zeile Logik zu ändern (UXW-05).
4. **Versprechen und Produkt angleichen.** Gratis-„Übungen“, Tutor „nicht aus dem Internet“, „Alles andere geht sofort“ unter 14, „Nur für dich“ mit Admin-Freigabe, Cookie-Kurztext ohne Aufzeichnungen. Jeder dieser Sätze ist einzeln klein, zusammen gefährden sie das wichtigste Markenversprechen „Gratis heißt gratis“ bei Eltern und Schulen (UXW-03/04/10/11).
5. **Die Headline-Frage behalten, die Antwort ändern.** „Schularbeit am Freitag?“ ist das beste Stück Text von Prepped, weil es den Termin anspricht – das, was große KI-Anbieter nicht kennen. „Passt.“ und die Kategorie-Subline verschenken diesen Vorsprung. Vorschlag: „Schularbeit am Freitag? Fang heute an.“ plus Subline mit Stoff + Plan, A/B gegen das Original (Teil 3).

## Wo ich anderen Experten widersprechen würde (erwartet)

- **Gegen „Hero komplett neu“ (erwarte ich von Growth/CEO):** Die Arbeitshypothese „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ ist schwächer als die heutige Headline – abstrakt, Kategorie, KI-typischer Dreiklang. Ich würde die Frage behalten und nur die Antwort testen.
- **Gegen „Tonalität ist schon gut, Texte sind kein Thema“ (erwarte ich vom Design/CDO, Audit 4.12.: „Die Stimme bleibt“):** Auf der Website ja. In der App sind Texte heute ein Hauptgrund für Verwirrung beim ersten Durchgang; ein Glossar bringt mehr als jedes neue Layout-Element.
- **Gegen „mehr erklären, mehr Hinweise“ (erwarte ich von Recht/Datenschutz):** Mehr Hinweistext an der Oberfläche schützt nicht besser, er wird überlesen. Kurzform am Ort der Handlung + Link zur Langfassung ist für 14-Jährige wirksamer [Annahme]. Inhaltlich gebe ich Datenschutz recht: Die Lücken (Aufzeichnungen im Cookie-Kurztext, Umfang der Elternzustimmung, „Nur für dich“ mit Admin-Freigabe) müssen geschlossen werden – nur eben in kurzen Sätzen.
- **Gegen „Doppelpunkt-Gendern raus, um Eltern nicht zu verärgern“ (möglich von Business):** Kein Rückbau aus Prinzip; neutral formulieren löst das meiste, der Doppelpunkt bleibt für den Rest. Wichtiger ist, die Mischformen (Schrägstrich, Paarform, nur männlich/weiblich) zu beseitigen.
- **Gegen „Lehrkräfte duzen, weil die Marke jung ist“ (möglich vom Marketing):** Die Website duzt Lehrkräfte, die App siezt sie. Für Direktion und Bildungsdirektion (die Käufer) ist das Sie die sichere Wahl.

---

### Für das Design-Artefakt (Hinweis an den Hauptagenten)

Der Projekteigentümer wünscht ein Design-Artefakt mit Unterschieden und Vorschlägen. Geeignete Inhalte aus diesem Bericht: (a) Vorher/Nachher-Karten für Hero (Original vs. Alternativen 1, 3, 4), (b) Hochladen-Seite vorher (Lead + 4 Regeln + Kontingentzeile) vs. nachher (TXT-065…076), (c) Fehlermeldung „Fehler der KI (?)“ vs. Drei-Teile-Formel, (d) Glossar-Tabelle als „ein Wort pro Ding“-Übersicht, (e) Widerspruchs-Paare (Gratis-Übungen, Internet-Tutor, Mitschrift).
