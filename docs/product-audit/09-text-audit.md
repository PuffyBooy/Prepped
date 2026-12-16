# 09 · Text-Audit

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

Dieses Kapitel prüft alle sichtbaren Texte von Website und App: Wie klingen sie, welche Begriffe gelten, welche Sätze sind falsch, unklar oder widersprüchlich, und wie sollen neue Texte geschrieben werden?

Grundlage ist der UX-Writing-Bericht ([UXW](anhang/06-ux-writing.md)) mit 196 geprüften Textstellen, ergänzt um Funde aus [UX](anhang/02-ux-research.md), [ONB](anhang/03-onboarding.md), der [Schüler-Simulation](anhang/08-schueler-simulation.md) (als Simulation gekennzeichnet) und dem [Rundgang](anhang/rundgang.md). Für Prioritäten und Entscheidungen gilt die [Expertendiskussion](anhang/expertendiskussion.md).

**Grenzen:** Kein Nutzertest; wie Schüler die Texte verstehen, ist abgeleitet [Annahme]. KI-Texte (Tutor, Lernseiten) waren im Test ein Mock und werden nicht bewertet. Startphase: live 30.1.2027 (Admin-Einstellung), lokal 31.8.2027 (Testartefakt). Die lokale Fächerliste (Chemie, Biologie, Latein, Mathematik) kann eine Eigenheit der Testinstanz sein; die Diskussion behandelt die volle Fächerliste trotzdem als P1-1.

---

## 9.1 Bewertung

| Punkt | Urteil |
|---|---|
| Note Texte | **5,5/10** (UXW, von der Diskussion übernommen) |
| Website | [Beobachtung] über dem Niveau typischer Start-up-Seiten: kurze Sätze, österreichisches Schulvokabular („Schularbeit“, „Jänner“, „Hausübung“, „Hakerl“, „Was brauche ich für den Zweier?“). Ein grep nach typischen Marketing-Floskeln („nahtlos“, „revolutionär“, „mühelos“, „im Handumdrehen“) findet 0 Treffer. Germanismen („Januar“, „Klassenarbeit“, „Hausaufgabe“) kommen im deutschen Text nicht vor. |
| App | deutlich schwächer, drei Hauptprobleme (unten) |
| Seit 4.12. | besser: Login-Sperrmeldung jetzt deutsch. Unverändert: „Mia aus deiner Klasse (die KI)“, KI-Budget in Dollar, langer KI-Hinweis vor dem Tutor, kein Glossar. Neu dazu: „Dranbleiben“, „Kurz-Revanche“, „Wissenslandkarte“, „Gruppen-Pass“, „Duo“, „Schularbeits-Pass“, „Startphase-Ticket“, „Gründer-Plus“, 8× „BETA – Du bist Tester“. Die Begriffsverwirrung ist größer geworden. |

**Die drei Hauptprobleme der App-Texte** [Beobachtung, UXW §0]:

1. **Ein Ding, viele Namen.** Was man hochlädt, heißt „Stoff“, „Unterlagen“, „Material“, „Lernstoff“, „Mitschrift“. Ein Upload heißt „Lernstapel“, „Stapel“, „Lernseiten bauen“. Die Probe vor der Prüfung heißt „Probetest“, „Probeschularbeit“, „Probe-Schularbeit“, „Probe-Matura“. „Mitschrift hochladen“ bedeutet an einer Stelle „daraus baut Prepped Lernseiten“, an einer anderen „die Datei geht an die Lehrkraft oder an den Admin“.
2. **Die App spricht über sich selbst.** Interne Wörter kommen ungefiltert an: „Admin“, „Baukasten“, „Bausteine“, „KI-Budget (… $)“, „Fehler der KI (?)“, „Du bist Tester“, „Stufe 0/4“. Rechtstexte stehen dort, wo der nächste Schritt hingehört.
3. **Versprechen und Produkt passen nicht überall zusammen.** Gratis-„Übungen“ (gibt es beim Hochladen nur mit Plus, `lib/stoff-bau.ts:121`), Tutor „nicht mit irgendwas aus dem Internet“ gegen „sucht selbst im Internet“, Lernkarten „Was du nicht kannst, kommt öfter“ (nicht gebaut). Das kostet Glaubwürdigkeit genau bei Eltern und Lehrkräften.

**Was die Diskussion entschieden hat:**
- **P0-3:** falsche Versprechen sofort entfernen: Lernkarten-Wiederholung, Gratis-„Übungen“, „ca. 3 Minuten“ und „28 Sekunden“, Tutor „nicht aus dem Internet“, „Mia“ als Mitschülerin.
- **P0-5:** „Mitschrift hochladen“ zeigt auf den richtigen Weg (UXW-02 als P0 übernommen).
- **P1-21:** Headline „Schularbeit am Freitag? Passt.“ bleibt. Nur die Unterzeile wird ersetzt, mit dem Termin vorn. Keine Bereitschafts-Aussage, bevor der Bereit-Wert ehrlich ist (LERN-05 / P1-11). A/B-Test „Passt.“ gegen „Fang heute an.“ erst nach Messung (Dissens 9).
- **P1-22:** Glossar G1–G33 in der App umsetzen.
- **Nicht übernommen:** die Formel „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ (beschreibt die Kategorie; CPO, CEO und UXW widersprechen).

---

## 9.2 Glossar: ein Begriff pro Konzept

Regel [Empfehlung UXW]: Das Wort in Spalte 3 ist das einzige, das in Überschriften, Knöpfen, Menüs, Fehlermeldungen und auf der Website vorkommt. Die Wörter in Spalte 4 verschwinden aus der Oberfläche; im Code dürfen sie bleiben. Übernommen aus [UXW §1](anhang/06-ux-writing.md).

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

**Abstimmungen mit anderen Kapiteln:**

| Begriff | Spannung | Auflösung [Empfehlung] |
|---|---|---|
| G1 „Stoff“ und Navigationspunkt „Dein Stoff“ | UX und Diskussion (P1-17) wollen einen Ort „Dein Stoff“ | passt zu G1; „Dein Stoff“ ist der Ortsname, „Stoff“ der Begriff |
| G8 „Probeschularbeit“ | UX (A27) schlägt zwei Begriffe vor: **Probetest** = kurzer Test zu einem Thema, **Probeschularbeit** = ganze Prüfung mit Uhr. UXW und CPO wollen nur „Probeschularbeit“. | offen. Solange es auf der Themenseite einen eigenen kurzen Test gibt, braucht er einen eigenen Namen. Entscheidung mit dem Umbau der Prüfungsseite (P1-15). |
| G15 „Revanche“ | Die Kurz-Revanche wandert laut CPO in den Zeit-Plan | Begriff bleibt für die einzelne Wiederholung eines Fehlers |
| G26 „Hausübungen“ | Menüpunkt „Abgaben“ verschwindet für Konten ohne Klasse ([Kapitel 11](11-informationsarchitektur.md)) | mit Klasse heißt er „Hausübungen“ |
| G28 „Plan“ | TXT-154 schlägt für das Konto-Menü „Plan & Plus“ vor | Menüpunkt „Plan & Plus“, Seitentitel „Dein Plan“ |

---

## 9.3 Tabelle aller problematischen Texte

**Teil A** übernimmt alle 196 Zeilen aus [UXW §2](anhang/06-ux-writing.md) unverändert (Spalten: ID | Seite | Ist-Text wörtlich | Problem | Neuer Text). **Teil B** ergänzt elf Funde aus UX, ONB, CPO/CEO, Rundgang und der Schüler-Simulation. **Teil C** zeigt, wo die Diskussion von einem UXW-Neutext abweicht. Wo Teil C gilt, hat er Vorrang vor der Spalte „Neuer Text“ in Teil A.

### Teil A – 196 Textstellen aus dem UX-Writing-Bericht

#### A1 · Startseite (prepped.at, `texte-web/start.txt`, `app/landing-texte.ts`)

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

#### A2 · Registrierung und Login (`texte-web/registrieren.txt`, `texte/s1-02…s1-07`, `app/registrieren/texte.ts`, `app/login/texte.ts`)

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

#### A3 · Heute (`texte/leer-heute.txt`, `s1-25…`, `s2-14…`, `s6-11…`, `app/heute-texte.ts`, `app/heute-dran-texte.ts`, `app/heute-interaktiv-texte.ts`)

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

#### A4 · Hochladen, Assistent „Deine erste Seite“, Mein Stoff (`texte/leer-hochladen.txt`, `s1-10…s1-21`, `s2-02…s2-07`, `leer-mitschriften.txt`, `leer-hochladen-meins.txt`, `app/hochladen/texte.ts`, `components/StoffTexte.ts`, `app/erste-seite/texte.ts`)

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

#### A5 · Fehlermeldungen (grep über `app/`, `lib/`, `components/`; Screenshots `s7-*`)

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

#### A6 · Leerzustände (`rundgang.md` 5.3, `texte/leer-*.txt`)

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

#### A7 · Preise, Plan, Mitgliedschaft (`texte-web/preise.txt`, `texte/leer-konto-plan.txt`, `app/konto/plan/texte.ts`)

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

#### A8 · Navigation, Tour, Konto, übrige App (`lib/navigation.ts`, `components/tour-texte.ts`, `texte/leer-konto*.txt`)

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

#### A9 · Übrige Website-Seiten und Ratgeber (`texte-web/*.txt`)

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

**Summe Teil A: 196 Zeilen** (UXW). Davon Startseite 27, Registrierung/Login 15, Heute 21, Hochladen 30, Fehlermeldungen 24, Leerzustände 17, Preise 14, Navigation/Konto/übrige App 20, übrige Website 28.

### Teil B – Ergänzungen aus anderen Berichten

Gleiches Format. IDs setzen die UXW-Zählung fort.

| ID | Seite | Ist-Text (wörtlich) | Problem | Neuer Text |
|---|---|---|---|---|
| TXT-197 | Willkommensfenster (`app/erste-seite/texte.ts:14`, `s1-09…png`) | „ca. 3 Minuten“ | Die erste Seite dauert real geschätzt 3,5–10 min [gesch., ONB §4.4]; der Bau läuft mit dem größten Modell und plattformweit einem Bau gleichzeitig (`lib/jobs.ts`). Quelle: ONB-04; Diskussion P0-3 und „sofort löschen“. | „Dauert ein paar Minuten – wir sagen dir Bescheid, wenn sie fertig ist.“ |
| TXT-198 | Startseite und Funktionen, Lernkarten (`app/landing-texte.ts:132`) | „Wischen, wiederholen, merken. Was du nicht kannst, kommt öfter.“ | Nicht gebaut: Der Lernkarten-Block kennt nur Zurück/Weiter (`components/bloecke/BloeckeAnzeige.tsx:285–340`). Quelle: CEO-01, CPO-03; Diskussion „sofort löschen“. | bis P1-9 umgesetzt ist: „Lernkarten aus deinem Stoff – zum Umdrehen und Durchgehen.“ |
| TXT-199 | Startseite, Bühne (`app/Landing.tsx:170`); Demo (`app/demo/page.tsx:339`) | Knöpfe „Nochmal“ / „Kann ich“ auf der Lernkarte | zeigt eine Bewertung, die es in der App nicht gibt; sehen klickbar aus, sind Deko (ONB §2.2). Quelle: CEO-01, LP-03. | entfernen, bis P1-9 („Nochmal / Kann ich“) gebaut ist |
| TXT-200 | Assistent 4/5, Bau-Tipp (`s1-19…`; rundgang.md §2.3 #11) | „Hier landet deine Seite – Unter Lernen findest du alle Fächer …“ | Die eigene Seite liegt unter „Mein Stoff“ (12. Menüpunkt), nicht bei „alle Fächer“. Quelle: UX A04. | „Deine Seite findest du danach unter ‚Dein Stoff‘ und auf Heute.“ |
| TXT-201 | Tutor, Fehlermeldung (`s7-06-tutor-ki-aus.png`) | „⚠ Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.“ + „Hilfreich? 👍 👎“ | Bewertungsdaumen unter einer Fehlermeldung. **Simulation:** „komisch“ (SCH-18). Der Zählerteil steht schon in TXT-095. | Daumen bei Fehlern ausblenden; Zusatz „Diese Frage zählt nicht.“ (setzt Code-Änderung voraus) |
| TXT-202 | Hochladen, Ergebnis (SCH §6.1) | „Für mich freigeben“ | **Simulation:** „Ich muss mir selbst was freigeben? Ich dachte, das ist eh nur für mich.“ Neben „Verwerfen“ Angst vor dem falschen Knopf. | „Behalten“ |
| TXT-203 | Demo, Neues Übungsset (`s3-15-demo-uebungen-neu-handy.png`) | „In der Demo geht das nicht – an eurer Schule schon.“ | Schul-App-Signal für Selbstlerner. **Simulation:** „Schul-App-Gefühl“ (SCH-11). | „In der Demo geht das nicht. Mit Konto baust du Übungen aus deinem eigenen Stoff.“ |
| TXT-204 | Mein Stoff, jede Karte (`s1-26-mein-stoff.png`) | „Mit der Klasse teilen geht, sobald du in einer Klasse bist.“ | auf jeder Karte wiederholt; für Selbstlerner ohne Klasse Lärm. Quelle: UX A16. | einmal als Fußnote der Liste, oder nur zeigen, wenn eine Klasse existiert |
| TXT-205 | Hochladen, Prüfungs-Haken (rundgang.md §3 #5) | „Dafür oben ein Fach wählen.“ | Der Haken ist gesperrt, solange „KI erkennt das Fach“ gewählt ist; der Text sagt nicht, warum. Quelle: UX A12, D4. | Haken immer aktiv; Fach wird nach der KI-Erkennung nachgetragen. Bis dahin: „Für eine Prüfung brauchst du ein Fach. Wähl es oben aus.“ |
| TXT-206 | Hochladen unter 14 (rundgang.md §2.2 #6) | „Lernseiten, Lernkarten und Gruppen gehen schon jetzt.“ | Ohne Klasse gibt es keine Lernseiten; eigene baut nur die KI. Gleicher Fehler wie TXT-170 auf „Für Eltern“. Quelle: UX A39. | „Bis deine Eltern zustimmen, kannst du Lernseiten deiner Klasse ansehen. Eigene baut Prepped, sobald sie Ja sagen.“ |
| TXT-207 | Startseite, KI-Tutor-Abschnitt | „Kein Schummeln. Nur Kapieren.“ | UXW hält ihn (KEEP). **Simulation:** spricht Eltern an, nicht den Schüler am Vorabend (SCH-20). Diskussion: offener Dissens 11. | offen; Vorschlag zum Testen: „Tipps statt fertiger Lösungen – damit du's bei der Schularbeit selbst kannst.“ |

### Teil C – Wo die Diskussion vom UXW-Neutext abweicht

| ID | UXW-Neutext | Entscheidung der Diskussion | Was gilt |
|---|---|---|---|
| TXT-001 | „Schularbeit am Freitag? Fang heute an.“ | Headline bleibt. A/B-Test erst nach Messung (P0-10, Dissens 9). | **„Schularbeit am Freitag? Passt.“ bleibt** |
| TXT-002 | „Fotografier dein Heft oder Arbeitsblatt. Prepped macht daraus Lernseite und Lernkarten und zeigt dir bis Freitag jeden Tag, was noch fehlt.“ | Unterzeile mit dem Termin vorn, ohne Bereitschafts-Aussage vor LERN-05 (P1-21, P1-11). LERN: „Bis zur Schularbeit sitzt's“ erst, wenn Lernkarten wiederholt werden und der Bereit-Wert ehrlich ist. | [Empfehlung] Termin zuerst, dann Stoff, kein „zeigt dir, was noch fehlt“. Beispiel: „Trag den Termin ein, fotografier dein Heft – Prepped macht daraus Lernseite und Lernkarten.“ Wortlaut entscheidet Alex. |
| TXT-006 | „So sieht das aus. 28 Sekunden, ohne Ton.“ | „28 Sekunden“ gehört zu den falschen Versprechen (P0-3). | „28 Sekunden“ streichen. Nur wieder nennen, wenn es die echte Videolänge meint und nicht als Bauzeit gelesen werden kann. |
| TXT-009 | „… Du siehst, was du schon kannst und was noch fehlt.“ | Bereit-Wert erst ehrlich machen (P1-11: Anschauen zählt nicht als Können). | Satz erst nach P1-11; bis dahin „Checkliste, Countdown und Fortschritt auf einen Blick.“ |
| TXT-126, TXT-191 | „Mia“ ersetzen | UXW hatte P2, Diskussion stuft auf **P0-3** hoch (Textarbeit, Vertrauen bei Eltern und Schulen). | Neutext gilt, aber sofort |
| TXT-150 | Merkzettel „nur im Lernen-Menü“ | Diskussion 4.3: „Merkzettel-Dublette im Menü“ sofort löschen. CPO: aus „Lernen ▾“ entfernen; UX: einmal im Menü genügt. | **Dissens zur Stelle.** UXW will ihn in „Lernen“, CPO im Konto. [Empfehlung] im Konto behalten, aus „Lernen“ nehmen, weil „Lernen“ auf ≤ 5 Punkte schrumpft (P1-17) |
| TXT-151 | Lernen: Fächer · Prüfungen · Übungen · Fehlerheft · Mein Stoff | P1-17: ≤ 5 Punkte, „Dein Stoff“ als ein Ort; CEO-10: Prüfungen · Fächer · Üben (inkl. Fehlerheft) · Matura saisonal · Mein Stoff | siehe [Kapitel 11](11-informationsarchitektur.md) |
| TXT-157, 176, 182 | eine wahre Tutor-Formulierung | P0-3: „nicht aus dem Internet“ entfernen | Neutext gilt, sofort |
| TXT-021 / TXT-002 / TXT-007 | „mit Plus auch Übungen“ | P0-3: Gratis-„Übungen“ entfernen; P0-9: Startphase-Entscheidung bis 15.1. | Neutext gilt sofort; nach der Startphase-Entscheidung nochmal prüfen, was Gratis bleibt |

---

## 9.4 Widersprüche

Paare, die Nutzer, Eltern oder Lehrkräfte nebeneinander lesen können. [Beobachtung], Quellen in Klammern.

| # | Aussage A | Aussage B | Wo | Lösung |
|---|---|---|---|---|
| 1 | Startseite: Gratis „Lernseite, Lernkarten und Übungen“ | Preise: „Beim Hochladen auch Übungen und Probetests bauen – Gratis: –“; Code `lib/stoff-bau.ts:121` | TXT-002, TXT-021 | P0-3 |
| 2 | Funktionen: Tutor „Nicht mit irgendwas aus dem Internet.“ | Tour Schritt 3: „Für Aktuelles oder Quellen sucht er selbst im Internet.“ | TXT-157, UXW-04 | P0-3 |
| 3 | Startseite: „Was du nicht kannst, kommt öfter“, Knöpfe „Nochmal / Kann ich“ | App: Lernkarten nur Zurück/Weiter | TXT-198/199, CEO-01 | P0-3, P1-9 |
| 4 | Willkommensfenster: „ca. 3 Minuten“ | Bau real 3,5–10 min [gesch.] | TXT-197 | P0-3 |
| 5 | Startseite: „PREPPED IN 28 SEKUNDEN“ | So funktioniert's: „Video kommt bald“ | TXT-006, TXT-181 | P0-3, Video-Platzhalter löschen |
| 6 | Mein Stoff: „Nur für dich“ | im selben Satz: Lehrkräfte im Fach und „der Admin“ sehen es | TXT-084 | „Privat“ mit ehrlicher Erklärung |
| 7 | „Mitschrift hochladen“ (Heute): „daraus übst du später“ | `/mitschriften`: Datei geht an Lehrkraft oder Admin | UXW-02 | P0-5, P1-18 |
| 8 | Für Eltern / Hochladen unter 14: „Lernseiten … gehen trotzdem“ | eigene Lernseiten baut nur die KI | TXT-170, TXT-206 | Text ändern |
| 9 | Wochenziel: „Die Woche zählt, nicht jeder Tag.“ | Üben-Karte auf Heute: „Tagesziel 0 % · Serie 0 Tage“ | CPO §2, D17 | Tagesziel und Serie löschen (Diskussion 4.3) |
| 10 | Preise: „3 Lernstapel pro Monat“ | Hochladen: „0 von 20 Stapeln diesen Monat“ | UX A34, G3 | „Uploads“, Grenzen abgleichen |
| 11 | Menü: „Dranbleiben“ | Seite: „Lernplan bis zur Prüfung“ | TXT-149 | „Lernplan“ |
| 12 | Menü: „Mitgliedschaft“ | Seite: „Dein Plan“ | TXT-154 | „Plan & Plus“ |
| 13 | Menü: „Einstellungen“ | Seite: „Darstellung & Hilfe“ | TXT-155 | „Darstellung“ |
| 14 | Titel „Konto anlegen“ | Knopf „Account anlegen“ | G27 | „Konto“ |
| 15 | Checkliste: „Abhaken wird nur auf diesem Gerät gespeichert.“ | Merkzettel: „Gilt nur in diesem Browser.“ | TXT-122 | Server-Speicherung (P1-2); bis dahin eine Formulierung |
| 16 | Schrittzahl: „Drei Schritte“ (Start) | „5 Schritte“ (So funktioniert's), „acht Schritte“ (Demo), „Vier kurze Schritte“ (Heute) | UX W01, UXW-19 | eine Zahl |
| 17 | „Erklär's mir“: „der Tutor findet die Lücken“ | „Mia aus deiner Klasse (die KI)“ | UX A20, TXT-126 | eine Funktion, ein Name, keine Person |
| 18 | Website: Lehrkräfte geduzt | App: Lehrkräfte gesiezt | UXW-15 | Sie |
| 19 | Slogan „Be prepped.“ | Demo-Rundgang „Be prepared.“ | UX W16 | „Be prepped.“ |
| 20 | Tutor-Begrüßung: „ich kenne den Stoff deiner Kurse“ | Selbstlerner haben keine Kurse | TXT-133 | „deinen Stoff“ |
| 21 | Cookie-Kurztext | Detailtext nennt Session-Aufzeichnung, Kurztext nicht | UXW-11 | Kurztext ergänzen |

**Kein Widerspruch:** Website „bis 30. Jänner 2027“ gegen App „bis 31.8.2027“. Das App-Datum stammt aus der lokalen Admin-Vorgabe (`lib/plaene.ts:42`, `lib/plus-funktionen.ts:4`) und ist ein Testartefakt. [Empfehlung] In Produktion trotzdem einmal gegenprüfen.

---

## 9.5 Tonalitäts-Leitfaden

Verdichtet aus [UXW §4](anhang/06-ux-writing.md). Gilt für jeden neuen Text.

**Wer spricht?** Prepped klingt wie jemand aus der Oberstufe, der gut erklären kann: locker, direkt, ehrlich, nie von oben herab. Nicht wie eine Lehrkraft, nicht wie eine Agentur, nicht wie ein Influencer.

| Regel | So | Nicht so |
|---|---|---|
| **Anrede** | Schüler: du. Eltern, Lehrkräfte, Direktion: Sie, auch auf der Website. | du und Sie auf derselben Seite |
| **Wer handelt** | „Prepped baut deine Lernseite.“ „Die KI“ nur in Offenlegung und Einwilligung. „Ich“ nur im Tutor-Chat. | „Ich baue deine Seite …“ im Assistenten; „Mia“ |
| **Wörter** | österreichisch: Schularbeit, Hausübung, Jänner, Angabe, Hakerl, Zweier, Matura. Ein Wort pro Ding (Glossar). Anglizismen nur aus der Alltagssprache (Upload, Chat, Link, App). | Klassenarbeit, Hausaufgabe, Januar; Admin, Baukasten, Schalter, Stapel, Budget, Tester; Cockpit, Feature, Dashboard; Slang wie „lit“ |
| **Sätze** | ein Gedanke pro Satz; App ≤ 15 Wörter, Website ≤ 20; aktiv; erst Nutzen, dann Bedingung | Passiv, Schachtelsätze |
| **Knöpfe** | Verben: „Foto hochladen“, „Prüfung eintragen“, „Nochmal versuchen“ | „OK“, „Weiter“, wo ein konkretes Verb passt |
| **Slogans** | „X rein. Y raus.“ höchstens einmal pro Seite | heute 5× auf der Website |
| **Ehrlichkeit** | nur versprechen, was Gratis kann, Plus immer mit „mit Plus“; Schätzungen heißen Schätzungen; Zeitangaben nur, wenn gemessen | „ehrlich“ über sich selbst sagen; Ergebnisversprechen |
| **Fehlermeldungen** | immer drei Teile: (1) was passiert ist, ohne Schuld und Technik, (2) was mit meinem Zeug und meinem Kontingent ist, (3) was jetzt (Knopf). Feldfehler nennen das Feld. „Bitte“ nur bei Ungewöhnlichem. | „Fehler der KI (?)“, Fehlernummer als Hauptinformation, „Bitte prüfe deine Eingaben.“ |
| **Leerzustände** | was kommt hier hin → warum es nützt → ein Knopf. Vorbild: „Noch leer – gut so!“ (Fehlerheft) | leere Balken und Nullen |
| **Gendern** | neutral zuerst (Lehrkraft, Leute, alle); sonst Doppelpunkt; in Knöpfen ohne Doppelpunkt („Leute einladen“) | Schrägstrich, Paarform, nur eine Form („Tester“, „eine Freundin“) |
| **Zahlen, Daten** | „30. Jänner 2027“ im Text, „30.1.2027“ in Tabellen; Euro; Kontingente in Uploads | Dollar, „Ab dem 1.“ ohne Monat |
| **Emojis** | höchstens als Symbol vor Bereichen; in Fehlermeldungen nur ⚠ | Emojis als UI-Icons (siehe [Kapitel 8](08-ui-design-analyse.md)) |

**Fehlermeldung nach der Drei-Teile-Formel (Beispiel):**

| Heute | Neu |
|---|---|
| „Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)“ + Knopf „Alle übrigen verwerfen“ (`s7-04-generierung-fehlgeschlagen.png`) | „Das Bauen hat nicht geklappt. Deine Fotos sind noch da, der Upload zählt nicht. [Nochmal versuchen]“ · klein: „Fehler-Nr. QN5MLB – schreib uns über Feedback“ |

**Prüffragen vor jedem neuen Text:** Versteht es eine 14-Jährige beim ersten Lesen? Steht das Wort so im Glossar? Spricht „Prepped“ (nicht „ich“, nicht „die KI“)? Ist es im Gratis-Plan wahr? Gibt es einen nächsten Schritt?

---

## 9.6 Verbesserungen (Kapitel 9)

Konsolidierte IDs PA-901 ff. Quell-IDs in Klammern. Prioritäten nach der Diskussion. Die Einwilligungs-Texte (UXW-01) stehen als PA-601 in [Kapitel 6](06-erste-60-sekunden.md).

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| PA-901 (P0-3; UXW-03/04/12, CEO-01, ONB-04) | Startseite, Funktionen, Tour, Übungen, Willkommensfenster | falsche Versprechen: Gratis-Übungen, „kommt öfter“, „Nochmal / Kann ich“, „ca. 3 Minuten“, „28 Sekunden“, Tutor „nicht aus dem Internet“, „Mia“ | TXT-002/006/021/126/157/191/197/198/199 | Vertrauen bei Eltern und Schulen | Texte nach Teil A/B/C ändern, Deko-Knöpfe entfernen | Vertrauen | S | **P0** | `app/landing-texte.ts`, `app/Landing.tsx`, `app/demo/page.tsx`, `app/funktionen/texte.tsx`, `components/tour-texte.ts`, `app/uebungen/texte.tsx`, `lib/hilfe.ts`, `app/erste-seite/texte.ts` |
| PA-902 (P0-5; UXW-02) | „Mitschrift hochladen“ | ein Name, zwei gegensätzliche Ergebnisse | `components/ErsteSchritte.tsx:26`, `texte/leer-mitschriften.txt` | Neue landen im falschen Weg | Karte → „Erstes Foto hochladen“ (`/erste-seite`); `/mitschriften` → „Datei an Lehrkraft schicken“ | Aktivierung | S | **P0** | `components/ErsteSchritte.tsx`, `app/mitschriften/*`, `app/hochladen/texte.ts` |
| PA-903 (P1-21; UXW-07, CPO-14, CEO-03) | Startseite Hero | Unterzeile beschreibt nur die Kategorie | TXT-001/002 | Erster Eindruck | Headline bleibt; Unterzeile mit Termin vorn, ohne Bereitschafts-Aussage; ein Satz mit den drei Unterschieden darunter | Conversion | S | P1 | `app/landing-texte.ts` |
| PA-904 (P1-22; UXW-05, UX-21, CPO-18) | gesamte App | kein Glossar | §9.2, Zählung UXW | Lernaufwand, Fehlbedienung | G1–G33 verbindlich, Glossar-Datei im Repo, Prüfung im Review | Aktivierung, Support | M | P1 | alle `*texte*.ts`, `lib/navigation.ts`, `components/nav/texte.ts` |
| PA-905 (P1-5; UXW-06, DES-21) | KI-Fehlermeldungen | „Fehler der KI (?)“, „keine Bausteine geliefert“, Dollar-Budget | TXT-094 … 103 | Nutzer wissen nicht, was jetzt | Drei-Teile-Formel; Kontingent bei Fehler nicht abziehen; Dollar nicht zeigen | Vertrauen | M | P1 | `lib/stoff-bau.ts`, `lib/ki-bau.ts`, `lib/probe*.ts`, `components/StoffTexte.ts` |
| PA-906 (P0-6, P1-3; UXW-08) | Registrierung | drei Code-Arten, Pflichthaken „Verstanden“, „Account/Konto“ | TXT-028 … 037 | Reibung vor dem Erfolg | Schritt 2 auf Alter + optionalen Klassen-Code; Statistik als Satz | Aktivierung | S | **P0** (Haken) / P1 | `app/registrieren/texte.ts`, `RegistrierenFormular.tsx` |
| PA-907 (UXW-09; P0-4) | Heute | drei Einstiege; „Schularbeit Geschichte in Mathematik“; falsche Zustände nach dem Bau | TXT-043 … 056 | App wirkt fehlerhaft | ein Einstieg; zustandsabhängige Texte; Vorlagen umbauen | Aktivierung | M | **P0** (Zustand nach Bau) / P1 | `app/heute-texte.ts`, `app/Heute.tsx`, `app/erste-seite/*` |
| PA-908 (UXW-10; P1-25) | Für Eltern, Eltern-Mail, Hochladen unter 14 | du/Sie-Mischung; „gehen trotzdem“ irreführend | TXT-168/169/170/206 | Eltern stimmen einem anderen Umfang zu | Sie-Form; Umfang der Zustimmung klar | Vertrauen, Rechtssicherheit | S | P1 | `app/fuer-eltern/texte.ts`, Eltern-Mail-Vorlage, `app/hochladen/texte.ts` |
| PA-909 (P1-4; UXW-11) | Cookie-Banner | Kurztext verschweigt Session-Aufzeichnung; zu lang | `lib/texte/rahmen.ts:46` | Transparenz | TXT-027 | Vertrauen | S | P1 | `lib/texte/rahmen.ts` |
| PA-910 (Diskussion 4.3; UXW-13/22) | BETA, Login | „BETA – Du bist Tester“ 8×; „Sacré Coeur? Hier anmelden“ | `components/BetaAbzeichen.tsx:9`, `app/login/texte.ts:73` | wirkt unfertig bzw. wie Schulprojekt | „Neu“; „Mit Schul-Konto anmelden“ | Qualitätseindruck | S | P1 (sofort löschen) | `components/BetaAbzeichen.tsx`, `components/kleine-texte.ts`, `app/login/texte.ts` |
| PA-911 (UXW-14) | App allgemein | „Admin“ als Ansprechpartner | TXT-061/083/084/036 | unklar, wer Daten sieht | „das Prepped-Team“; Sichtbarkeit benennen | Vertrauen | S | P2 | `app/heute-texte.ts`, `app/hochladen/texte.ts`, `app/registrieren/texte.ts` |
| PA-912 (UXW-15) | Für Schulen, Startseite | Lehrkräfte geduzt; „Instanz“, „Schalter“, „Baukasten“ | TXT-020, 171–175 | wirkt unprofessionell für Käufer [Annahme] | Sie-Form, interne Wörter raus | B2B-Conversion | S | P2 | `app/fuer-schulen/texte.ts`, `app/landing-texte.ts` |
| PA-913 (UXW-16/20, UX-24) | Preise, Plan | acht Produktnamen; „Gründer-Vorteil“ | TXT-140 … 147 | Preislogik schwer erfassbar | Gratis / Plus / Schul-Plan + Früh-dabei-Bonus; nicht buchbare Pläne ausblenden | Conversion zu Plus | M | P2 | `app/konto/plan/texte.ts`, `app/preise/texte.tsx`, `app/landing-texte.ts` |
| PA-914 (UXW-17) | Navigation | Menünamen ≠ Seitentitel; Merkzettel doppelt | TXT-149 … 155 | Orientierung | Umbenennungen nach [Kapitel 11](11-informationsarchitektur.md) | Nutzung | S | P1 (Dublette sofort) | `lib/navigation.ts`, `components/nav/texte.ts` |
| PA-915 (UXW-18/19) | Formulare, Website | Amtston, Feld nicht genannt; „ehrlich“ 4×, „rein/raus“ 5×, Schrittzahl 3/4/5/8 | TXT-005/010/137/180 | Qualität, KI-Anmutung | Leitfaden 9.5 | Markenwirkung | M | P3 | `lib/texte/meldungen/*`, `app/landing-texte.ts`, `app/preise/texte.tsx`, `app/funktionen/texte.tsx` |
| PA-916 (SCH-18, SCH 6.1, SCH-11) | Tutor-Fehler, Hochladen-Ergebnis, Demo | „Hilfreich?“ unter Fehler; „Für mich freigeben“; „an eurer Schule schon“ | TXT-201/202/203 | Verwirrung (Simulation) | Neutexte Teil B | Vertrauen | S | P2 | Tutor-Komponente, `components/StoffTexte.ts`, `app/demo/*` |

**Für das Design-Artefakt geeignet** [Empfehlung UXW]: (a) Hero vorher/nachher (Headline bleibt, Unterzeile neu), (b) Hochladen-Seite vorher/nachher, (c) Fehlermeldung „Fehler der KI (?)“ gegen Drei-Teile-Formel, (d) Glossar als „ein Wort pro Ding“-Übersicht, (e) die Widerspruchspaare aus 9.4.
