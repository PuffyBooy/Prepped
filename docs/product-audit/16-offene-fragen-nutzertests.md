# 16 · Offene Fragen, Dissens und Nutzertests

Teil des Product Audits Prepped, Stand 16.12.2026
Zurück zur [Übersicht](README.md)

## Kurzfassung

- Kein Bericht hat eine echte Nutzerreaktion gesehen. Alle Prioritäten beruhen auf Code, einem Rundgang mit KI-Mock und einer **Simulation** ([08](anhang/08-schueler-simulation.md)). Das ist die größte Lücke des Audits.
- Alex muss **sechs Entscheidungen** treffen, davon eine mit Frist: die Startphase bis **15.1.2027**.
- **13 Punkte** sind zwischen den Fachleuten offen geblieben. Sie stehen unten mit dem, was sie klären würde.
- Vorgeschlagen werden zwei günstige Testformate: ein **5-Sekunden-Test** für den Hero und **moderierte Tests mit 5–8 Schüler:innen (14–18)**. Testpläne, Aufgaben und Erfolgskriterien sind **[Empfehlung]**. Keine Quelle enthält einen fertigen Testplan.
- Unter 14 wird nicht getestet. Für alle unter 18 braucht es eine Elternzustimmung.

---

## 16.1 Offene Fragen an Alex

### Entscheidungen

| # | Frage | Optionen aus den Berichten | Frist | Was fehlt für die Entscheidung | Quelle |
|---|---|---|---|---|---|
| E1 | Wie endet die Startphase am 30.1.2027? | (a) verlängern, (b) Übungsseite und Probeschularbeit bleiben gratis, (c) Bezahlen live. Festgelegt ist nur: kein hartes Ende, kleiner Bezahltest mit Pässen, Mitteilung 12.–14.1. | **15.1.2027** | Kosten je Lernstapel (PA-016), Bezahlen-Schalter für eine Gruppe | Diskussion 3.5, Dissens 8; PA-009 |
| E2 | Welche Preise gehen in den Bezahltest? | Schularbeits-Pass 3,99 €, Matura-Pass 29 € (CEO-07, ausdrücklich Hypothesen) | mit E1 | Zahlungsbereitschaft; Eltern als Zahler | [09](anhang/09-ceo-wettbewerb.md), PA-009 |
| E3 | Startet der Klassenpilot parallel im Jänner (CEO) oder nach der Reparatur des Einzelwegs (Moderator)? | Moderator: nach PA-010, bis Ende April; CEO: CEO-05 parallel im Jänner | Ende Jänner | Messung erfasst Klassen (GRW-10) | Diskussion 7.2, Dissens 1 und 2; PA-039 |
| E4 | Welche Schwellen gelten für den Pilot? | CEO-Vorschlag: ≥ 3 Klassen mit ≥ 40 % an ≥ 3 Lerntagen vor einer Schularbeit; ≥ 50 % bereiten eine zweite Prüfung vor; ≥ 1 Lehrkraft je Pilotschule liest den Schularbeitsplan ein; ≥ 3 % versuchen einen Pass zu kaufen. Alles Hypothesen. | vor Pilotstart | Basiswerte (gibt es nicht) | [09](anhang/09-ceo-wettbewerb.md) Abschnitt 15 B |
| E5 | Welches Modell baut die erste Seite? | ONB: kein Opus für den Erstbau. CEO: erst Kosten messen. LERN: Qualität vor Kosten. | nach PA-016 und PA-023 | Kosten und Eval-Ergebnis | Dissens 12 |
| E6 | Soll die Startseite sagen, dass ein Schüler Prepped gebaut hat? | GRW: für Gleichaltrige ein Vertrauenssignal, für Eltern evtl. ein Risiko [Annahme]. Heute steht es nur auf `/ueber-uns`. | offen | Reaktion von Schüler:innen und Eltern (Test T2) | [05](anhang/05-growth.md) §3 |

### Sachfragen, die nur Alex beantworten kann

| # | Frage | Warum sie wichtig ist | Quelle |
|---|---|---|---|
| F1 | Welches Startphase-Datum ist in Produktion eingestellt? Lokal stand 31.8.2027, live 30.1.2027. | Laut Audit-Regel ist das ein Testartefakt. Trotzdem sollte geprüft werden, ob alle Texte aus einer Quelle kommen (PA-044). | ONB, DES-23, CEO-08 |
| F2 | Welche Fächer bietet Produktion in der Fachauswahl an? Lokal waren es 4. | Entscheidet, wie dringend PA-011 ist. | [02](anhang/02-ux-research.md) §1 |
| F3 | Wie lange dauert ein echter Seitenbau, und was kostet er? | Rundgang lief mit Mock (2–10 s). „ca. 3 Minuten“ ist unbelegt. | [rundgang.md](anhang/rundgang.md) §0, ONB-04, CEO-16 |
| F4 | Wie gut sind echte Ergebnisse aus echten Heftfotos? | Kein Bericht konnte das prüfen. Grundlage für PA-018, PA-023, PA-041. | LERN-20 |
| F5 | Ist Google-Login in Produktion für alle oder nur für Tester an? | Lokal nicht sichtbar. | CEO-12, rundgang §0 |
| F6 | Wer darf rechtlich was: Geschäftsfähigkeit von Alex, Rechtsform, Verträge mit Schulen? | Voraussetzung für Bezahlen und Marktplatz (PA-038). | Diskussion 7.2, CEO 13.3 |
| F7 | Was gilt rechtlich unter 14 genau (Einwilligung, KI-Anbieter in den USA, Messung)? | Die Diskussion nennt das eine **offene Lücke**. Kein Bericht hat das Recht geprüft. | Diskussion 3.3 |
| F8 | Darf der Schulbezug künftig gemessen werden (nur ≥ 14, aggregiert)? | Ohne das bleibt der Klassenpilot unsichtbar (GRW-10). GRW schlägt eine aggregierte Tagestabelle vor, mit Rechtsprüfung. | [05](anhang/05-growth.md) §10.3 |
| F9 | In welchen Wochen hat Alex selbst Schularbeiten oder Matura? | Release-Stopps gehören in diese Wochen. | CEO 13.3, Diskussion 7.2 |
| F10 | Gibt es echte Heftfotos (mit Erlaubnis), die für Evals und die Startseite verwendet werden dürfen? | Voraussetzung für PA-023 und PA-041. | LERN-20, LP-04 |

---

## 16.2 Offener Dissens

Aus Runde 6 der [Expertendiskussion](anhang/expertendiskussion.md). Die Spalte „Was es klären würde“ ist **[Empfehlung]**.

| # | Streitpunkt | Positionen | Stand | Was es klären würde |
|---|---|---|---|---|
| 1 | Klasse oder Einzelweg als Standard | CEO: Klasse zuerst. UX, SCH, GRW: Einzelaktivierung zuerst. | Moderator legt nur die Reihenfolge fest | Pilot mit festen Schwellen (E4) |
| 2 | Priorität von CEO-05 (Klasse ohne Lehrkraft) | CEO: P1. CPO, GRW: erst wenn die Messung Klassen erfasst. | ungeklärt | F8, PA-010 |
| 3 | Lernkarten-Wiederholung P0 oder P1 | LERN: P0. Moderator: P1, der Text bleibt P0. | P1 (PA-019) | Wiederkehr-Daten nach PA-010 |
| 4 | Evals als P0 | LERN: P0. Moderator: P1, aber Voraussetzung für D. | P1 (PA-023) | – |
| 5 | Variante B ohne Konto | SCH: P1. ONB, Moderator: vorerst nicht. | zurückgestellt (PA-084) | Moderierte Tests (Szenario A), Daten aus PA-018 |
| 6 | UX-Note 5,0 oder 4,5 | siehe Runde 5 | offen | nicht nötig für Entscheidungen |
| 7 | Neue Markenlinie (Füllerblau) | DES: P2 bis P1. Moderator: nach dem Pilot. CEO: kein Rebrand. | nach dem Pilot | Test zu Designwirkung (16.4, Frage D) |
| 8 | Startphase verlängern oder Funktionen gratis lassen | CPO: beides möglich. CEO: Bezahltest jetzt. GRW: kein hartes Ende, Preis bis 15.1. | Alex entscheidet (E1) | Kostendaten |
| 9 | Hero-Wort „Passt.“ oder „Fang heute an.“ | TXT will testen. Mehrheit: behalten. | behalten, Test erst mit Messung | 5-Sekunden-Test T1, A/B-Test A3 |
| 10 | Fokus Lernfächer oder Mathe | CEO: Lernfächer halten, Mathe zieht. Kein anderer Bericht hat das geprüft. | Annahme des CEO | Fachverteilung echter Uploads nach PA-010 |
| 11 | Tutor-Ton „Kein Schummeln“ | SCH-20: spricht Eltern an. Niemand verteidigt den Text, aber Eltern zahlen. | offen (PA-082) | T2 mit Schüler:innen und Eltern |
| 12 | Modell für den Erstbau | ONB, CEO, LERN uneinig | ohne Messung nicht entscheidbar (E5) | PA-016, PA-023 |
| 13 | Zweiter Versuch vor der Lösung (LERN-11) | LERN: wichtig. Moderator: P2 wegen Eingriffstiefe. | P2 (PA-047) | Moderierte Tests, Aufgabe 4 |

Weitere Gegenstimmen aus Runde 7: SCH hält auch Variante D für schwächer als B, weil ein Konto vor dem ersten Foto nötig ist. LERN will „Bis zur Schularbeit sitzt's“ erst nach PA-019 und PA-021 auf der Website. DES will die Barrierefreiheit (PA-036) nicht in „später“ verschieben.

---

## 16.3 5-Sekunden-Test für den Hero

**[Empfehlung]** Ein schneller Test, der ohne Messinfrastruktur auskommt. Er ersetzt keinen A/B-Test (A3 in [Kapitel 17](17-kpis-tracking-ab-tests.md)), zeigt aber vor dem Umbau, ob der Hero verstanden wird.

**Ziel.** Prüfen, ob Schüler:innen nach 5 Sekunden wissen, **was** Prepped tut, **für wen** es ist und **was der erste Schritt** ist.

**Material.** Screenshots des Handy-Heros (ohne Cookie-Banner, sonst wird der Banner getestet), jeweils einzeln:

| Variante | Inhalt | Quelle |
|---|---|---|
| H0 | heutiger Hero | `start-handy-fold.png` ohne Banner |
| H1 | Headline bleibt, neue Unterzeile mit Termin vor Stoff, ein CTA | [Kapitel 13](13-landingpage-konzepte.md), Empfehlung |
| H2 | optional: „Fang heute an.“ statt „Passt.“ (Dissens 9) | TXT |

**Teilnehmende.** 15–20 Personen zwischen 14 und 18 je Variante, jede Person sieht nur eine Variante. Unter 18 nur mit Elternzustimmung (16.5). Kleine Zahlen: Ergebnisse sind Tendenzen.

**Ablauf.** 5 Sekunden zeigen, dann ausblenden. Danach diese Fragen, offen beantwortet:
1. Was kann man mit dieser App machen?
2. Für wen ist sie?
3. Was würdest du als Erstes tippen?
4. Kostet das etwas?
5. Was ist anders als bei ChatGPT oder einer anderen Lern-App? (optional)

**Auswertung und Erfolgskriterien [Empfehlung, keine Basiswerte vorhanden].**

| Frage | Gilt als verstanden, wenn … | Ziel für den neuen Hero |
|---|---|---|
| 1 | „Heft/Stoff fotografieren → Lernstoff/Übungen“ **oder** „für die Schularbeit lernen“ genannt wird | Mehrheit der Antworten |
| 2 | Schüler:innen genannt werden (nicht nur Schulen oder Lehrkräfte) | Mehrheit der Antworten |
| 3 | der Haupt-CTA genannt wird | deutlich häufiger als bei H0 |
| 4 | „gratis/kostenlos“ ohne falsche Annahmen genannt wird | – |
| 5 | Termin, eigener Stoff oder Klasse genannt wird | Hinweis auf Differenzierung |

Die Zielwerte sind bewusst nicht als Prozent festgelegt. Bei 15–20 Personen lassen sich nur deutliche Unterschiede erkennen.

---

## 16.4 Moderierte Tests mit 5–8 Schüler:innen (14–18)

**[Empfehlung]** Ein Testtag pro Runde, jede Sitzung 30–40 Minuten, am eigenen Handy der Teilnehmenden. Zwei Runden: Runde 1 **nach Phase 1** (P0-Reparaturen, Ende Dezember oder Anfang Jänner nach den Ferien), Runde 2 **nach Phase 3** (Ende Jänner), um zu sehen, ob die Änderungen wirken.

### Teilnehmende

| Merkmal | Verteilung (bei 6–8 Personen) |
|---|---|
| Alter | 14–15 und 16–18 jeweils vertreten; mindestens eine Person vor der Matura |
| Schulform | AHS und BHS/BMHS gemischt |
| Fächer | nicht nur Mathe: mindestens ein Lernfach (Geschichte, Biologie, Geografie) – dazu Dissens 10 |
| Vorerfahrung | mindestens 2 nutzen ChatGPT oder eine Lern-App zum Lernen; mindestens 2 lernen nur aus dem Heft |
| Klasse | mindestens 1 ohne Lehrkraft, die Prepped nutzt (Einzelweg) |
| Prepped | noch nie benutzt |
| Material | bringen ein **echtes Heft oder Arbeitsblatt** für eine kommende Prüfung mit |

**Keine Teilnehmenden unter 14** (keine B2C-Zielgruppe laut Diskussion, rechtlich offen, F7).

### Rahmen

- Moderation durch eine Person, die nicht Alex ist, wenn möglich. Sonst neutrale Fragen nach Leitfaden.
- „Laut denken“; keine Hilfe, solange niemand feststeckt. Steckt jemand länger als 2 Minuten fest, wird geholfen und das notiert.
- Bildschirmaufnahme nur mit Einwilligung (16.5). Keine Aufnahme von Gesichtern nötig.
- Testkonten mit Wegwerf-Adressen bereitstellen, damit keine privaten Daten in Prepped landen. Echte Heftfotos nur mit Einverständnis, danach löschen.
- Echte KI muss laufen. Ein Mock würde genau das verfälschen, was nie geprüft wurde (Inhaltsqualität, Wartezeit).

### Szenarien und Aufgaben

| # | Szenario (vorgelesen) | Aufgabe | Beobachten | Erfolgskriterium [Empfehlung] |
|---|---|---|---|---|
| 1 | „Du hast am Freitag eine Schularbeit. Eine Freundin hat dir diesen Link geschickt.“ | Startseite ansehen, sagen, was Prepped ist, und sich registrieren | Wird der Hero verstanden? Wo zögern sie in der Registrierung? Google oder E-Mail? Wird der Statistik-Hinweis verstanden? | Registrierung ohne Hilfe; Erklärung in eigenen Worten nennt Stoff oder Prüfung |
| 2 | „Mach aus deinem Heft etwas, womit du für Freitag lernen kannst.“ | Mit eigenem Heftfoto die erste Lernseite bauen | KI-Einwilligung verstanden? Fach vorhanden? Wartezeit: was tun sie? Finden sie das Ergebnis? | Erste Seite ohne Hilfe gebaut; KI-Einwilligung in eigenen Worten erklärbar; Zeit notiert (gemessen) |
| 3 | „Schau dir an, was rausgekommen ist.“ | Lernseite öffnen und beurteilen | Erkennen sie ihren Stoff? Finden sie Fehler oder Lücken? Vertrauen sie dem Inhalt? | Teilnehmende sagen selbst, ob es ihr Stoff ist; jeder gefundene Inhaltsfehler wird notiert (Input für PA-023) |
| 4 | „Probier, ob du das schon kannst.“ | Erste Frage oder Lernkarten beantworten | Erster Abrufversuch; was passiert bei einer falschen Antwort? Lösung zu früh? (Dissens 13) | Erster eigener Abrufversuch ohne Hilfe |
| 5 | „Trag die Schularbeit ein, damit Prepped dich erinnert.“ | Prüfung mit Datum und Fach eintragen | Fach-Auswahl, Datumsformat, Verständnis der Erinnerung | Prüfung im richtigen Fach mit richtigem Datum |
| 6 | „Es ist Mittwochabend. Was würdest du jetzt in Prepped tun?“ | Von Heute aus den nächsten Schritt finden | Ist klar, was zu tun ist? Was wird ignoriert? | Nächster Schritt in < 30 s gefunden (gemessen) |
| 7 | „Deine Klasse schreibt dieselbe Schularbeit.“ | Stoff mit anderen teilen oder einer Klasse beitreten | Wird Teilen gefunden? Interesse an Klasse oder abschreckend? (Dissens 1) | Nur beobachten, kein Erfolgskriterium |
| 8 | „Stell dir vor, die Gratis-Zeit ist vorbei.“ | Preise und Plan ansehen | Verständnis Gratis vs. Plus, Pass vs. Abo, wer zahlt (Eltern?) | Teilnehmende können sagen, was gratis bleibt |

Für Runde 2 kommen dazu: Blitz-Check (falls gebaut, PA-018) und Lernkarten mit „Nochmal / Kann ich“ (PA-019).

### Abschlussfragen

1. Würdest du Prepped vor der nächsten Schularbeit wieder öffnen? Warum (nicht)?
2. Was hättest du stattdessen gemacht (Heft, ChatGPT, andere App)?
3. Was war verwirrend?
4. Würdest du das einer Freundin schicken?
5. Wer würde bei dir für so etwas zahlen, und wie viel wäre es dir vor einer Schularbeit wert? (nur als Gesprächsanlass, nicht als Preisbeleg)
6. Was sagst du zur Optik? (zu Dissens 7, DES: Jüngere mögen das Spielerische, Ältere eher Ruhe – [Annahme])

### Auswertung

- Pro Aufgabe: geschafft ohne Hilfe / mit Hilfe / nicht geschafft, Zeit, Zitate.
- Probleme nach Häufigkeit (wie viele von n) und Schwere. Bei 5–8 Personen keine Prozentangaben.
- Jedes Problem einer PA-Nummer zuordnen oder neu anlegen.
- Abweichungen zur Simulation in [08](anhang/08-schueler-simulation.md) ausdrücklich festhalten. Die Simulation ist kein Ersatz.

### Gesamtkriterien für Runde 1 [Empfehlung]

| Kriterium | Ziel |
|---|---|
| Erste eigene Lernseite ohne Hilfe gebaut | die große Mehrheit (z. B. 6 von 8) |
| KI-Einwilligung ohne Umweg erteilt | alle |
| Kein Fall „Fach gibt es nicht“ | alle |
| Erster Abrufversuch aus eigenem Stoff | die große Mehrheit |
| Ergebnis-Inhalt als „mein Stoff“ erkannt | Mehrheit; jede Abweichung ist ein Fall für PA-023 |

---

## 16.5 Einwilligung und Schutz der Teilnehmenden

**[Empfehlung, keine Rechtsberatung]** Kein Bericht hat das Recht geprüft (Diskussion 3.3). Die folgenden Punkte sind ein vorsichtiger Mindeststandard, keine Rechtsauskunft.

| Punkt | Vorgehen |
|---|---|
| Alter | Nur 14–18. Unter 14 nicht testen. |
| Elternzustimmung | Für alle unter 18 schriftliche Zustimmung eines Elternteils, zusätzlich die Zustimmung der Jugendlichen selbst. |
| Information | Kurzer Zettel in Sie-Form für Eltern, in Du-Form für Jugendliche: Zweck, Dauer, was aufgezeichnet wird, wer es sieht, wann es gelöscht wird, freiwillig, jederzeit abbrechbar. |
| Daten | Testkonten mit Wegwerf-Adressen; Heftfotos und Aufnahmen nach der Auswertung löschen; Zitate ohne Namen. |
| KI | Heftfotos gehen an einen KI-Anbieter (Anthropic, USA, laut SCH-01-Text). Das muss in der Information stehen. |
| Schule | Werden Tests in einer Schule gemacht, vorher die Schulleitung fragen. |
| Abgeltung | Kleine, gleiche Anerkennung für alle (z. B. Gutschein), unabhängig vom Verhalten im Test. |
| Prüfung | Die Vorlage vor dem ersten Test rechtlich prüfen lassen (F6, F7). |

---

## 16.6 Nicht geprüfte Bereiche

Was das Audit **nicht** beurteilen konnte. Jede Aussage dazu in den Kapiteln ist eine Annahme.

| Bereich | Warum nicht geprüft | Quelle | Wie prüfen |
|---|---|---|---|
| Echte KI-Qualität der Lernseiten, Übungen, Probeschularbeit | Rundgang mit Mock; Inhalte passten nicht zum Upload | rundgang §0, UX §1, DES §9 | PA-023 Evals; Test-Aufgabe 3 |
| Echte Bau- und Wartezeit | Mock-Zeiten 2–10 s, localhost ohne Mobilfunk | rundgang §0 | Messung `bau_fertig{sekunden}` (Kapitel 17); Test-Aufgabe 2 |
| Echte Nutzerreaktionen, Conversion, Wiederkehr | keine Nutzungsdaten, kein Nutzertest | alle Berichte | PA-010, Tests 16.3/16.4 |
| Google- und Apple-Login | keine Anbieter konfiguriert | rundgang §0 | F5, manueller Test in Produktion |
| Eltern-Bestätigung durch echte Eltern | nicht durchgeklickt | rundgang §0 | manueller Test |
| Bezahlung | Bezahlen ist aus | rundgang §0, CEO-07 | nach E1 mit Testgruppe |
| Push, Offline, App-Installation | nicht getestet | rundgang §0 | manueller Test |
| Lehrkraft-Sicht | nur Schülerrolle geprüft | rundgang §0, UX §1 | eigener Rundgang Lehrkraft vor dem Pilot |
| HEIC- und Word-Uploads | nicht getestet | rundgang §0 | manueller Test mit iPhone-Fotos |
| Vorprüfung „abgelehnt“ | Mock lehnt nie ab | rundgang §0 | Testfall mit echter KI |
| Fachauswahl in Produktion | lokale Testdaten | UX §1 | F2 |
| Dunkelmodus | keine Screenshots | DES §9 | Screenshots nachholen |
| Animationen | nur statische Bilder | DES §9 | manuell |
| Wirkung des Designs auf 12- bis 18-Jährige | kein Test | DES §9 | Test-Abschlussfrage 6 |
| Rechtslage unter 14, KI-Anbieter, Messung von Schulkonten | kein Bericht hat das Recht geprüft | Diskussion 3.3, GRW §10.3 | rechtliche Beratung (F7, F8) |
| Wettbewerber Knowunity in Österreich im Detail | nicht geprüft | CEO | eigene Recherche |
| Lernfächer vs. Mathe als Zugpferd | nur CEO-Annahme | Dissens 10 | Fachverteilung nach PA-010 |
| Produktionswerte (Startphase-Datum, Schalter) | nur lokale Instanz | rundgang §0 | F1 |
