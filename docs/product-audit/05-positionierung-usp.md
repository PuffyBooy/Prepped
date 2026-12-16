# 05 · Positionierung und USP

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

---

## 5.1 Kurzurteil

- [Beobachtung] **„Lernen mit dem eigenen Stoff“ ist kein Alleinstellungsmerkmal.** Mindestens zwölf Produkte bauen aus eigenen Unterlagen Lernkarten, Quiz und Probetests. Darunter sind Knowunity, StudySmarter und sofatutor auf Deutsch und Gemini und ChatGPT gratis ([Wettbewerbsrecherche §5](anhang/wettbewerb.md), [CEO §7](anhang/09-ceo-wettbewerb.md)).
- [Beobachtung] **Unterscheidbar ist die Kombination:** *dein Termin* (Schularbeit am Freitag), *dein Stoff* (von dir, deiner Klasse oder deiner Lehrkraft), *eure Notenlogik* (Schularbeit, Notenschlüssel, SRDP). Diese Teile sind gebaut, werden aber nirgends in einem Satz gesagt und sind in der App nicht der Standardweg ([TXT §3.4](anhang/06-ux-writing.md), [CEO §8](anhang/09-ceo-wettbewerb.md)).
- [Beobachtung] **Der USP ist auf der Website laut und in der App leise.** UX zählt 14 Stellen, die ihn stützen, und 18, die ihn verwässern oder ihm widersprechen. Über 62 Seiten ist USP-Vermittlung mit 4,2/10 das schwächste Kriterium ([UX §3, §5](anhang/02-ux-research.md)).
- [Empfehlung, Gremium] Die Headline bleibt, die Unterzeile stellt den **Termin vor den Stoff**. Die Formel „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ wird **nicht** übernommen ([Diskussion 2.2 a, 7.2](anhang/expertendiskussion.md)).

## 5.2 Die 12 Pflichtfragen

| # | Frage | Antwort | Beleg |
|---|---|---|---|
| 1 | **Wird der USP in 3 Sekunden verstanden?** | **Am Desktop teilweise, am Handy nein.** Die Headline nennt sofort Termin und Schulsituation. Die Subline „Mach ein Foto vom Stoff …“ nennt den Stoff. Am Handy verdeckt der Cookie-Hinweis etwa die Hälfte des ersten Bildschirms, mit „Passt.“, Subline und CTA. Rechts steht eine Collage aus fünf schiefen Objekten statt eines Weges. Einen echten 3-Sekunden-Test mit Nutzer:innen gab es **nicht**. | `start-handy-fold.png`, `start-desk-fold.png`; [LP §0](anhang/10-landingpage-konzepte.md); GRW-05 |
| 2 | **Ist er prominent genug?** | **Nein.** Im Hero konkurrieren vier Wege: Registrieren, Schulsuche, Demo-Link und das Mathe-Quiz „Probier's gleich“. Die Startseite hat 55 Klickziele und 6 Registrier-CTAs. Der beste USP-Satz („Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch“) steht erst im 5. von 11 Abschnitten. Der klarste Satz der ganzen Website steht auf „Über uns“. | GRW-17; `app/Landing.tsx:55–937`; UX W11 |
| 3 | **Wird der Nutzen demonstriert?** | **Nein, er wird behauptet.** Die Collage zeigt Mockups, kein echtes Ergebnis, darunter „Nochmal / Kann ich“, das es so nicht gibt. „Probier's gleich“ fragt `(x + 3)²` ab, also fremden Stoff. Das Video (28 s) arbeitet mit einer unbelegten Zeitangabe. In der Demo führt „+ Hochladen“ auf 404. | `texte-web/start.txt`; ONB-15; `s3-13-demo-hochladen-handy.png`; [LP §3](anhang/10-landingpage-konzepte.md) |
| 4 | **Warum sollte jemand Prepped nutzen?** | Die Website beantwortet das nur in Einzelteilen: Termin im Hero, Countdown und Checkliste im Cockpit, eigener Stoff in Abschnitt 5, Klasse in „Gemeinsam lernen“, Note 1–5 beim Probetest. Ein Satz, der die drei Unterschiede verbindet, fehlt. Die tragfähige Antwort wäre: *Prepped weiß, wann deine Schularbeit ist, lernt aus deinem (oder eurem) Stoff und plant dich bis dahin durch, in österreichischer Notenlogik.* | [TXT §3.4](anhang/06-ux-writing.md); CEO-15 |
| 5 | **Was ist der Unterschied zu KI-Chatbots (ChatGPT, Gemini)?** | **Belegt im Code:** Prüfungstermin mit Checkliste, Lernplan und Erinnerungen. Klassenkontext. Lehrkraft-Freigabe. AT-Format (SRDP, Notenschlüssel). Fehlerheft mit Wiederholung. Prepped merkt sich Stoff und Prüfung (SCH: „merkt sich meinen Stoff und Test“). **Kein Unterschied:** Upload → Zusammenfassung oder Quiz, Tutor mit Tipps statt Lösungen. **Gegen Prepped:** ChatGPT ist schneller (kein Konto mit fünf Feldern, keine 7–13 min Bau [gesch.]) und gibt am Vorabend den Lösungsweg (SCH-20, Simulation). Der Unterschied wird heute nirgends gegen Chatbots formuliert. | [CEO §3, §5](anhang/09-ceo-wettbewerb.md); [SCH](anhang/08-schueler-simulation.md) |
| 6 | **Was ist der Unterschied zu klassischen Lernplattformen (sofatutor, simpleclub, Studyly)?** | Dort kommt der Inhalt **vom Anbieter** (Videos, Aufgabenpool, Schulbuch), bei Prepped **aus dem eigenen Unterricht**. Das zählt am meisten in Lernfächern, wo die Mitschrift der Lehrkraft bestimmt, was drankommt (CEO, [Annahme]). sofatutor bietet aber inzwischen auch einen Upload. Klassische Plattformen haben Menschen im Produkt (sofatutor-Chat), native Apps und Store-Bewertungen. Prepped hat beides nicht. | [Wettbewerbsrecherche §3.8–3.10, §3.17](anhang/wettbewerb.md); [CEO §4, §13.2](anhang/09-ceo-wettbewerb.md) |
| 7 | **Geht der USP zwischen den Funktionen verloren?** | **Ja, strukturell.** Die Funktionsseite sagt „Hier ist alles, was Prepped kann“ und stellt 5 Bereiche gleichrangig nebeneinander. In der App hat „Lernen“ 12 Einträge, „Mein Stoff“ steht an 12. Stelle. Es gibt 11 Übungskacheln und 94 Schalter, die Wissenslandkarte, Matura und Simulationen sind nicht aus eigenem Stoff. UX: „Die Verwässerung ist nicht Text, sondern Struktur.“ | `s4-menue-lernen.png`; `leer-uebungen.png`; `texte-web/funktionen.txt`; [UX §5](anhang/02-ux-research.md) |
| 8 | **Wird er nach der Registrierung vermittelt?** | **Erst stark, dann nicht mehr.** Das Willkommensfenster („Bauen wir gleich deine erste Lernseite?“) trägt den USP. Danach bricht er: Die Registrierung fragt drei Schul- und Code-Felder ab. Auf „Heute“ ist die erste Aufgabe „Klasse beitreten“. Die Tour zeigt 16 Neuheiten und keinen Schritt zum Hochladen. Nach der ersten Seite ist der eigene Stoff auf Heute unsichtbar. | `s1-09-erste-seite-nach-registrierung.png`; `leer-heute.png`; `s4-tour-*.png`; `s1-25-heute-nach-erster-seite.png` |
| 9 | **Wie schnell ist er erlebbar?** | **Gemessen:** 29 Klicks bis zur ersten beantworteten Frage, davon 10 durch den Einwilligungsumweg. Ohne Umweg 19. **Geschätzt:** 7–13 Minuten Time to First Success, versprochen sind „ca. 3 Minuten“. Ohne Konto **gar nicht** (Demo ohne Upload). Ziel laut ONB mit Variante D: 7 Klicks, 60–110 s [gesch.]. | Rundgang §2.3; [ONB](anhang/03-onboarding.md) (ONB-04, ONB-07) |
| 10 | **Ist er differenzierend?** | **„Eigener Stoff“ allein: nein.** StudySmarter wirbt mit „SKRIPT REIN. LERNPLAN RAUS.“, Knowunity hat seit Kurzem auch einen Lernplan zum Prüfungsdatum. **Die Kombination Klasse × Termin × Lehrkraft-Stoff × AT-Format: ja.** Sie ist in keinem anderen Produkt der Matrix belegt. Sie ist aber heute nicht der Standardweg, sondern Nebenfunktion. | [CEO §1, §3, §7](anhang/09-ceo-wettbewerb.md) |
| 11 | **Welche Versprechen sind technisch belegbar?** | Foto/PDF/Word → Lernseite mit Merke-Kästen und Kurz-Check. Prüfung mit Termin, Checkliste und Lernplan rückwärts. Fehlerheft mit Wiederholung nach 1/3/7/14 Tagen. Tutor mit Tipps statt Lösungen. Österreichische Notenlogik (LBVO-Hinweis, Matura-Schlüssel). Elternzustimmung unter 14. Ob die **Inhalte** stimmen, ist nicht belegt (Mock, keine Evals). | [CPO §3.2](anhang/01-cpo.md); `lib/fehler-training.ts`; `lib/tutor.ts:133ff.` |
| 12 | **Wo entstehen überzogene Erwartungen?** | (1) Lernkarten „Was du nicht kannst, kommt öfter“ und „Nochmal / Kann ich“: gibt es nicht. (2) Gratis „Lernseite, Lernkarten **und Übungen**“: Übungen sind Plus. (3) „ca. 3 Minuten“ und „28 Sekunden“: nicht gemessen. (4) „Der Tutor antwortet mit dem, was in deinem Heft steht“: Er kennt die KI-Zusammenfassung, nicht das Heft. (5) Tutor „nicht aus dem Internet“: Er sucht im Internet. (6) GoodNotes gleichrangig beworben, aber handschriftliche GoodNotes-Seiten werden nicht gelesen. (7) PowerPoint: nur der Folientext. (8) Probetest „1 · Sehr gut“ ohne Hinweis, dass die Note aus ungeprüften KI-Aufgaben geschätzt ist und Plus braucht. (9) Checkliste „Kopf wird frei“: Sie lebt nur in einem Browser. (10) „Mia aus deiner Klasse“ ist die KI. | `app/landing-texte.ts:132, 214`; `BloeckeAnzeige.tsx:286–341`; `lib/material.ts:459–490`; `components/PrepListe.tsx:22`; `app/uebungen/texte.tsx:142`; CPO-03/13, UXW-03/04/12 |

## 5.3 USP-Funktionsprüfung

Plan-Stand: „Gratis“ bedeutet den Plan nach Ende der Startphase (live **30.1.2027**). Bis dahin ist Plus für alle offen. Plus ist nicht kaufbar (`bezahlen` = aus). Quelle: [CPO §3.1](anhang/01-cpo.md), `drizzle/0047_plaene.sql:76–79`.

| Funktion | Implementiert? | Gratis / Plus | Einschränkung | Beleg |
|---|---|---|---|---|
| Heftfoto | ja | Gratis (3 Stapel/Monat, 10 Dateien/Stapel) | ab 14 mit KI-Einwilligung, unter 14 nur mit Eltern-OK; nicht in der Demo (404) | `lib/material.ts:35–41`, `lib/heic.ts` |
| Handschrift | teilweise | Gratis | keine eigene Erkennung, das Foto geht an das Vision-Modell. GoodNotes-Handschrift ist für die KI **unlesbar** (Strich-Daten). Qualität nicht beobachtet. | `lib/material.ts` (`goodnotesAnhaenge`), `lib/vorpruefung.ts` |
| Arbeitsblatt | ja (als Foto, PDF oder Word) | Gratis | wie Foto und PDF | `lib/material.ts` |
| PDF | ja | Gratis (10 Dateien/Stapel) | > 20 MB oder > 100 Seiten wird zerlegt. Höchstens 12 Themen × 4 Seiten pro Stapel. | `lib/pdf-grenzen.ts:9`, `lib/stoff-bau.ts` |
| Präsentation (PowerPoint) | teilweise | Gratis | **nur Folientext**, Bilder und Diagramme fallen weg; kein Keynote, kein Google Slides; wird nicht kommuniziert | `lib/material.ts:459–468` |
| Zusammenfassung / Lernseite | ja | Gratis | vier Namen dafür (Lernseite, Zusammenfassung, Stoff-Zusammenfassung …). Gebaut mit dem **Lehrkraft-Prompt**. | `lib/ki-bau.ts:584`, `lib/bloecke.ts` |
| Übungsseiten aus dem Upload | ja | **Plus** | nach der Startphase bekommt ein Gratis-Upload **keine** Übungsseite | `lib/stoff-bau.ts:121` (`SEITEN_ARTEN_GRATIS`) |
| Interaktive Aufgaben | ja, sehr breit | Gratis innerhalb der Lernseite | Quiz, Lückentext, Zuordnen, Rechnen mit Zufallszahlen, Fehlersuche und 13 Fachbausteine. Ein Kurz-Check ist **nicht Pflicht** (ONB-06). Richtigkeit nicht beobachtet. | Rundgang §10.6; `lib/ki-bau.ts:108–112` |
| Lernkarten | ja, **ohne Wiederholung** | Gratis | nur Umdrehen, Zurück, Weiter. Kein Lernstand, kein „Kann ich“. Leitner gibt es nur für Vokabeln und Fehler. | `components/bloecke/BloeckeAnzeige.tsx:285–340` |
| Verständnisfragen | ja | Kurz-Check gratis. „Erklär's mir zurück“ **Plus** (`tutor_muendlich`). | KI-Funktionen unter 14 nur mit Eltern-OK | `s1-23-kurz-check-ausgewertet.png`; `app/uebungen/erklaeren/page.tsx` |
| Probetests | ja | **Plus** (Upload-Probetest, Probeschularbeit, Probe-Matura) | „ungefähre Note“ aus ungeprüften KI-Aufgaben. Probeschularbeit ohne offene Aufgaben (LERN-10). | `lib/probeschularbeit.ts`, `lib/probe-matura.ts`, `app/uebungen/probeschularbeit/aktionen.ts` |
| Prüfungsvorbereitung | ja, Kern vorhanden | Prüfung, Checkliste, Lernplan, Bereit-Wert und Notenrechner gratis; Übungsset und Probeschularbeit **Plus** | Checkliste nur im Browser. Fach faktisch Pflicht, aber nicht markiert, die Fachliste ist unvollständig. Keine Erinnerung für eigene Prüfungen. | `components/PrepListe.tsx:22`; `s2-12a-pruefung-ohne-fach.png`; `lib/erinnerungen.ts:189–193` |
| KI-Tutor | ja | Gratis 10 Fragen/Tag, Plus 50; Foto und Mündlich nur Plus | kennt die **gebaute Lernseite**, nicht das Original-Foto. Fehlgeschlagene Fragen zählen mit. In der Demo aus. | `lib/tutor.ts` |

**Folge für die Arbeitshypothese** [Beobachtung, CPO §3.3]: Nach dem 30.1.2027 ist „Dein Stoff“ gratis, „Deine Übungen“ nicht gratis und „Deine Prüfungsvorbereitung“ nur teilweise gratis. Zwei Drittel der Formel sind dann Plus, und Plus kann man nicht kaufen.

## 5.4 Kritik der Formel „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“

| Kriterium | Urteil | Begründung | Quelle |
|---|---|---|---|
| Differenzierung | schwach | beschreibt die Kategorie. Ein 16-Jähriger kann Prepped damit nicht von Knowunity unterscheiden. | CPO §7, CEO §7, TXT §3.1 |
| Wahrheitsgehalt | eingeschränkt | „Deine Übungen“ ist nach der Startphase Plus und nicht kaufbar | CPO §3.3, TXT §3.1 |
| Reihenfolge | falsch | Das stärkste Wort („Prüfungsvorbereitung“) steht hinten. *Welche* Prüfung, *wann* und *mit wem* fehlt, also genau das, was die Großen nicht haben. | CPO §7 |
| Form | KI-typisch | Ein Dreiklang mit dreimal „Dein/Deine“ ist das häufigste Muster generierter Slogans und klingt nach Agentur | TXT §3.1 |
| Zielgruppe | Eltern statt Schüler | „Prüfungsvorbereitung“ ist ein Elternabend-Wort. Jugendliche sagen „für die Schularbeit lernen“ [Annahme]. | TXT §3.1 |
| Netzwerkeffekt | fehlt | drei Mal „Dein“, die Klasse kommt nicht vor | CPO §7 |
| Lernwirkung | betont das Schwächste | Die Lernseite (Zusammenfassen, Wiederlesen) ist lernwissenschaftlich der schwächste Teil. Versprechen sollte man die Wiederholschleife bis zur Prüfung. | LERN, Widerspruch an CEO/CPO |

**Gremium:** CPO, CEO und TXT lehnen die Formel als Headline ab. TXT hält den Gedanken „dein eigener Stoff“ als **internen** Positionierungssatz für Pitch, Presse und Schulen für brauchbar ([Diskussion 7.2](anhang/expertendiskussion.md)).

## 5.5 Die besten Alternativen

Alle Varianten sind gegen den Wahrheits-Check aus [LP §1](anhang/10-landingpage-konzepte.md) geprüft: **Die Hero-Aussage muss nach dem 30.1.2027 auch im Gratis-Plan stimmen.**

| # | Headline | Subline | Herkunft | Stärke | Risiko |
|---|---|---|---|---|---|
| A | **Schularbeit am Freitag? Passt.** (bleibt) | „Trag ein, wann sie ist. Fotografier, was drankommt. Prepped macht dir einen Plan bis Freitag – mit Lernseite, Übungen und Probeschularbeit aus deinem Stoff.“ | [CPO §7](anhang/01-cpo.md), Variante A | Reihenfolge Termin → Stoff → Plan | „Übungen“ und „Probeschularbeit“ sind ab 30.1. Plus |
| B | **Schularbeit am Freitag? Fang heute an.** | „Fotografier dein Heft. Prepped macht daraus Lernseite und Lernkarten und zeigt dir bis Freitag jeden Tag, was noch fehlt.“ | [TXT §3.3](anhang/06-ux-writing.md), Alternative 1 (TXT-Favorit) | Handlung statt Ergebnisversprechen. Gratis-wahr. | „zeigt dir jeden Tag, was noch fehlt“ hängt am Bereit-Wert (LERN-05) und an Erinnerungen (LP-Einwand) |
| C | **Schularbeit am Freitag? Fang mit einem Foto an.** | „Tipp auf ein Heft und schau, was Prepped daraus macht. Mit deinem Stoff geht's genauso.“ | [LP §5](anhang/10-landingpage-konzepte.md), Konzept B (gewichtet 4,05, Platz 1 von 5) | Nennt den eigenen Stoff schon in der Headline. Funktioniert nur mit echtem Beispielheft. | braucht das Beispielheft (Aufwand M), sonst leeres Versprechen |
| D | **Wie bereit bist du für Freitag?** | „Trag die Schularbeit ein und lad deinen Stoff hoch. Prepped zeigt dir, was du schon kannst und was noch fehlt.“ | TXT Alternative 3 | Frage statt Behauptung, kein Großer hat ein Bereit-Meter für Schularbeiten | erst ehrlich, wenn der Bereit-Wert Abruf statt Anschauen misst (LERN-05) |
| E | **Eure Schularbeit. Euer Stoff. Du bist bereit.** | „Prepped kennt den Termin eurer Klasse und den Stoff, den eure Lehrkraft durchgenommen hat. Du übst genau das, bis die Checkliste grün ist.“ | [CEO §7](anhang/09-ceo-wettbewerb.md) | Klasse als Burggraben | LP: „kein guter Hero heute“, solange Teilen ohne Schule nicht geht (CEO-05). „Du bist bereit“ ist ein Ergebnisversprechen. |
| F | **Einer lädt hoch. Die ganze Klasse lernt.** | „Gründe eine Gruppe, teilt euren Stoff und lernt gemeinsam für dieselbe Schularbeit.“ | TXT Alternative 9, LP Konzept E | Netzwerkeffekt | als Hero zu früh, gut als eigener Abschnitt |
| G | **Dein Heft weiß, was drankommt.** | „Fotografier es. Prepped macht daraus Lernkarten, Übungen und eine Probeschularbeit – nur aus deinem Stoff.“ | TXT Alternative 4 | merkbar, überraschend | „Übungen“ und „Probeschularbeit“ sind Plus |

**Markenkern für Pitch, Presse und Schulen** ([LP §6.1](anhang/10-landingpage-konzepte.md)): *„Prepped macht aus deinem eigenen Unterrichtsstoff einen Plan bis zu deiner nächsten Schularbeit – und zeigt dir ehrlich, was noch fehlt.“*

### Empfehlung

[Empfehlung, Gremiumsentscheidung [Diskussion 2.2 a](anhang/expertendiskussion.md)]

1. **Headline bleibt:** „Schularbeit am Freitag? Passt.“ Sechs von neun Fachleuten wollen sie behalten. Die Schüler-Simulation sieht sie positiv.
2. **Unterzeile jetzt ersetzen**, mit dem Termin vorn und Stoff „von dir, deiner Klasse oder deiner Lehrkraft“. Ein Formulierungsvorschlag, zusammengeführt aus CPO-A, CEO-03 und UXW-07 und gegen den Wahrheits-Check geprüft (der Wortlaut ist eine Synthese dieses Kapitels, nicht wortgleich beschlossen):
   > **„Trag ein, wann sie ist. Fotografier deinen Stoff – oder nimm den deiner Klasse. Prepped plant dich bis Freitag durch: Lernseite, Lernkarten und ein Plan für jeden Tag.“**
   > Kleingedruckt: „Übungen und Probeschularbeit mit Plus.“
3. **Darunter genau drei Unterschiede** (CEO-15): Klasse und Termin · Stoff von dir oder deiner Lehrkraft · Probetest mit eurer Notenlogik.
4. **Vorerst draußen:** jede Aussage zu „wie weit du bist“ oder „bereit“, bis LERN-05 behoben ist. „Was du nicht kannst, kommt öfter“ erst, wenn die Lernkarten-Wiederholung gebaut ist.
5. **A/B-Test** „Passt.“ gegen „Fang heute an.“ (TXT) oder „Fang mit einem Foto an.“ (LP) **erst, wenn gemessen wird** (P0-10). Zuerst wird der Hero auf einen Weg entrümpelt (DES-13, GRW A3), weil das sicherer ist als ein Wort-Test.
6. **Mittelfristig** (vor dem 30.1.2027, Aufwand M): Konzept B „Tipp auf ein Heft“ mit einem echten, unbearbeiteten Beispielheft. Das ist der einzige ehrliche Beweis ohne Nutzerzahlen (LP-Punkt 2).

**Dissens:** TXT will die Antwort „Passt.“ testen. CEO will die Klasse stärker in die Positionierung („Ein Foto aus der Klasse. 25 bereit für Freitag.“). LP hält das erst für ehrlich, wenn das Teilen ohne Schulvertrag geprüft ist.

## 5.6 USP-Wirkung je Hauptseite

Wertung nach [UX §5](anhang/02-ux-research.md): **++** trägt den USP · **+** stützt · **0** neutral · **–** verwässert · **––** widerspricht.

| Seite / Zustand | Wirkung | Warum | Beleg |
|---|---|---|---|
| Startseite Hero | ++ | Termin plus „Foto vom Stoff“, Transformation im Bild (am Handy verdeckt) | `start-desk-fold.png` |
| Startseite ab Abschnitt 5 | – | Cockpit, Rangliste, Lehrkraft-Freigabe und Ratgeber verschieben den Fokus | `start-desk-full.png` |
| So funktioniert's | ++ | „Vom Heftfoto zur Schularbeit“ | `texte-web/so-funktionierts.txt` |
| Funktionen | – | „Hier ist alles, was Prepped kann“, 5 Bereiche gleichrangig | `texte-web/funktionen.txt` |
| Preise | – | Die Einheit „Lernstapel“ verschleiert, was man hochladen kann. Gratis-„Übungen“ widersprechen. | `texte-web/preise.txt` |
| Für Schulen | – | Der Stoff gehört hier der Lehrkraft, Schüler-Upload kommt nicht vor | `texte-web/fuer-schulen.txt` |
| Für Eltern | + | „Lernen mit dem Stoff aus dem Unterricht“, aber eine falsche Aussage zu unter 14 | `texte-web/fuer-eltern.txt` |
| Über uns | ++ | der klarste USP-Satz der Website, versteckt | `texte-web/ueber-uns.txt` |
| Demo | –– | Hochladen aus, Beispielklasse = fremder Stoff, „+ Hochladen“ → 404 | `s3-13-demo-hochladen-handy.png` |
| Demo-Rundgang | – | 4 von 8 Schritten Lehrkraft-Ablauf | `texte-web/demo_rundgang.txt` |
| Registrierung | – | 3 Schul- und Code-Felder vor dem ersten Nutzen | `s1-02…s1-06` |
| Willkommensfenster | ++ | „Bauen wir gleich deine erste Lernseite?“ | `s1-09-erste-seite-nach-registrierung.png` |
| App-Tour | – | 16 Neuheiten, kein Schritt zum Hochladen | `s4-tour-*.png` |
| Erste Seite, Schritt 1–2 | ++ Absicht / –– Fehler | der richtige Weg, bricht an der Einwilligung | `s1-12-…ki-zustimmung.png` |
| Erste Seite, Schritt 3–5 | ++ | Prüfung, Bau, Erfolg | `s1-17…s1-20` |
| Heute (neu) | –– | erste Aufgabe „Klasse beitreten“, „Mitschrift hochladen“ → Lehrkraft-Upload | `leer-heute.png` |
| Heute nach der ersten Seite | –– | eigener Stoff nirgends sichtbar | `s1-25-heute-nach-erster-seite.png` |
| Heute (erfahren) | + | der Plan nennt die eigenen Themen | `s6-11-heute-nach-woche.png` |
| Navigation | – | „Mein Stoff“ an 12. Stelle | `s4-menue-lernen.png` |
| Hochladen | + | der richtige Ort, aber zu viel Formular | `s2-02-hochladen-formular.png` |
| Mitschriften | –– | gleiches Versprechen, anderes Ergebnis (geht an Lehrkraft oder Admin) | `leer-mitschriften.png` |
| Mein Stoff | ++ | eigener Ort für eigenen Stoff, aber falsch platziert und falsch benannt | `s1-26-mein-stoff.png` |
| Prüfungen-Detail | ++ | eigene Themen als Checkliste plus Lernplan | `s2-19-pruefung-mit-themen.png` |
| Probeschularbeit | ++ | „aus deinem Stoff oder für eine Prüfung“ | `s2-20-probeschularbeit-mit-pruefung.png` |
| Fehlerheft | + | eigene Fehler aus eigenem Stoff | `s5-06-fehlerheft.png` |
| Übungen-Hub | – | fremde Themen vorausgewählt trotz „aus deinem Stoff“ | `leer-uebungen.png`, `s2-17-uebungen-neu.png` |
| Tutor | 0 | „kenne den Stoff deiner Kurse“, aber Kurse hat man nicht | `s1-14-tutor-nach-zustimmung.png` |
| Matura, Simulationen, Wissenslandkarte | – | generische Funktionen, nicht aus eigenem Stoff | `s5-01…s5-05` |

**Bilanz:** 14 Stellen stützen den USP, 18 verwässern ihn oder widersprechen ihm. Die stärksten Seiten (Prüfungen-Detail, Probeschularbeit, Assistent Schritt 3–5) liegen **in** der App, aber abseits des Wegs, den ein neues Konto geht.

## 5.7 Maßnahmen zur Positionierung

Die konsolidierten PA-Nummern stehen im Maßnahmenkapitel. Hier wird nach den IDs der Diskussion (P0-x/P1-x) und den Quell-IDs referenziert.

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| P0-3 (CEO-01, CPO-03, GRW-06, UXW-03/04/12, ONB-04) | Startseite, Funktionen, Preise, Assistent | falsche Versprechen (Lernkarten, Gratis-Übungen, „ca. 3 Minuten“, Tutor-Internet, „Mia“) | `app/landing-texte.ts:132, 214`; `BloeckeAnzeige.tsx:286–341` | Vertrauensverlust bei Eltern und Schulen | Texte ehrlich machen, Mockups ohne „Nochmal / Kann ich“ | Glaubwürdigkeit | S | P0 | `app/landing-texte.ts`, `app/Landing.tsx`, `app/funktionen/texte.tsx`, `app/erste-seite/texte.ts`, `components/tour-texte.ts`, `app/uebungen/texte.tsx` |
| P1-21 (CPO-14, CEO-03, UXW-07, DES-13, GRW-17) | Startseite Hero | Unterzeile beschreibt die Kategorie, vier Wege im Hero | `texte-web/start.txt`; `start-desk-fold.png` | austauschbar mit Gemini und StudySmarter | Unterzeile mit Termin vorn (5.5), ein CTA, Schulsuche aus dem Hero | Differenzierung in den ersten Sekunden | S | P1 | `app/landing-texte.ts`, `app/Landing.tsx` |
| CEO-15 | Startseite | Table Stakes (Podcast, Tutor-Tipps, Probetest) als Besonderheit beworben | Wettbewerbsrecherche §6.6 | verschenkte Aufmerksamkeit | nur drei Unterschiede bewerben | schärferes Profil | S | P2 | `app/landing-texte.ts` |
| P1-4 (GRW-05 u. a.) | Cookie-Hinweis | verdeckt Hero, Subline und CTA | `start-handy-fold.png` | USP am Handy unsichtbar | schmale Leiste unten | Landing-Conversion | S | P1 | `components/CookieBanner.tsx`, `app/globals.css:1410–1417` |
| LP Konzept B | Startseite Hero | Nutzen nur behauptet (Collage) | [LP §0, §3](anhang/10-landingpage-konzepte.md) | kein Beweis ohne Nutzerzahlen | „Tipp auf ein Heft“ mit echtem, unbearbeitetem Beispiel | Glaubwürdigkeit, Realitätscheck der KI | M | P1 | `app/Landing.tsx`, `app/landing-texte.ts` |
| P1-23 (UX-05, CEO-13) | Demo | USP ohne Konto nicht erlebbar | `s3-13-demo-hochladen-handy.png` | Demo widerlegt das Versprechen | vorgefertigter Upload eines Beispielblatts ohne Live-KI | Conversion Demo → Konto | M | P1 | `app/demo/*`, `lib/demo*` |
| P1-17 (UX-06/07 u. a.) | Navigation | „Mein Stoff“ an 12. Stelle, USP strukturell verwässert | `lib/navigation.ts`; `s4-menue-lernen.png` | Kern unauffindbar | „Dein Stoff“ als ein Ort, „Lernen“ ≤ 5 Einträge | Aktivierung, Retention | S–M | P1 | `lib/navigation.ts` |
| CPO-16 | Öffentliche Seiten | 5 Zielgruppen inkl. `/fuer-firmen` und Träger-Sprache | `texte-web/fuer-firmen.txt` | Verwässerung, Reife-Signal ohne Substanz | `/fuer-firmen` entfernen (Diskussion 4.3) | Glaubwürdigkeit | XS | P2 | `app/fuer-firmen`, `app/fuer-schulen` |
