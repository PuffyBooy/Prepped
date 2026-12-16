# 02 · Gesamtbewertung

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

---

Grundlage sind die neun Fachberichte im [Anhang](anhang/) und die moderierte [Expertendiskussion](anhang/expertendiskussion.md), Runde 5. Sie ist für Noten und Gewichte maßgeblich. Alle Noten sind **Code-, Rundgang- und Mock-Noten**. Kein Bericht hat eine echte KI-Ausgabe oder einen echten Nutzer gesehen.

## 2.1 Scorecard

| Dimension | Fachnote | Konsolidiert | Gewicht | Beitrag | 4.12. (vergleichbar) | Trend |
|---|---|---|---|---|---|---|
| Produkt | CPO 4,0 | **4,0** | 20 % | 0,80 | 3,5 | ↑ +0,5 |
| Wettbewerbsposition | keine | **3,5** (Moderator) | 20 % | 0,70 | 4,0 (Strategie) | ↓ −0,5 |
| Onboarding | keine | **3,5** (Moderator) | 15 % | 0,525 | – (neu) | – |
| Lernwirkung | LERN 5,5 | **5,5** | 15 % | 0,825 | 5,0 | ↑ +0,5 |
| UX | UX 5,0 | **4,5** (Dissens) | 10 % | 0,45 | 5,0 | → / ↓ |
| Conversion | keine | **4,0** (Moderator) | 10 % | 0,40 | 4,0 (Wachstum) | → |
| Design | DES 5,5 | **5,5** | 5 % | 0,275 | 6,0 | ↓ −0,5 |
| Texte | keine | **5,5** (Moderator) | 5 % | 0,275 | – (neu) | – |
| **Gesamt** | | | 100 % | **4,25 → 4,3 / 10** | 4,69 (andere Basis) | |

Ungewichtet sind es 4,5/10. Die Schüler-Simulation gibt die Schulnote **3 (Befriedigend), Tendenz 4**. Sie wird nicht umgerechnet, weil sie eine Simulation ist. Ihr Maßstab ist ChatGPT ([SCH](anhang/08-schueler-simulation.md)).

## 2.2 Noten je Dimension mit Begründung

**Produkt: 4,0.** [Beobachtung] Prüfung, Fehlerheft und Erinnerungen sind besser verbunden als am 4.12. Die Sackgasse für Selbstlernende ist geschlossen (`lib/selbst-bauen.ts`). Dagegen stehen 94 statt 45 Schalter, 30 Menüziele und 12 Module auf „Heute“. Nach dem 30.1.2027 sind zwei von drei Teilen der Arbeitshypothese (Übungen, Prüfungsvorbereitung) Plus, und Plus ist nicht kaufbar ([CPO §1–3](anhang/01-cpo.md)).

**Wettbewerbsposition: 3,5.** [Beobachtung] Prepped hat keinen Funktions-USP. Knowunity wirbt mit Upload, Lernplan zum Prüfungsdatum und KI-Probeklausuren, Gemini Study Notebooks ist seit 10/2026 im EWR über Schulkonten gratis. Der Marktplatz Lernapps 2026/27 ist verpasst. Es gibt keine Zahlungsdaten. Ein Burggraben (Klasse × Termin × Lehrkraft-Stoff × AT-Format) ist **angelegt, aber nicht vorhanden** ([CEO §10](anhang/09-ceo-wettbewerb.md)). CEO: „Mehr gibt es erst, wenn eine Klasse belegt gemeinsam lernt.“

**Onboarding: 3,5.** [Beobachtung/geschätzt] Bis zur ersten beantworteten Frage braucht es 29 Klicks [gemessen], ohne den Einwilligungsumweg 19. Das Willkommensfenster verspricht „ca. 3 Minuten“, die Time to First Success liegt real bei 7–13 Minuten [geschätzt] und ist nicht garantiert, weil die Stoff-Vorlage kein Quiz verlangt (ONB-04/06). Dazu kommen ein P0-Fehler beim ersten Upload und drei parallele Onboarding-Systeme (ONB-18) ([ONB](anhang/03-onboarding.md)).

**Lernwirkung: 5,5.** [Beobachtung] Die Fehlerheft-Schleife (Leitner 1/3/7/14, „Warum falsch?“, Revanche) ist besser als bei den meisten KI-Lernwerkzeugen. Gegen die Note sprechen: Lernkarten ohne Wiederholung, obwohl sie beworben wird (`BloeckeAnzeige.tsx:286–340`), Übungen aus der KI-Zusammenfassung statt aus dem Original, keine unabhängige Lösungsprüfung, keine Evals und ein Bereit-Wert, der Anschauen belohnt (LERN-01/05/06/07/20). Alles nur am Mock geprüft ([LERN](anhang/07-lernpsychologie.md)).

**UX: 4,5 (Fachnote 5,0).** [Beobachtung] Über 62 Seiten liegt die Website bei 5,9 und die App bei 5,3. Am schwächsten sind USP-Vermittlung (4,2) und Aktivierung (4,3). Die zehn schwächsten Stellen liegen fast alle im ersten Tag ([UX §3](anhang/02-ux-research.md)). Der Moderator senkt auf 4,5, weil der Kernweg für alle blockiert ist. **Dissens:** UX bleibt bei 5,0, weil der Fehler sonst doppelt zählt (UX und Onboarding). Mit 5,0 ergäbe sich gewichtet 4,30, also ebenfalls 4,3.

**Conversion: 4,0.** [Beobachtung] Die Messbasis ist besser (PostHog EU, Trichter, UTM, neun Ereignisse), aber genau die Aktivierung (`app/erste-seite`) sendet keine Ereignisse (GRW-04). Ein Schulbezug beendet die Messung (GRW-10). Der Cookie-Hinweis verdeckt den CTA, es gibt keinen Preis, und die Demo führt auf 404. GRW: „4,0 ist gnädig. Die Note bewertet Voraussetzungen, nicht das Ergebnis.“ ([GRW](anhang/05-growth.md))

**Design: 5,5.** [Beobachtung] Website und App haben zwei Designsprachen (Primärknopf lime gegen schwarz). Im Code stehen 45 Schriftgrößen und 140 Hex-Werte. Nach dem Bau fehlt ein Ergebnis-Screen. Der Fokusring liegt seit dem 4.12. bei 1,48:1 (DES-01/04/07/19) ([DES](anhang/04-design.md)).

**Texte: 5,5.** [Beobachtung] Die Website ist stark und österreichisch: 0 Treffer für KI-Marketingfloskeln, keine Germanismen. Die App dagegen hat Begriffschaos (Stapel, Lernstapel, Stoff, Material, vier Namen für den Probetest), 196 problematische Stellen und zwei P0 (UXW-01/02) ([TXT](anhang/06-ux-writing.md)).

## 2.3 Gewichtung und Rechnung

| Dimension | Note × Gewicht |
|---|---|
| Produkt | 4,0 × 0,20 = 0,80 |
| Wettbewerbsposition | 3,5 × 0,20 = 0,70 |
| Onboarding | 3,5 × 0,15 = 0,525 |
| Lernwirkung | 5,5 × 0,15 = 0,825 |
| UX | 4,5 × 0,10 = 0,45 |
| Conversion | 4,0 × 0,10 = 0,40 |
| Design | 5,5 × 0,05 = 0,275 |
| Texte | 5,5 × 0,05 = 0,275 |
| **Summe** | **4,25 → 4,3** |

**Begründung der Gewichte** (Moderator, offen begründet): Produkt und Wettbewerbsposition entscheiden, ob Prepped einen Existenzgrund hat (je 20 %). Onboarding und Lernwirkung entscheiden, ob ein Schüler bleibt und ob es ihm nützt (je 15 %). UX und Conversion zählen je 10 %. Design und Texte wirken über die anderen Dimensionen und würden sonst doppelt gezählt (je 5 %).

## 2.4 Vergleich mit dem Audit vom 4.12.2026

| | 4.12.2026 | 16.12.2026 |
|---|---|---|
| Gesamtnote | 4,69 (14 Fachbereiche, inkl. Technik-Cluster 5,07) | 4,3 (8 Dimensionen, ohne Technik) |
| Mittel der 6 vergleichbaren Dimensionen | **4,58** | **4,50** |
| Feature-Schalter | 45 | 94 |
| Klicks bis zur ersten Frage | ≈ 25 | 29 (19 ohne Umweg) |

[Beobachtung] **Die beiden Gesamtnoten sind nicht direkt vergleichbar.** Am 4.12. lagen Architektur, QA, Sicherheit, KI-Engineering und Performance tendenziell höher. Diesmal fehlen sie, dafür sind Onboarding und Texte dazugekommen. Vergleichbar sind sechs Dimensionen: Produkt und Lernwirkung je +0,5, Design und Position je −0,5, Conversion gleich, UX 0 oder −0,5.

**Fazit:** In zwölf Tagen mit 49 neuen Schaltern hat sich die Produktqualität insgesamt nicht verbessert. Die Verbesserungen kamen aus Reparaturen (Selbst-Bauen, Eltern-OK für alle, Fehlerdidaktik), nicht aus neuen Funktionen.

## 2.5 Potenzial: Kann Prepped die führende Lernplattform im DACH-Raum werden?

**In der heutigen Form: nein.** [Bewertung, CPO §0, CEO §9/§13] Nicht weil zu wenig gebaut ist, sondern weil zu viel gebaut ist, ohne dass das Kernversprechen belastbar und messbar eingelöst wird.

**Für den ganzen DACH-Raum: auf absehbare Zeit auch nicht realistisch.** Die einzigen belegten Unterschiede sind österreichisch: Schularbeit, LBVO-Notenschlüssel, SRDP-Formate, Marktplatz Lernapps, Altersgrenze 14 nach DSG. In Deutschland würden sie wegfallen, und dort sitzen Knowunity, StudySmarter und simpleclub mit Reichweite und nativen Apps. Eine Expansion nach Deutschland steht ausdrücklich auf der Liste „vorerst nicht“ ([Diskussion 4.7](anhang/expertendiskussion.md)). Ein Ein-Personen-Team mit einem Gründer, der selbst zur Schule geht, kann nicht gleichzeitig gegen Google, Knowunity und Verlage antreten.

**Realistisch ist Marktführerschaft in einer Nische, die für ein kleines Team groß genug ist:** *die Schularbeits-App der österreichischen Oberstufen-Klasse.* Oben rechts auf der Positionierungskarte, also Inhalt aus dem eigenen Unterricht plus österreichische Schulklasse, ist der Platz leer ([CEO §8](anhang/09-ceo-wettbewerb.md)).

**Bedingungen** (alle müssen erfüllt sein, sonst bleibt es eine Behauptung):

| # | Bedingung | Prüfbar an | Quelle |
|---|---|---|---|
| 1 | Der Kernweg funktioniert für Neue: P0-1 bis P0-7 erledigt | Klicks und Zeit bis zur ersten Frage, Upload-Fehlerquote | Diskussion 4.1 |
| 2 | Aktivierung wird gemessen, auch mit Schulbezug | Funnel-Ereignisse live, `hatSchulbezug` beendet die Messung nicht | P0-10, GRW-10 |
| 3 | Eine Klasse lernt belegt gemeinsam | Pilot-Schwellen: ≥ 3 Klassen, ≥ 40 % lernen an ≥ 3 Tagen vor einer Schularbeit; ≥ 50 % bereiten eine zweite Prüfung vor; ≥ 1 Lehrkraft je Pilotschule liest den Schularbeitsplan selbst ein [Hypothesen-Schwellen] | CEO §15 B |
| 4 | Es gibt ein echtes Preissignal | ≥ 3 % der Aktiven versuchen, einen Pass zu kaufen [Hypothese] | CEO-07, P0-9 |
| 5 | Der Lernkern hält, was er verspricht | Lernkarten-Wiederholung live, Eval-Stichprobe mit echten Heftfotos, ehrlicher Bereit-Wert | LERN-01/05/20 |
| 6 | Es gibt einen Kanal mit Geld | Rechtsform geklärt, Einreichung zur OeAD-Qualitätsprüfung für 2027/28 | CEO-09 |
| 7 | Der Fokus hält | Feature-Freeze „1 neu = 1 raus“, „Lernen“ mit ≤ 5 Einträgen | CPO-10, P1-17 |

Werden die Pilot-Schwellen bis Ende April 2027 klar verfehlt, empfiehlt CEO den Wechsel auf Option C (reines Lehrkraft-Werkzeug für Schulen). Siehe [Kapitel 10](10-wettbewerbsanalyse.md).
