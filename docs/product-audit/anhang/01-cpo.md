# Agent 1 – Chief Product Officer: Produktstrategie, Funktionsumfang, USP-Prüfung, Informationsarchitektur

Stand 16.12.2026 · Rolle: CPO eines international erfolgreichen EdTech-Unternehmens · Grundlage: Code `/home/user/Prepped` (270 Commits seit dem Audit vom 4.12.), Rundgang `rundgang.md`, Screenshots `shots/app`, `shots/web`, Texte `texte/`, `texte-web/`, Wettbewerb `research/wettbewerb.md`, Vergleich `/mnt/project-files/audit/00_executive_summary.md` und `03_product_scorecard.md`.
Kennzeichnung: **[Beobachtung]** = im Code, Screenshot oder Text belegt · **[Annahme]** = plausibel, nicht geprüft · **[Empfehlung]** = mein Vorschlag. Es gibt keine Nutzungsdaten, keine Conversion-Zahlen und keine echte KI-Ausgabe (Mock). Alle Aussagen zum Product-Market-Fit sind Hypothesen.

---

## 0 Entscheidung vorweg

**Kann Prepped die führende Lernplattform im deutschsprachigen Raum werden? In der heutigen Form: nein.** Nicht, weil zu wenig gebaut ist, sondern weil zu viel gebaut ist, ohne dass das Kernversprechen belastbar und messbar eingelöst wird. Prepped hat heute **94 Feature-Schalter** (am 4.12. waren es 45), **120 Seiten außerhalb des Admin-Bereichs** plus 45 Admin-Seiten, und ein Schüler-Menü mit **30 Zielen**. Die Funktionsbreite liegt auf dem Niveau von StudyFetch/Knowt; die Wettbewerbsrecherche sagt aber genau dazu: „Prepped kann nicht über Funktionen gewinnen, nur über Kontext“ (`research/wettbewerb.md` §1.3).

**Es gibt einen realistischen Weg zur Marktführerschaft – in einer Nische, die groß genug ist:** *Österreichs Schularbeits-Planer für die Klasse.* Das Objekt im Zentrum ist nicht „dein Upload“, sondern „deine nächste Schularbeit“: Termin, Stoffumfang, Bereitschaft, gemeinsam mit der Klasse. Das ist das Einzige, was Google (Gemini Study Notebooks, gratis), OpenAI (ChatGPT for Teens) und StudySmarter („Skript rein. Lernplan raus.“) nicht belegbar können (`wettbewerb.md` §5, §6.1–6.3). Die Bausteine dafür sind im Code vorhanden (Prüfungen, Lernplan, „Bereit für die Tests“, Probeschularbeit, Notenrechner mit LBVO, Schularbeitsplan einlesen, Klassen-Kalender). Sie sind nur unter 60 anderen Funktionen begraben.

**Meine Note Produkt (CPO): 4,0 / 10** (4.12.: 3,5). Plus 0,5, weil die Sackgasse für Selbstlernende geschlossen ist (Schüler bauen jetzt selbst Lernseiten, `selbst_bauen` = „fertig“, `lib/selbst-bauen.ts`), weil es einen geführten Ersteinstieg gibt (`erste_seite`) und weil die Eltern-Zustimmung unter 14 jetzt für alle gilt (`eltern_zustimmung` = „fertig“). Nicht mehr, weil die Komplexität sich verdoppelt hat und weil die drei Wörter der Arbeitshypothese („Stoff, Übungen, Prüfungsvorbereitung“) nach Ende der Startphase nur zu einem Drittel gratis sind (Abschnitt 3.3).

---

## 1 Was sich seit dem Audit vom 4.12.2026 verändert hat

| Kennzahl | 4.12.2026 (`87644d8`) | 16.12.2026 | Bewertung |
|---|---|---|---|
| Feature-Schalter in `lib/schalter.ts` | 45 | **94** (davon 73 in Gruppe „Neue Funktionen“, 91 auf „fertig“, `google_login` „tester“, `apple_login` und `bezahlen` „aus“) | [Beobachtung] `git show 87644d8:lib/schalter.ts` vs. aktueller Stand. Verdopplung in 12 Tagen. |
| `page.tsx` unter `app/` | 139 | **165** (45 Admin, 120 übrige) | [Beobachtung] |
| Commits | – | 270 seit 4.12. | [Beobachtung] `git log --since=2026-12-04` |
| Selbstlerner-Sackgasse („Fotos gehen an den Admin“) | vorhanden (Audit 4.12., CPO 3,5) | **geschlossen**: „+ Hochladen“ → `/hochladen`, KI baut sofort, ohne Freigabe (`lib/selbst-bauen.ts:20–31`) | Verbesserung, die zählt |
| Ersteinstieg | Tour | Assistent „Deine erste Seite“ in 5 Schritten (`app/erste-seite`, Schalter `erste_seite`) | Verbesserung, aber mit Einwilligungs-Bruch (CPO-01) |
| Eltern-OK unter 14 | nur Tester | „fertig“, streng (`kiSperreStreng`, `lib/selbst-bauen.ts:47–53`) | Verbesserung |
| Messung/Validierung | keine | weiterhin kein Funnel, keine KI-Evals sichtbar; neu: Umfragen-Karten (`umfragen`) und `nutzungEreignis` | Kaum besser. Umfragen ersetzen keinen Funnel. |
| Neue Lernbausteine | – | 13 neue Lernseiten-Bausteine (Bewegung, Kräfte, Welle, Karte, Molekül, Code, SQL, ER-Diagramm, Reaktionsgleichung, Begriffsnetz, Bild antippen, Bilder-Quiz, Simulation) | Handwerklich eindrucksvoll, strategisch Ablenkung (Abschnitt 5) |
| Motivations-Mechaniken | Tagesziel/Serie | zusätzlich Wochenziel, Zeit-Plan, Bereit-Wert, Kurz-Revanche, Heute-gestern, Fokus-Sitzung, Selbsteinschätzung, Klassen-Puls, Wow-Momente | Überlagerung, teils widersprüchlich (Wochenziel „statt Tages-Serie“, aber die Üben-Karte auf Heute zeigt weiter „Tagesziel 0 % · Serie 0 Tage“, `texte/s6-11-heute-nach-woche.txt`) |

**Fazit Veränderung:** Die eine strategische Entscheidung des letzten Audits („Lehrkraft und Klasse als Vertriebskanal, genau ein Selbstlerner-Pfad, Pilot im Jänner“, `00_executive_summary.md`) ist im Code nicht erkennbar umgesetzt. Stattdessen ist das Selbstlerner-Produkt breiter geworden. Das ist die wichtigste Kritik dieses Berichts.

---

## 2 Funktionsumfang – gezählt

### 2.1 Navigation (Rolle Schüler:in, `lib/navigation.ts`)

| Ebene | Einträge | Beleg |
|---|---|---|
| Hauptleiste | 5: Heute · Lernen ▾ · **+ Hochladen** · Gruppen ▾ · Tutor (plus Suche, Glocke, Farbmodus, Konto) | `navigationRoh`, Zeile „oben: [heute, l, hoch, g, tutor]“; `shots/app/leer-heute.png` |
| Lernen ▾ | **12**: Alle Fächer, Prüfungen & Kalender, Abgaben, Übungen, Fehlerheft, Matura, Probeschularbeit, Notenrechner, Dranbleiben, Formelsammlung, Merkzettel, Mein Stoff | `function lernen()`; `rundgang.md` §1.1 |
| Gruppen ▾ | bis 6: Meine Gruppen, Gruppe gründen, Mit Code beitreten, Meine Klasse, Meine Kurse, Frage an die Lehrkraft | `function gruppen()` |
| Konto ▾ | 7: Mein Konto, Meine Chats, Merkzettel (doppelt!), Freunde einladen, Mitgliedschaft, Einstellungen, Hilfe | `function konto()` |
| Üben-Seite (Kacheln) | 11: Neues Übungsset, Matura-Training, Fehlerheft, Probeschularbeit, Erklär's mir zurück, Probe-Matura, Notenrechner, Simulationen, Dranbleiben, Schritt für Schritt lösen, Wissenslandkarte | `shots/app/leer-uebungen.png`, `rundgang.md` §5.3 |
| Heute (bei aktivem Konto) | **12 Module**: Gestern-Zeile, Startphase-Badge, Countdown, Kurz-Revanche, Zeit-Plan (10/25/60), Bereit für die Tests, Wochenziel, Frag den Tutor, Als Nächstes, Weiterlernen, Üben (inkl. Tagesziel/Serie), „Neu bei Prepped“ (4 Karten) | `texte/s6-11-heute-nach-woche.txt` |
| Tour „Neu dabei“ | 16 Punkte in Schritt 5 | `rundgang.md` §5.2 |

**30 Menüziele, 11 Übungsarten, 12 Startseiten-Module, 16 „Neu“-Punkte.** Ein 14-Jähriger mit Bio-Test morgen braucht davon vier: Hochladen, Lernseite, Übung, Prüfung. [Beobachtung + Bewertung]

Doppelungen und Brüche im Menü [Beobachtung]:
- „Merkzettel“ in Lernen ▾ **und** Konto ▾ (`lib/navigation.ts`, `lernen()` und `konto()`).
- „Matura“ (Menü) und „Probe-Matura“ (nur Kachel) sind zwei Seiten (`/uebungen/matura`, `/uebungen/probe-matura`).
- „Probeschularbeit“ steht im Menü, „Probetest“ ist ein Bereich im Thema, „Probe-Schularbeit aus deinen Fehlern“ im Fehlerheft (`rundgang.md` §7) – drei Namen für dieselbe Idee.
- „Dranbleiben“ (Lernplan) im Menü, Lernplan zusätzlich auf jeder Prüfungsseite („🗓 Lernplan bis dahin“) und Zeit-Plan auf Heute.
- „Hochladen“ (`/hochladen`, baut Lernseiten) und „Mitschrift hochladen“ (`/mitschriften`, teilt nur eine Datei). Die Heute-Karte „Mitschrift hochladen“ führt auf **/mitschriften**, nicht auf den Kernablauf (`rundgang.md` §5.1).

### 2.2 Schalter nach Funktionsfamilie (`lib/schalter.ts`)

| Familie | Anzahl | Schalter |
|---|---|---|
| Kern: Stoff → Lernmaterial | 6 | `selbst_bauen`, `schueler_upload`, `mitschriften`, `erste_seite`, `stoff`, `ki_tutor` |
| Prüfungsvorbereitung | 9 | `pruefungen`, `pruefungskalender`, `probeschularbeit`, `tagesziel`, `zeit_plan`, `bereit_tests`, `plan_anpassen`, `notenrechner`, `termine` |
| Üben & Wiederholen | 12 | `uebungen`, `fehlerheft`, `fehler_training`, `fehler_revanche`, `schritt_loesen`, `erklaer_zurueck`, `matura`, `probe_matura`, `naechster_schritt`, `feld_sofort`, `selbst_einschaetzen`, `fokus_sitzung` |
| Lernseiten-Bausteine / Darstellung | 22 | `mathe_interaktiv`, `faecher_bausteine`, `lernen_interaktiv`, `unklar_markieren`, `simulationen`, `bewegung`, `kraefte`, `welle`, `karte`, `molekuel`, `code_feld`, `sql_uebung`, `er_diagramm`, `reaktionsgleichung`, `begriffsnetz`, `bild_antippen`, `bilder_quiz`, `lernseiten_ansichten`, `tafel_modus`, `ganzes_beispiel`, `freie_bilder`, `seite_ruhiger` |
| Motivation / „Gefühl“ | 8 | `wochenziel`, `heute_gestern`, `wow_momente`, `mitdenken`, `klassen_puls`, `wer_lernt_was`, `challenges`, `ratgeber_karten` |
| Sozial / Gruppen / Wachstum | 13 | `gruppen`, `teilen`, `klasse_teilen`, `einladungslinks`, `einladen_programm`, `gruppe_einladen_name`, `mini_profil`, `avatar`, `gemeinsam_lernen`, `baukasten_schueler`, `melden`, `fehler_melden`, `feedback_knopf` |
| Lehrkraft / Schule | 10 | `unterricht`, `kurse`, `abgaben`, `wuensche_fragen`, `lehrer_live`, `stolperstellen`, `schulseiten`, `schulform`, `baukasten_modi`, `postfach` |
| Sonstiges/Infrastruktur | 14 | `sprachen_trainer`, `podcast`, `formelsammlung`, `merkzettel`, `suche`, `app_installieren`, `umfragen`, `eltern_zustimmung`, `google_login`, `apple_login`, `bezahlen`, `inaktive_konten`, `demo`, `wissenslandkarte` |

**Lesart:** 6 Schalter tragen das behauptete Kernprodukt. 22 Schalter sind Darstellungsbausteine für Lernseiten. 8 sind Motivationsmechaniken, die sich gegenseitig Platz auf „Heute“ wegnehmen. Das Verhältnis Kern : Peripherie liegt bei etwa 1 : 15. [Bewertung]

---

## 3 USP-Prüfung: Was ist wirklich gebaut – und für wen?

### 3.1 Funktion für Funktion

Legende Plan: „Gratis“ = Plan `gratis` laut `drizzle/0047_plaene.sql:76–79` (Flags alle `false`, Tutor 10/Tag, 3 Stapel/Monat, 10 Dateien/Stapel). „Plus“ = Flags `true`. **Startphase:** Plus für alle offen – laut Live-Website **bis 30.1.2027** (`texte-web/preise.txt`, `start.txt`), laut lokaler Instanz/Code-Vorgabe 31.8.2027 (`lib/plaene.ts:42`, `texte/leer-konto-plan.txt`). Der Wert ist eine Admin-Einstellung; auf prepped.at gilt offenbar der 30.1.2027. Bezahlen ist aus (`bezahlen` = „aus“).

| Behauptete Funktion | Implementiert? | Beleg (Datei) | Für wen / Einschränkung |
|---|---|---|---|
| **Heftfoto** | Ja | `lib/material.ts:35–41` (jpg/png/webp/gif/heic → `ki: "bild"`), HEIC→JPEG `lib/heic.ts` | Schüler:innen ≥ 14 mit KI-Einwilligung; unter 14 / Alter offen nur mit Eltern-OK (`kiSperreStreng`). Gratis: 3 Stapel/Monat, 10 Dateien/Stapel. Nicht in der Demo (404, `rundgang.md` §4 Z. 7). |
| **Handschrift** | Teilweise | Keine eigene Handschrift-Erkennung; das Foto geht an das Vision-Modell (Seitenbau `claude-opus-5-5`, `lib/tutor.ts:79`). Vorprüfung lässt „unscharfe oder schiefe Fotos“ ausdrücklich durch (`lib/vorpruefung.ts`, `rundgang.md` §8.1). **GoodNotes-Handschrift: nicht lesbar** – „Handschrift steckt darin als Strich-Daten (für die KI unlesbar)“, nur eingebettete PDFs/Bilder werden herausgeholt (`lib/material.ts` `goodnotesAnhaenge`). | Qualität [nicht beobachtet, Mock]. Website verspricht „Handschrift geht auch, solange man sie lesen kann“ (`texte-web/so-funktionierts.txt`) – ehrlich. Aber „GoodNotes“ wird überall gleichrangig mit Foto/PDF beworben (`landing-texte.ts` `hochladenTags`), obwohl handschriftliche GoodNotes-Seiten – der typische Fall – nicht gelesen werden. **Überzogene Erwartung.** |
| **Arbeitsblatt** | Ja (als Foto/PDF/Word) | wie Foto/PDF | wie oben |
| **PDF** | Ja | `lib/material.ts:34`; > 20 MB oder > 100 Seiten wird im Hintergrund zerlegt und abgeschrieben (`lib/pdf-grenzen.ts:9`, `lib/pdf-auszug.ts`) | Gratis 10 Dateien/Stapel. Höchstens 12 Themen × 4 Seiten pro Stapel (`lib/stoff-bau.ts` `stapelGrenzen`). |
| **Präsentation (PowerPoint)** | Teilweise | `lib/material.ts:459–468`: pptx wird **nur als Text** gelesen (`ppt/slides/slideN.xml`), Bilder, Diagramme, Folien-Grafiken fallen weg | Folien mit wenig Text (typisch für Unterrichtspräsentationen) ergeben dünnes Material. Keine Keynote/Google-Slides. **Einschränkung nirgends kommuniziert.** |
| **Zusammenfassung** | Ja | Seitenart `stoff` = „vollständige, gut gegliederte Lernseite … am Ende ‚Das Wichtigste‘“ (`rundgang.md` §10.6, `lib/ki-bau.ts`) | Gratis und Plus. Wird in der UI „Lernseite“, im Hochladen-Formular „Zusammenfassung“, im Klär-Chat „Stoff-Zusammenfassung“ und auf der Website „Lernseite“ genannt (`texte/s2-02-hochladen-formular.txt`) – vier Namen. |
| **Lernseiten** | Ja | Bausteine `lib/bloecke.ts`, Anzeige `components/bloecke/BloeckeAnzeige.tsx` | Gratis. Selbst gebaut = „nur für dich“, niemand prüft (`texte/s2-02…`: „niemand prüft sie vorher“). Der Prompt adressiert durchgehend die **Lehrkraft** („Halte dich an das Material der Lehrkraft … hinweis (an die Lehrkraft)“, `lib/ki-bau.ts:584`) – auch bei Schüler-Uploads. |
| **Übungsseiten** | Ja | Seitenart `uebungen` (`lib/stoff-bau.ts:41`) | **Nur Plus** (`SEITEN_ARTEN_GRATIS = ["stoff","lernkarten"]`, `lib/stoff-bau.ts:121`). Nach der Startphase bekommt ein Gratis-Upload **keine** Übungsseite. |
| **Interaktive Aufgaben** | Ja, sehr breit | Quiz, Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Rechnen mit Zufallszahlen, Fehlersuche + 13 Fachbausteine (`rundgang.md` §10.6) | Innerhalb der Lernseite auch gratis (die KI darf auch auf der Stoff-Seite „Kurz-Check“ und „Übungen“-Blöcke setzen, `rundgang.md` §2.3 Z. 13). Qualität/Richtigkeit [nicht beobachtet]. |
| **Lernkarten** | Ja, aber **ohne Wiederholungslogik** | Block `Lernkarten` in `components/bloecke/BloeckeAnzeige.tsx:285–340`: nur Umdrehen, „Zurück“, „Weiter“. Kein „Kann ich / Nochmal“, keine Speicherung, kein Spaced Repetition. Leitner gibt es nur im Vokabeltrainer (`lib/sprachen.ts`) und im Fehler-Training; der Karteikasten der alten HTML-Inhalte (`public/prepped-inhalt.js:746`) gilt nicht für KI-gebaute Seiten. | Gratis. **Die Startseite verspricht „Nochmal / Kann ich“ und „Was du nicht kannst, kommt öfter“** (`app/landing-texte.ts` `held.nochmal/kannIch`, `funktionen.lernkartenText`; `texte-web/funktionen.txt`). Für Karten aus eigenem Stoff ist das **nicht belegt** → **überzogene Erwartung**. |
| **Verständnisfragen** | Ja | „Kurz-Check“-Quiz auf Lernseiten (`texte/s1-23-kurz-check-ausgewertet.txt`), „Erklär's mir zurück“ (`erklaer_zurueck`, KI vergleicht mit dem Stoff), „Unklar?“-Markierung, „Warum?“-Fragen im Baustein „Erst raten“ | Erklär's mir zurück braucht `tutor_muendlich`-Recht = Plus (`app/uebungen/erklaeren/page.tsx`, `darf(ich,"tutor_muendlich")`). KI-Funktionen unter 14 nur mit Eltern-OK. |
| **Probetests** | Ja | Seitenart `probetest` (Upload), Probeschularbeit (`lib/probeschularbeit.ts`), Probe-Matura (`lib/probe-matura.ts`) | **Alles Plus**: Upload-Probetest (`stapel_mehr_seiten`), Probeschularbeit (`plusGrund(ich,"probetest")`, `app/uebungen/probeschularbeit/aktionen.ts`), Probe-Matura (`plusGrund(ich,"matura")`). Auswertung des Probetest-Bereichs im Browser; „ungefähre Note“ aus ungeprüften KI-Aufgaben. |
| **Prüfungsvorbereitung** | Ja, Kern vorhanden | Prüfung eintragen → Themen wählen → Checkliste + Lernplan + Probeschularbeit (`rundgang.md` §3 Z. 14–18), „Bereit für die Tests“ (`lib/bereit-tests.ts`), Notenrechner (`lib/notenrechner.ts`) | Gratis: Prüfung, Checkliste, Lernplan, Bereit-Wert, Notenrechner. **Plus:** Übungsset für die Prüfung, Probeschularbeit. Checkliste wird **nur im Browser** gespeichert („Abhaken wird nur auf diesem Gerät gespeichert.“, `components/PrepListe.tsx:22`, `texte/s2-19…`). Prüfung eintragen: Fach ist faktisch Pflicht, nicht markiert; lokal fehlten „Geschichte“ und „Latein“ in der Fachauswahl (`rundgang.md` §3 Z. 10–13). |
| **KI-Tutor** | Ja | `lib/tutor.ts` (Haiku), kennt das **gebaute** Lernmaterial des Themas (`themaMaterialLesen`, `allgemeinesMaterial`), nicht das Original-Foto | Gratis 10 Fragen/Tag, Plus 50. Foto im Tutor und Mündlich = Plus. Unter 14 nur mit Eltern-OK. Fehlgeschlagene Fragen werden mitgezählt (`rundgang.md` §8.2 Z. 2). In der Demo aus. |

### 3.2 Welche Versprechen sind technisch belegbar?

**Belegbar** [Beobachtung]: Foto/PDF/Word/Text → Lernseite (Zusammenfassung) mit Merke-Kästen, Formeln, Kurz-Check; Prüfung mit Termin, Themen-Checkliste und Lernplan rückwärts; Fehlerheft mit Wiederholung nach 1/3/7/14 Tagen (`lib/fehler-training.ts`); Tutor, der Tipps statt Lösungen gibt (Prompt `lib/tutor.ts:133ff.`); österreichische Notenlogik (LBVO-Hinweis im Notenrechner, Matura-Schlüssel in Probe-Matura).

**Nicht oder nur eingeschränkt belegbar** [Beobachtung + Bewertung]:
1. „Was du nicht kannst, kommt öfter“ – für Lernkarten aus eigenem Stoff nicht implementiert (siehe oben).
2. „Foto rein → Lernseite, Lernkarten **und Übungen**“ (Hero, `landing-texte.ts` `held.unterNach`; Mail „Foto vom Stoff rein, Lernseite raus“) – Übungsseiten sind Plus. Die Gratis-Liste auf der Startseite nennt aber „Lernseiten, Lernkarten, Übungen“ (`landing-texte.ts` `preise.gratisListe`), die Konto-Seite nur „Lernseiten und Lernkarten“ (`texte/leer-konto-plan.txt`). **Widerspruch zwischen Startseite und App.**
3. „GoodNotes“ als gleichwertiger Eingang – handschriftliche GoodNotes-Seiten werden nicht gelesen.
4. „PowerPoint“ – nur Folientext.
5. „Der Tutor kennt deinen Stoff. Er antwortet mit dem, was in deinem Heft steht“ (`texte-web/funktionen.txt`) – er kennt die **KI-Zusammenfassung** deines Hefts, nicht das Heft. Fehler der Zusammenfassung pflanzen sich in den Tutor fort.
6. „Probetest mit Note 1–5“ – Note aus einem ungeprüften KI-Test; dieser Befund stand schon im Audit vom 4.12. (M12 „Punkte statt Noten“) und ist auf der Startseite weiterhin „Sehr gut“ / „42 von 48 Punkten“ (`landing-texte.ts` `held.sehrGut`, `funktionen.punkte`).
7. „Checkliste … Kopf wird frei“ – die Checkliste lebt nur in einem Browser. Wer abends am Laptop abhakt und morgens am Handy schaut, sieht 0 von 7.

### 3.3 Das eigentliche Problem: Die Arbeitshypothese ist nach der Startphase zu zwei Dritteln Plus

| Teil der Hypothese | Gratis (nach Startphase) | Plus |
|---|---|---|
| „Dein Stoff“ (hochladen → Lernseite + Lernkarten) | ja, 3 Stapel/Monat | 20 Stapel |
| „Deine Übungen“ (Übungsseite aus Upload, Übungsset, Fehler-Training mit KI, Matura-Training) | **nein** (`ki_uebungen`, `stapel_mehr_seiten` = false) | ja |
| „Deine Prüfungsvorbereitung“ (Probetest, Probeschularbeit, Probe-Matura) | **teilweise**: Kalender, Checkliste, Lernplan ja; jede Simulation nein | ja |

Und: **Plus kann man nicht kaufen** (`bezahlen` = „aus“, `texte/leer-konto-plan.txt`: „Preis folgt“, „Bald verfügbar“). Wenn die Startphase auf prepped.at am 30.1.2027 endet (`texte-web/preise.txt`), verlieren alle nach diesem Datum registrierten Nutzer:innen Übungen und Probetests – ohne Möglichkeit, sie zu bezahlen. Registrierte vor dem 30.1. bekommen 3 Monate Gründer-Plus (bis ≈ Ende April), dann dasselbe. [Beobachtung; Folgen = Annahme] Das ist mitten in der Schularbeiten-Saison im Frühjahr und vor der Matura im Mai. **Das ist das größte Produktrisiko der nächsten acht Wochen**, größer als jedes UI-Detail.

---

## 4 Product-Market-Fit (Hypothesen, keine Daten)

| # | Hypothese | Was dafür spricht | Was dagegen spricht | Wie testen (ohne neue Funktion) |
|---|---|---|---|---|
| H1 | Oberstufen-Schüler:innen (15–18) mit einer Schularbeit in ≤ 10 Tagen haben einen akuten Schmerz, den Prepped besser löst als ChatGPT. | Österreichische Schularbeiten sind terminiert und angekündigt; Mathe ist 66 % der Nachhilfe (`wettbewerb.md` §6.3). Prepped hat Prüfung + Lernplan + Probeschularbeit. | ChatGPT/Gemini machen Quiz aus Fotos gratis; der Mehrwert „Termin + Plan“ wird im Hero nicht gezeigt (Hero = „Foto vom Stoff“). | Kohorte „hat Prüfung eingetragen“ vs. „nicht“: Rückkehr an ≥ 3 Tagen vor dem Termin. `uebungs_versuch` und `seitenaufruf` existieren. |
| H2 | Eine Person pro Klasse lädt hoch, viele lernen mit. | `klasse_teilen`, Gruppen-Upload, Teilen mit Parallelklassen existieren. | Teilen erst „sobald du in einer Klasse bist“ (`texte/s1-26-mein-stoff.txt`); Klassen entstehen nur über Lehrkraft-Codes oder Gruppen; Schüler-Ersteinstieg ist „nur für dich“. Netzwerkeffekt ist gebaut, aber nicht der Default. | Anteil gebauter Themen, die von ≥ 2 Personen geöffnet werden. |
| H3 | Lehrkräfte geben Material frei, Klassen folgen. | Baukasten, Freigabe, Abgaben mit 80-%-Regel, Schularbeitsplan-Import (`texte-web/fuer-schulen.txt`). | Kein belegter Lehrkraft-Pilot (Audit 4.12. forderte ihn für Jänner); Lehrkraft-Navigation ist ein zweites Produkt. | Der Pilot aus dem letzten Audit, unverändert: K-A bis K-D. |
| H4 | Unter-14-Jährige sind ein Markt, den Google/OpenAI privat nicht bedienen. | § 4 Abs. 4 DSG, Eltern-OK gebaut (`wettbewerb.md` §6.5). | Ohne Eltern-OK sind Hochladen und Tutor gesperrt, `/erste-seite` liefert 404 (`rundgang.md` §2.2) – die U14-Erfahrung ist „fertige Inhalte lesen“, und fertige Inhalte gibt es nur über Lehrkräfte. | Anteil U14-Konten mit Eltern-OK innerhalb 7 Tagen. |
| H5 | Schüler:innen zahlen 5–9 €/Monat für die „heiße Phase“. | Preisanker der Konkurrenz (`wettbewerb.md` §7). | Keine Bezahlung gebaut; Zahlungsbereitschaft unbekannt; das letzte Audit riet „nie Geld von Kindern“. | Erst nach H1 testen. |

**Meine Einschätzung [Bewertung]:** H1 ist die einzige Hypothese, die ohne Schule funktioniert und gegen die Großen trägt – aber nur, wenn das Produkt **um den Termin** gebaut ist, nicht um den Upload. H3 ist der Weg zu Umsatz (Marktplatz Lernapps, 13 €/Kopf, `wettbewerb.md` §6.4), aber langsam. H2 verbindet beide.

---

## 5 Kernnutzen, Mehrwert und Ablenkung

### 5.1 Was echten Mehrwert schafft

1. **Prüfung als Objekt** (Termin → Themen → Checkliste → Lernplan → Bereit-Wert → Probeschularbeit). Das ist der einzige Ablauf, den die großen Anbieter nicht haben (`wettbewerb.md` §5 „Was noch nicht Standard ist“).
2. **Stoff aus eigenen Unterlagen → Lernseite mit Kurz-Check.** Kein USP, aber Table Stakes, die erfüllt sein müssen.
3. **Fehlerheft mit Wiederholung 1/3/7/14 Tage und Kurz-Revanche auf Heute** – lernwirksam und selten so konkret umgesetzt.
4. **Österreich-Logik**: Notenrechner mit LBVO, SRDP-Formelsammlung, Probe-Matura im Format.
5. **Klassen-Kontext**: gemeinsamer Prüfungskalender, geteilter Stoff, Abgaben.

### 5.2 Was vom Kern ablenkt

- **22 Darstellungsbausteine** (Molekül in 3D, Welle, Kräftepfeile, SQL im Browser, ER-Diagramm, Karte mit PMTiles …). Jeder für sich gut. Zusammen: ein Lehrmittel-Baukasten, nicht ein Prüfungsvorbereitungs-Produkt. Kein Schüler wählt Prepped, weil es eine stehende Welle animiert. Und: Die KI entscheidet, ob ein Baustein vorkommt; ob sie das bei einem Heftfoto sinnvoll tut, ist [nicht beobachtet].
- **8 Motivationsmechaniken gleichzeitig** (Wochenziel, Tagesziel/Serie, Zeit-Plan, Bereit-Wert, Heute-gestern, Klassen-Puls, Wow-Momente, Selbsteinschätzung). Sie konkurrieren um dieselbe Fläche und senden widersprüchliche Signale („Die Woche zählt, nicht jeder Tag“ neben „Serie 0 Tage“).
- **Soziale Identität** (Avatar-Baukasten, Mini-Profil `/@name`, Freunde-Programm mit Stickern/Rahmen/Abzeichen, Einladen per Benutzername). Das ist Wachstums-Infrastruktur vor Product-Market-Fit.
- **Podcast/Hörfassung** – Commodity (Gemini Notebook gratis, `wettbewerb.md` §6.6), Kosten pro Nutzung, Plus.
- **Simulationen-Seite, Wissenslandkarte, Schritt-für-Schritt-Seite, Erklär's mir zurück als eigene Seiten** – sinnvoll als Werkzeug *im* Thema, nicht als eigene Ziele im Menü.
- **Ratgeber-Karten auf der Lernseite, Tafel-Modus, Ganzes Beispiel** – Feinschliff an einer Seite, deren Grundqualität (KI-Inhalt) niemand gemessen hat.

### 5.3 Fehlende Funktionen (die mehr bringen würden als alles oben)

1. **Kaufbarkeit oder ein tragfähiger Gratis-Kern vor Ende der Startphase.** Ohne Bezahlung und mit Plus-Pflicht für Übungen entsteht am 30.1.2027 ein Abbruch.
2. **Spaced Repetition für Lernkarten aus eigenem Stoff**, serverseitig gespeichert, mit „Kann ich / Nochmal“ – das, was die Startseite heute schon zeigt.
3. **Geräteübergreifende Checkliste und Merkzettel** (heute nur Browser).
4. **„Nach der Schularbeit“-Rückblick**: Note eintragen, Vergleich mit Bereit-Wert (`wettbewerb.md` §6.1). Das erzeugt den einzigen Datensatz, den sonst niemand hat, und gleichzeitig einen Rückholreiz.
5. **Messung des Kernablaufs** (Registrierung → erste Lernseite → erste beantwortete Frage → Prüfung eingetragen → Rückkehr vor dem Termin). Ohne diesen Funnel ist jede weitere Funktion geraten.
6. **Ein Beispiel-Thema ohne Upload** für Neue ohne Unterlagen (Szenario 8: kein „Beispiel ansehen“, `rundgang.md` §9).

---

## 6 Die Doppel-Zielgruppe: Schüler-Selbstlerner vs. Klasse/Lehrkraft/Schule

**Befund [Beobachtung]:** Prepped sind drei Produkte in einer Hülle.
- *Selbstlerner-App* (Hero „Foto vom Stoff“, `/hochladen`, `/erste-seite`, Freunde-Programm, Gruppen).
- *Klassen-Werkzeug für Lehrkräfte* (eigene Navigation Unterricht · Baukasten · Abgaben · Postfach · Tutor, `lib/navigation.ts` `unterricht`/`stoff`; Seite `/fuer-schulen` mit 80-%-Regel und Schularbeitsplan).
- *Schul-Plattform* (Schulseiten, Schul-Plan, Schul-Installation, Schul-Admin-Menü „vorbereitet“, `/fuer-schulen` „Bildungsdirektion & Träger“).

Dazu Seiten `/fuer-eltern` und `/fuer-firmen` (Sponsoring). **Fünf Zielgruppen auf der öffentlichen Seite** für ein Ein-Personen-Team.

**Spannungen, die man im Produkt sieht:**
1. **Die Erste-Schritte-Karte Nr. 1 auf Heute ist „Klasse beitreten – Code eingeben“** (`shots/app/leer-heute.png`), obwohl der Hero den Selbstlerner anspricht. Ein Selbstlerner ohne Code landet zuerst in einer Sackgasse.
2. **Menüpunkte für die Klassenwelt sind für Selbstlerner leer**: „Abgaben“ (in Lernen ▾, Platz 3 von 12!), „Meine Kurse“, „Frage an die Lehrkraft“ (direkt erreichbar auch ohne Lehrkraft, `rundgang.md` §5.3).
3. **Der KI-Prompt ist für Lehrkräfte geschrieben** (`lib/ki-bau.ts:584`), wird aber für Schüler-Uploads genutzt.
4. **Die Demo zeigt die Lehrkraft-Welt** (Rundgang „überwiegend Lehrkraft-/Klassen-Ablauf“, `rundgang.md` §4 Z. 3), und genau die Selbstlerner-Kernfunktion (Hochladen) ist dort aus.
5. **Sichtbarkeit selbst gebauter Seiten** für „Lehrkräfte im Fach“ (`lib/selbst-bauen.ts:24`) – ein Selbstlerner erwartet „nur für dich“; die UI sagt „Nur für dich“ (`texte/s1-26-mein-stoff.txt`).

**Meine Position [Empfehlung]:** Die Doppel-Zielgruppe ist richtig als **Strategie** (Selbstlerner bringen Nachfrage in die Klasse, Lehrkräfte bringen Material und Umsatz), aber falsch als **Oberfläche**. Die Lösung ist nicht, eine Gruppe zu streichen, sondern **eine Einheit für beide zu machen: die Prüfung der Klasse.**
- Schüler:in ohne Klasse: eigene Prüfung, eigener Stoff, Einladen der Klasse als *Folge* („3 aus deiner Klasse schreiben auch am Freitag – Stoff teilen?“).
- Schüler:in mit Klasse: Prüfung kommt von der Lehrkraft oder von einer Mitschülerin, Stoff ist schon da.
- Lehrkraft: trägt Termin + Stoffumfang ein, alles andere passiert bei den Schüler:innen.

Und: **`/fuer-firmen` und die Schulverbund-Sprache („Bildungsdirektion & Träger“) streichen, bis es einen ersten zahlenden Schul-Pilot gibt.** Sie signalisieren eine Reife, die das letzte Audit ausdrücklich verneint hat („nicht schulvertragsreif“).

---

## 7 Positionierung: „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“

**Kritik der Arbeitshypothese [Bewertung]:**
1. **„Dein Stoff“ ist Kategorie, nicht Differenzierung.** StudySmarter („Skript rein. Lernplan raus.“), sofatutor (.at) und Gemini sagen dasselbe (`wettbewerb.md` §5). Ein 16-Jähriger liest das und denkt „kann ChatGPT auch“.
2. **„Deine Übungen“ ist nach der Startphase Plus** (Abschnitt 3.3). Ein Claim, dessen Mittelteil bezahlpflichtig ist und nicht bezahlt werden kann, ist nicht haltbar.
3. **„Deine Prüfungsvorbereitung“ ist das stärkste Wort – steht aber hinten.** Und es fehlt das, was die Großen nicht haben: *welche* Prüfung, *wann*, *mit wem*.
4. Drei Mal „Dein“ – Selbstlerner-Sprache. Die Klasse kommt nicht vor; damit verschenkt der Claim den einzigen Netzwerkeffekt.
5. Positiv: Der bestehende Hero „Schularbeit am Freitag? Passt.“ (`landing-texte.ts` `held.zeilen`) ist besser als die Arbeitshypothese, weil er mit dem Termin beginnt. Das Problem ist die Unterzeile, die sofort auf „Foto vom Stoff“ umschwenkt.

**Alternativen (konkrete Ersatztexte) [Empfehlung]:**

| Variante | Headline | Unterzeile | Wann wählen |
|---|---|---|---|
| A (empfohlen) | **Schularbeit am Freitag? Passt.** (bleibt) | „Trag ein, wann sie ist. Fotografier, was drankommt. Prepped macht dir einen Plan bis Freitag – mit Lernseite, Übungen und Probeschularbeit aus deinem Stoff.“ | jetzt; ändert nur die Reihenfolge Termin → Stoff → Plan |
| B | **Deine nächste Schularbeit. Dein Stoff. Deine Klasse.** | „Prepped weiß, wann's drankommt, was drankommt und wie weit du bist.“ (`wettbewerb.md` §6.7) | wenn Klassen-Teilen Default wird |
| C (Lehrkraft-Seite) | **Sie sagen, was drankommt. Prepped macht daraus den Lernplan für die ganze Klasse.** | „Termin und Stoff eintragen, freigeben – die Klasse übt genau das.“ | `/fuer-schulen` |

**Was nicht in den Claim gehört:** Tutor („Tipps statt Lösungen“ ist gratis Standard), Podcast, Simulationen, Gamification (`wettbewerb.md` §6.6).

---

## 8 Reduktion: KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD

Prinzip: **Sichtbar für Neue bleibt nur, was den Ablauf „Prüfung → Stoff → Üben → bereit“ trägt.** „HIDE“ heißt: Schalter bleibt „fertig“, aber kein Menüpunkt, keine Kachel, keine Tour-Erwähnung; erreichbar kontextuell (im Thema, in der Prüfung) oder nach Nutzung. „REMOVE“ heißt Schalter auf „aus“ und Code einfrieren.

| Funktion (Schalter) | Urteil | Begründung / Ziel |
|---|---|---|
| Hochladen → Lernseiten (`selbst_bauen`) | **IMPROVE** | Kern. Einwilligung im Formular statt Umweg über Tutor (CPO-01); Fachliste offen (fachNeu ist im Planer schon vorgesehen). |
| Erste Seite (`erste_seite`) | **IMPROVE** | Mit Prüfung beginnen („Wann ist deine nächste Prüfung?“) statt mit Fach. |
| Mitschrift hochladen ohne Lernseiten (`mitschriften`) | **MERGE** in Hochladen | „Nur Datei teilen“ als Option im selben Formular; Heute-Karte auf `/hochladen` umleiten. |
| Gruppen-Upload (`schueler_upload`) | **MERGE** in Hochladen | ein Formular, Ziel „für mich / für Gruppe“. |
| Prüfungen & Kalender (`pruefungen`, `pruefungskalender`) | **KEEP → Hauptnavigation** | wird das zentrale Objekt. |
| Lernplan (`tagesziel` Teil Lernplan, `plan_anpassen`) | **MERGE** in Prüfungsseite | „Dranbleiben“ als Menüpunkt entfällt. |
| Zeit-Plan auf Heute (`zeit_plan`) | **KEEP** | bester Heute-Baustein: konkret, zeitbegrenzt. |
| Bereit für die Tests (`bereit_tests`) | **KEEP**, **IMPROVE** | Prozent nur zeigen, wenn Themen gewählt; sonst „Themen fehlen“ als Aktion. |
| Wochenziel (`wochenziel`) | **KEEP** | eine Motivationsmetrik. |
| Tagesziel + Serie (`tagesziel` Teil Ziel/Serie) | **REMOVE** | widerspricht Wochenziel. |
| Heute-gestern (`heute_gestern`) | **MERGE** in „Weiterlernen“ | eine Zeile, nicht zwei Module. |
| Kurz-Revanche (`fehler_revanche`) | **MERGE** in Zeit-Plan | ist bereits Schritt 1 des Plans („dein letzter Fehler“). |
| Klassen-Puls (`klassen_puls`) | **HIDE** bis Klasse ≥ 5 | ist im Code schon so; nicht in Tour bewerben. |
| Wow-Momente (`wow_momente`), Mitdenken (`mitdenken`), Feld meldet sich (`feld_sofort`), Nächster Schritt (`naechster_schritt`) | **KEEP** (unsichtbar) | Qualität, keine Navigation. |
| Selbsteinschätzung (`selbst_einschaetzen`), Fokus-Sitzung (`fokus_sitzung`) | **HIDE** | optional im Übungsset, nicht beworben. |
| Übungssets (`uebungen`) | **IMPROVE** | „Für diese Prüfung üben“ als Primärweg; Übungsset ohne Prüfung bleibt. |
| Fehlerheft + Fehler-Training (`fehlerheft`, `fehler_training`) | **KEEP**, **MERGE** | eine Seite „Fehlerheft“, Training ist der Knopf. |
| Probeschularbeit (`probeschularbeit`) + Probetest-Bereich + „Probe-Schularbeit aus Fehlern“ | **MERGE** | ein Name „Probeschularbeit“, drei Startpunkte. |
| Matura-Training + Probe-Matura (`matura`, `probe_matura`) | **MERGE**, **HIDE** für Nicht-Maturajahrgänge | ein Bereich „Matura“; erscheint ab 7. Klasse AHS / 4. BHS oder auf Wunsch (Schalter `schulform` existiert). |
| Notenrechner (`notenrechner`) | **MOVE** in Prüfungsseite/Fach | „Was brauche ich?“ gehört zur Schularbeit, nicht ins Menü; öffentliche Seite bleibt (SEO). |
| Wissenslandkarte (`wissenslandkarte`) | **HIDE** / MOVE ins Fach | ohne Voraussetzungen leer („noch ohne Voraussetzungen“, `rundgang.md` §5.3). |
| Erklär's mir zurück (`erklaer_zurueck`) | **MOVE** ins Thema | Knopf auf der Lernseite, keine eigene Kachel. |
| Schritt für Schritt (`schritt_loesen`) | **MOVE** an Aufgaben/Fehlerheft | existiert dort schon; Kachel streichen. |
| Simulationen-Seite (`simulationen`) | **HIDE** (Seite), Baustein KEEP | |
| 13 neue Fachbausteine (`bewegung`, `kraefte`, `welle`, `karte`, `molekuel`, `code_feld`, `sql_uebung`, `er_diagramm`, `reaktionsgleichung`, `begriffsnetz`, `bild_antippen`, `bilder_quiz`, `faecher_bausteine`) | **KEEP** (eingefroren) | nicht weiter ausbauen, nicht bewerben; erst messen, ob die KI sie sinnvoll einsetzt. |
| Tafel-Modus, Ganzes Beispiel, Ratgeber-Karten, Lernseiten-Ansichten | **HIDE** / KEEP eingefroren | Lehrkraft-Werkzeug bzw. Feinschliff. |
| Lernkarten | **IMPROVE** (P1) | Spaced Repetition, serverseitig – das Versprechen der Startseite einlösen. |
| Podcast (`podcast`) | **HIDE** | Commodity, Kosten; nicht im Funktionen-Teaser. |
| Vokabeltrainer (`sprachen_trainer`) | **KEEP** | echtes Leitner, hoher Alltagsnutzen; im Sprachfach sichtbar. |
| Formelsammlung (`formelsammlung`) | **MOVE** ins Fach Mathe | kein globaler Menüpunkt. |
| Merkzettel (`merkzettel`) | **REMOVE** aus Lernen ▾ (Dublette), **IMPROVE** (serverseitig) | |
| Tutor (`ki_tutor`) | **KEEP** | Hauptnavigation; Einwilligung im ersten Tutor-Kontakt mit Rückweg. |
| Gruppen, Teilen, Klasse teilen | **KEEP**, **IMPROVE** | an die Prüfung koppeln („mit Klasse teilen“ auf der Prüfungsseite). |
| Challenges, Wer lernt was | **HIDE** | Ranglisten bei Jugendlichen vorsichtig (`wettbewerb.md` §6.2). |
| Gemeinsam lernen / Lernräume (`gemeinsam_lernen`) | **HIDE** | eindrucksvoll, aber vierte soziale Form neben Gruppe, Challenge, Klasse. |
| Avatar, Mini-Profil, Einladen per Benutzername | **HIDE** | Identität vor PMF ist Ablenkung; Kontaktweg-Risiken (Audit 4.12. V04). |
| Freunde-Programm (`einladen_programm`) | **HIDE** bis Bezahlen | Belohnung „Plus-Guthaben“ ist wertlos, solange Plus nicht kaufbar ist und alle Plus haben. |
| Abgaben, Kurse, Frage an Lehrkraft | **HIDE** ohne Klasse | erscheinen erst mit Lehrkraft-Bezug. |
| Unterricht, Baukasten, Lehrer-live, Stolperstellen | **KEEP** (Lehrkraft-Rolle) | eigener Bereich, keine Vermischung. |
| Wünsche & Fragen | **MERGE** mit Feedback | |
| Demo (`demo`) | **IMPROVE** | Schüler-Demo mit vorgebautem Beispiel-Thema aus Heftfoto (statt Lehrkraft-Rundgang). |
| Bezahlen (`bezahlen`) | **ADD/Entscheidung** vor Ende Startphase | oder Startphase verlängern / Gratis-Kern erweitern (CPO-02). |
| Spaced Repetition Lernkarten | **ADD** | |
| Rückblick nach der Schularbeit | **ADD** | |
| Funnel-Messung Kernablauf | **ADD** | |
| Beispiel-Thema für Neue ohne Unterlagen | **ADD** | |
| `/fuer-firmen`, Schulverbund-Texte | **REMOVE** (vorerst) | |

**Ergebnis:** Sichtbare Ziele für eine neue Schüler:in von 30 auf **9** (siehe Abschnitt 9), Üben-Kacheln von 11 auf 4, Heute-Module von 12 auf 5.

---

## 9 Neue Informationsarchitektur

### 9.1 Leitidee
**Die Prüfung ist der Ordner.** Alles, was heute in „Lernen ▾“ als Werkzeug nebeneinander steht, hängt an einer Prüfung oder an einem Thema. Navigation zeigt Orte, nicht Werkzeuge.

### 9.2 Hauptnavigation – neue Nutzer:innen (Tag 1–7, oder solange < 1 Prüfung und < 1 Lernseite)

Desktop-Kopfzeile: **Heute · Prüfungen · [+ Neu] · Tutor** · Konto
Handy unten: **Heute · Prüfungen · (+) · Tutor**

`+ Neu` öffnet ein Blatt mit genau zwei Wegen:
1. „**Prüfung eintragen**“ (Fach, Art, Datum – Themen danach)
2. „**Stoff hochladen**“ (Foto, Datei, Text → für eine Prüfung? optional)

Heute zeigt für Neue **eine** Karte statt Willkommensfenster + Erste Schritte + Untertitel (drei parallele Einstiege, `rundgang.md` §5.1):

> **Wann ist deine nächste Schularbeit oder dein nächster Test?**
> [Datum wählen] [Fach]
> *Noch keine? Dann fotografier, was ihr gerade macht.* → Stoff hochladen
> *Erst schauen?* → Beispiel ansehen (vorgebautes Thema „Zelle“, kein Upload, keine KI)

### 9.3 Hauptnavigation – erfahrene Nutzer:innen (ab 1 Prüfung oder 2 Lernseiten)

Kopfzeile: **Heute · Prüfungen · Fächer · [+ Neu] · Tutor** · (Gruppen erscheint, sobald man in ≥ 1 Gruppe/Klasse ist) · Konto

| Ort | Inhalt | Ersetzt |
|---|---|---|
| **Heute** | 5 Module: (1) Nächste Prüfung mit Bereit-Wert und „Weiter im Plan“, (2) Zeit-Plan 10/25/60 (enthält fällige Fehler und Wiederholung), (3) Weiterlernen (eine Zeile „gestern …“ + letzte Themen), (4) Wochenziel, (5) Tutor-Eingabe | 12 Module |
| **Prüfungen** | Liste nach Datum; je Prüfung: Themen-Checkliste (serverseitig), Lernplan, **Üben für diese Prüfung**, **Probeschularbeit**, Notenrechner „Was brauche ich?“, „Mit Klasse teilen“, nach dem Termin „Wie lief's?“ | Prüfungen, Dranbleiben, Probeschularbeit, Notenrechner, Übungsset-Einstieg |
| **Fächer** | Fach → Themen (eigene + geteilte + Lehrkraft) → Thema: Lernseite · Lernkarten · Üben · Erklär's mir zurück · Wissenslandkarte (im Fach) · Formelsammlung (Mathe) · Vokabeln (Sprachen) · Matura (ab Maturajahrgang) | Alle Fächer, Mein Stoff, Formelsammlung, Wissenslandkarte, Matura, Simulationen, Schritte |
| **+ Neu** | Prüfung eintragen · Stoff hochladen (für mich / für Gruppe / nur Datei teilen) · Übungsset | Hochladen, Mitschriften, Gruppen-Upload, Übungsset |
| **Tutor** | unverändert, Chats darin | Meine Chats im Konto |
| **Gruppen** (progressiv) | Klassen und Gruppen, Kalender der Gruppe, Abgaben (nur mit Lehrkraft), Kurse, Frage an Lehrkraft | Gruppen ▾, Abgaben, Kurse |
| **Konto** | Profil, Mitgliedschaft, Einstellungen, Hilfe, Freunde einladen (erst mit Bezahlen) | 7 Einträge inkl. Dublette |

**Fehlerheft:** kein Menüpunkt; erscheint im Zeit-Plan („2 Fehler fällig“) und als Reiter in „Fächer“ → Fach. Wer es sucht, findet es über die Suche (Strg K).

### 9.4 Progressive Disclosure – Regeln

| Auslöser | Was erscheint |
|---|---|
| erste Prüfung eingetragen | Bereit-Wert, Lernplan, Probeschularbeit auf der Prüfungsseite |
| erste Lernseite gebaut | „Fächer“ in der Hauptnavigation; Lernkarten-Wiederholung im Zeit-Plan |
| erste falsche Antwort | Fehler-Schritt im Zeit-Plan; Fehlerheft im Fach |
| Mitglied einer Klasse/Gruppe | „Gruppen“ in der Navigation; Klassen-Puls (ab 5); „Mit Klasse teilen“ |
| Lehrkraft in einer Klasse | Abgaben, Kurse, Frage an Lehrkraft |
| Schulstufe = Maturajahrgang (Schalter `schulform`) | Matura-Bereich im Fach und auf Heute |
| 3 Lerntage in einer Woche | Wochenziel-Karte (vorher nicht – leere Balken motivieren nicht, `shots/app/leer-heute.png`) |
| auf Wunsch (Konto → „Mehr Werkzeuge“) | Simulationen, Lernräume, Challenges, Podcast, Selbsteinschätzung, Fokus-Leiste |

**Tour:** von 12/13 Schritten auf 4 („Heute · Prüfungen · + Neu · Tutor“), der „Neu dabei“-Schritt mit 16 Punkten entfällt ersatzlos. Neue Funktionen kündigt man Bestandsnutzer:innen an, nicht Neuen.

### 9.5 Layout-Vorschlag „Prüfungsseite“ (die neue Zentrale)

```
┌───────────────────────────────────────────────────────────────┐
│ Mathe-Schularbeit · Fr 23.1. · in 9 Tagen       [Ändern]      │
│ ███████████░░░░░░░  62 % bereit   „2 Themen noch nie geübt“   │
├───────────────────────────────────────────────────────────────┤
│ HEUTE DRAN (aus dem Lernplan)                                 │
│ ☐ Diskriminante – Lernseite lesen (4 min)          [Los]      │
│ ☐ 8 Übungen Lösungsformel (10 min)                 [Los]      │
├───────────────────────────────────────────────────────────────┤
│ WAS KOMMT DRAN (Checkliste, auf allen Geräten)     3 von 5    │
│ ✓ Lösungsformel  ✓ Diskriminante  ☐ Textaufgaben  …           │
│ [+ Stoff dazu hochladen]                                       │
├───────────────────────────────────────────────────────────────┤
│ [Üben für diese Prüfung]   [Probeschularbeit 50 min]          │
│ Was brauche ich für einen Zweier?  → 3 von 4 Punkten im Schnitt│
├───────────────────────────────────────────────────────────────┤
│ 4 aus deiner Klasse schreiben auch am 23.1. [Stoff teilen]    │
└───────────────────────────────────────────────────────────────┘
```

---

## 10 Verbesserungen

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| CPO-01 | Erste Seite / Hochladen | Upload scheitert mit „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“ (403), ohne Link; Assistent vergisst Fach; 10 Extra-Klicks | `rundgang.md` §2.3 Z. 3–7; `shots/app/s1-12-erste-seite-upload-fehler-ki-zustimmung.png` | Abbruch im wichtigsten Moment (erste Lernseite) | Einwilligung als Schritt 2 im Assistenten und als Haken im Hochladen-Formular; Fach und Dateien im Zustand halten | Aktivierung direkt | S | **P0** | `app/erste-seite/Assistent.tsx`, `app/erste-seite/aktionen.ts`, `app/hochladen/page.tsx`, `lib/einwilligung.ts` |
| CPO-02 | Pläne / Startphase | Nach Ende der Startphase (live 30.1.2027) sind Übungen, Probetest, Probeschularbeit, Matura Plus, Plus ist nicht kaufbar | `drizzle/0047_plaene.sql:76–79`, `lib/stoff-bau.ts:121`, `texte-web/preise.txt`, `bezahlen` = „aus“ | Kernversprechen bricht in der Schularbeitssaison | Entscheidung bis 15.1.: (a) Startphase bis Schulschluss verlängern **oder** (b) Gratis-Kern: Übungsseite aus Upload + 1 Probeschularbeit/Monat gratis **oder** (c) Bezahlen live. Empfehlung: (a)+(b) | Retention, Glaubwürdigkeit | S (Konfiguration) | **P0** | `lib/plaene.ts`, Admin → Pläne, `app/landing-texte.ts`, `texte` Preise |
| CPO-03 | Startseite / Funktionen | Versprechen „Nochmal / Kann ich“, „Was du nicht kannst, kommt öfter“ für Lernkarten nicht implementiert; Gratis-Liste nennt „Übungen“, App nicht | `app/landing-texte.ts` (`held.nochmal`, `funktionen.lernkartenText`, `preise.gratisListe`), `components/bloecke/BloeckeAnzeige.tsx:285–340`, `texte/leer-konto-plan.txt` | Überzogene Erwartung, Vertrauensverlust | Kurzfristig Texte ehrlich („Karten umdrehen und abfragen“); mittelfristig CPO-07 | Vertrauen | XS | **P1** | `app/landing-texte.ts`, `lib/faq.ts`, `app/funktionen` |
| CPO-04 | Navigation | 30 Menüziele, Dubletten (Merkzettel), Klassenwelt für Selbstlerner sichtbar | `lib/navigation.ts`; `rundgang.md` §1.1 | Orientierungsverlust, „zu viel“ | IA nach Abschnitt 9: Heute · Prüfungen · Fächer · + Neu · Tutor; Gruppen progressiv | Aktivierung, Retention | M | **P1** | `lib/navigation.ts`, `components/Kopfzeile.tsx`, `components/nav/UntenLeiste.tsx`, `lib/funktion-pfade.ts` |
| CPO-05 | Heute | 12 Module, 3 parallele Einstiege, Tagesziel/Serie widerspricht Wochenziel | `texte/s6-11-heute-nach-woche.txt`, `shots/app/leer-heute.png` | kein klarer nächster Schritt | Neue: eine Frage-Karte „Wann ist deine nächste Schularbeit?“; Erfahrene: 5 Module (9.3); `tagesziel`-Serie aus | Aktivierung | M | **P1** | `app/Heute.tsx`, `app/heute-texte.ts`, `components/ErsteSchritte.tsx`, `components/ErsteSeiteStart.tsx` |
| CPO-06 | Prüfungsseite | Checkliste nur im Browser; Fach faktisch Pflicht, nicht markiert; Fachauswahl unvollständig | `components/PrepListe.tsx:22`; `rundgang.md` §3 Z. 10–15 | Fortschritt geht zwischen Geräten verloren; Prüfung im falschen Fach | Checkliste serverseitig; Fach als Pflichtfeld zuerst; freie Fachwahl wie beim Planer (`fachNeu`) | Kernobjekt wird verlässlich | M | **P1** | `components/PrepListe.tsx`, `app/pruefungen/eintragen`, `lib/pruefungen.ts` |
| CPO-07 | Lernkarten | keine Wiederholungslogik für KI-gebaute Karten | `components/bloecke/BloeckeAnzeige.tsx:285` | Table Stakes nicht erfüllt (`wettbewerb.md` §4) | „Kann ich / Nochmal“, Leitner wie `lib/sprachen.ts`, fällige Karten im Zeit-Plan | Lernwirkung, Rückkehr | M | **P1** | `components/bloecke/BloeckeAnzeige.tsx`, `lib/zeit-plan.ts`, neue Tabelle |
| CPO-08 | Prüfungsseite (neu) | Lernplan, Probeschularbeit, Übungsset, Notenrechner sind über 4 Menüpunkte verteilt | `lib/navigation.ts` `lernen()` | Kernablauf unsichtbar | Prüfungsseite als Zentrale (Layout 9.5) | Differenzierung sichtbar | M | **P1** | `app/pruefungen/[id]`, `app/uebungen/dranbleiben`, `app/uebungen/probeschularbeit`, `app/notenrechner` |
| CPO-09 | Messung | kein Funnel für den Kernablauf | Audit 4.12. M01; keine Funnel-Auswertung im Admin erkennbar | Jede Entscheidung ist geraten | 6 Ereignisse: registriert → Lernseite fertig → erste Antwort → Prüfung eingetragen → Rückkehr ≥ 3 Tage vor Termin → Rückblick nach Termin; Admin-Kachel | Entscheidungsgrundlage | S | **P1** | `lib/nutzung.ts`, `lib/nutzung-ereignis.ts`, `app/admin` |
| CPO-10 | Schalter-Disziplin | 49 neue Schalter in 12 Tagen, kein Abbau | `lib/schalter.ts` vs. `87644d8` | Komplexität, Testlast, Bus-Faktor | Feature-Freeze bis CPO-01…09 erledigt; Regel „1 neu = 1 raus/versteckt“; Schalter-Liste mit Besitzer/Messgröße | Fokus | XS | **P1** | `lib/schalter.ts`, `AGENTS.md`/`CONTRIBUTING.md` |
| CPO-11 | Hochladen | „Mitschrift hochladen“ (Datei teilen) vs. „Hochladen“ (Lernseiten); Heute-Karte führt zur falschen Seite | `rundgang.md` §5.1, §1.2 | falsche Erwartung, kein Ergebnis | Eine Seite, Option „nur Datei teilen“; Karte → `/hochladen` | Aktivierung | S | **P1** | `components/ErsteSchritte.tsx`, `app/mitschriften`, `app/hochladen` |
| CPO-12 | KI-Prompt | Schüler-Uploads werden mit Lehrkraft-Prompt gebaut („Material der Lehrkraft“, „hinweis an die Lehrkraft“) | `lib/ki-bau.ts:584` | Hinweise an falsche Person; Tonlage | Prompt-Variante „Schüler-Mitschrift“ mit Hinweis an die Schüler:in („Auf Foto 2 konnte ich Zeile 3 nicht lesen“) | Qualität, Vertrauen | S | **P2** | `lib/ki-bau.ts`, `lib/stoff-bau.ts` |
| CPO-13 | Upload-Formate | GoodNotes-Handschrift unlesbar, PowerPoint nur Text – beworben als gleichwertig | `lib/material.ts:459–490`, `app/landing-texte.ts` `hochladenTags` | Enttäuschung bei typischen Dateien | Beim Upload ehrlich melden („Handschrift in GoodNotes kann ich nicht lesen – exportier die Seiten als PDF“); pptx-Bilder an das Vision-Modell | Vertrauen | S | **P2** | `lib/material.ts`, `app/hochladen/texte.ts`, `app/landing-texte.ts` |
| CPO-14 | Positionierung | Hero schwenkt vom Termin auf „Foto vom Stoff“ (Kategorie) | `app/landing-texte.ts` `held.unterVor…` | austauschbar mit Gemini/StudySmarter | Variante A (Abschnitt 7) | Differenzierung | XS | **P2** | `app/landing-texte.ts`, Mail-Vorlagen |
| CPO-15 | Neue ohne Unterlagen | kein Beispiel-Thema, Demo nur ausgeloggt und lehrkraftlastig | `rundgang.md` §9, §4 Z. 3 | Neugierige ohne Stoff gehen | Vorgebautes Beispiel „Zelle (aus Heftfoto)“ im Konto jeder neuen Person, löschbar | Aktivierung | S | **P2** | `lib/beispielkurs.ts`, `app/erste-seite` |
| CPO-16 | Öffentliche Seiten | 5 Zielgruppen (Schüler, Eltern, Schulen, Träger, Firmen) | `texte-web/fuer-firmen.txt`, `fuer-schulen.txt` | Verwässerung, Reife-Signal ohne Substanz | `/fuer-firmen` und Träger-Block entfernen bis erster Schul-Pilot | Glaubwürdigkeit | XS | **P2** | `app/fuer-firmen`, `app/fuer-schulen` |
| CPO-17 | Nach der Prüfung | kein Rückblick / keine Note | – (fehlt) | kein Lernsignal, kein Rückholreiz | Am Tag nach dem Termin: „Wie lief's?“ + Note; Vergleich mit Bereit-Wert | Datenvorteil, Retention | M | **P2** | `lib/pruefungen.ts`, `lib/bereit-tests.ts`, `app/Heute.tsx` |
| CPO-18 | Benennung | Lernseite/Zusammenfassung/Stoff-Zusammenfassung; Probetest/Probeschularbeit/Probe-Schularbeit; Matura/Probe-Matura | `texte/s2-02-hochladen-formular.txt`, `rundgang.md` §6, §7 | Unklarheit, was man bekommt | Glossar: „Lernseite“, „Lernkarten“, „Übungen“, „Probeschularbeit“, „Matura“ – sonst nichts | Verständlichkeit | S | **P3** | `app/**/texte.ts`, `lib/plaene-katalog.ts`, `lib/plus-funktionen.ts` |

---

## 11 Bewertung des Kernversprechens in einem Satz pro Zielgruppe

- **14-Jähriger, Bio-Test morgen:** Kommt in ≈ 29 Klicks [gem., `rundgang.md` §2.3] zur ersten beantworteten Frage, davon 10 Umweg; ohne Umweg 19 [gesch.]. Bekommt Lernseite + Karten (ohne Wiederholung). Übungen nur bis zum Ende der Startphase. Ob die Seite inhaltlich zum Heft passt: [nicht beobachtet].
- **17-Jährige, Schularbeit in 10 Tagen:** Der beste Ablauf, den Prepped hat (Prüfung → Themen → Lernplan → Probeschularbeit), ist vorhanden, aber über Lernen ▾ verstreut, und die Checkliste lebt im Browser.
- **Maturantin:** Matura-Training und Probe-Matura sind stark und österreichisch, aber Plus, auf zwei Seiten verteilt, eine davon nicht im Menü.
- **Unter 14 ohne Eltern-OK:** liest fertigen Stoff; den gibt es nur über Lehrkräfte. Für diese Zielgruppe ist Prepped ohne Schule fast leer.
- **Lehrkraft:** eigenes, vollständiges Produkt (Baukasten, Freigabe, Abgaben, Termine). Wird auf der Startseite in einem Block am Ende erwähnt.

---

## Meine 5 wichtigsten Punkte

1. **Ende der Startphase ist eine Klippe (P0).** Laut Live-Website endet sie am 30.1.2027. Danach sind „Deine Übungen“ und „Deine Prüfungsvorbereitung“ Plus, und Plus ist nicht kaufbar. Vor dem 15.1. entscheiden: verlängern bis Schulschluss und/oder Übungsseite + Probeschularbeit in den Gratis-Kern (CPO-02).
2. **Die Prüfung muss das zentrale Objekt werden – in Navigation, Heute und Positionierung.** Das ist das Einzige, was Gemini, ChatGPT und StudySmarter nicht haben. Heute steckt es verteilt in 4 von 12 Unterpunkten (CPO-04, CPO-08, CPO-14).
3. **Feature-Freeze.** 45 → 94 Schalter in 12 Tagen, keine Messung des Kernablaufs. Kein neuer Baustein, bis Funnel (CPO-09), Einwilligungsbruch (CPO-01) und Lernkarten-Wiederholung (CPO-07) erledigt sind. Regel „1 neu = 1 raus“ (CPO-10).
4. **Ehrlichkeit der Versprechen.** Lernkarten ohne „kommt öfter“, GoodNotes-Handschrift unlesbar, PowerPoint nur Text, Gratis-„Übungen“ widersprüchlich, Tutor kennt die KI-Zusammenfassung, nicht das Heft. Texte sofort anpassen (CPO-03, CPO-13).
5. **Doppel-Zielgruppe nicht streichen, sondern über die Klassen-Prüfung verbinden.** Selbstlerner tragen Prüfungen ein und laden die Klasse ein; Lehrkräfte liefern Termin und Stoff. Klassenwelt erst zeigen, wenn es eine Klasse gibt; `/fuer-firmen` und Träger-Sprache entfernen (Abschnitt 6, CPO-16).

## Wo ich anderen Experten widersprechen würde (erwartet)

- **Gegen Design/UX, falls sie die neuen interaktiven Bausteine (Molekül, Welle, Simulationen) als Stärke feiern:** handwerklich ja, strategisch nein. Kein Kaufgrund, keine Messung, ob die KI sie passend einsetzt. Einfrieren.
- **Gegen Lernwissenschaft, falls sie weitere Mechaniken empfiehlt (Interleaving-Modi, mehr Metakognition):** Die Mechaniken sind da (Selbsteinschätzung, Fokus, Fehler-Training); das Problem ist ihre Sichtbarkeit und Überlagerung, nicht ihr Fehlen. Ausnahme: Spaced Repetition für Lernkarten – da stimme ich zu.
- **Gegen Growth, falls Freunde-Programm, Avatar und Gruppen-Pass als Wachstumshebel gelten:** Belohnungen in „Plus-Guthaben“ sind wertlos, solange alle Plus haben und niemand es kaufen kann. Erst Kernablauf messen, dann Viralität.
- **Gegen CEO/Business, falls sie „nur B2B/Schulen“ fordern (wie im letzten Audit beschlossen):** Der Schulkanal ist richtig für Umsatz, aber zu langsam für Lernen über das Produkt. Ein Selbstlerner-Pfad um die eigene Prüfung ist nötig – als Zubringer in die Klasse, nicht als zweites Produkt.
- **Gegen CTO/Technik, falls Schalter als Stärke gelten („alles abschaltbar“):** Schalter sind ein Sicherheitsnetz, kein Produktmanagement. 91 von 94 stehen auf „fertig“ – der Schalter ersetzt die Entscheidung, statt sie zu erzwingen.
- **Gegen alle, die die Arbeitshypothese „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ übernehmen:** Der erste Teil ist Kategorie, der zweite ist nach der Startphase Plus. Der bestehende Hero „Schularbeit am Freitag? Passt.“ ist besser – er braucht nur die richtige Unterzeile.
