# 04 · Die zehn größten Stärken

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

---

**Auswahlregel:** Hier steht nur, was im Code, im Rundgang oder in einer Quelle **belegt** ist und was mindestens ein Fachbericht ausdrücklich als Stärke nennt. Die Grundlage ist die Liste „Unbedingt behalten“ der [Expertendiskussion, Runde 4.5](anhang/expertendiskussion.md). Jede Stärke hat eine Einschränkung, und die steht dabei. Die KI-Qualität ist bei keiner Stärke beobachtet (Mock).

## 4.1 Übersicht

| # | Stärke | Beleg | Wer nennt sie | Einschränkung |
|---|---|---|---|---|
| 1 | **Die Prüfung als Objekt.** Prüfung mit Fach, Datum, Themen und dem Notenschlüssel der Lehrkraft. Daran hängen Checkliste, Lernplan bis zum Vortag, Bereit-Wert, Probeschularbeit und Erinnerungen 7/3/1. | `lib/db/schema.ts:374–397`; `s2-13-pruefung-detail.png`, `s2-19-pruefung-mit-themen.png`; UX bewertet Prüfungen-Detail als „echtes Highlight“ | CPO, CEO, UX, Wettbewerbsrecherche §6.1 | Liegt verteilt auf vier Menüpunkte. Erinnerungen gibt es nur für Kurs-Prüfungen (GRW-03). Die Checkliste speichert nur lokal. |
| 2 | **Die Hero-Frage und der Ton der Website.** „Schularbeit am Freitag? Passt.“ ist konkret, schülernah und österreichisch. In den Website-Texten gibt es 0 Treffer für KI-Marketingfloskeln und keine Germanismen. | `texte-web/start.txt`; [TXT §0, §3.2](anhang/06-ux-writing.md); 4.12.: Teilnote Marke 8,5 | CPO, CEO („bester Satz im Markt“), TXT, SCH (Simulation: „fühlt sich verstanden“), UX | „Passt.“ verspricht ein Ergebnis ohne Mechanismus. Die Subline beschreibt nur die Kategorie. Die App-Texte sind deutlich schwächer. |
| 3 | **Die Fehlerdidaktik.** Fehlerheft mit Leitner-Stufen 1/3/7/14 Tage, „Warum falsch?“ ohne Lösung, Fehlerarten, Kurz-Revanche mit neuen Zahlen, „Erklär's mir zurück“, Selbsteinschätzung | `lib/fehler-training.ts:37–67`; `s5-06-fehlerheft.png`, `s6-12-fehlerheft-nach-woche.png`; UX-Wert Fehlerheft 7,0 | LERN („echter Fortschritt seit 4.12.“), CEO, GRW (Rückkehr-Anker), CPO | Es gibt ein Schlupfloch (LERN-04), und vor der Lösung fehlt ein zweiter Versuch (LERN-11). Das Wiederholungsprinzip gilt nicht für Lernkarten. |
| 4 | **Österreichische Prüfungslogik.** SRDP-Formelsammlung und -Schreibweise in allen KI-Prompts, Probe-Matura mit offizieller Dauer (270 min AHS Mathe) und den Kompetenzbereichen AG/FA/AN/WS, Probeschularbeit mit Note 1–5, Notenrechner mit LBVO-Hinweis | `lib/formelsammlung.ts:61`, `lib/tutor.ts:180`; `docs/funktionen.md:366–380`; `s5-04-probe-matura.png`; `texte-web/notenrechner.txt` | CEO §5.2, CPO §5.1, Wettbewerbsrecherche §6.3 | Probeschularbeit und Probe-Matura sind Plus. Die Probeschularbeit simuliert eine Ankreuzprüfung (LERN-10). Studyly und mathago haben das für Mathe auch. |
| 5 | **Termin und Stoff kommen von der Lehrkraft in die Klasse.** Die Lehrkraft liest den Schularbeitsplan per Foto ein, und die ganze Klasse hat die Termine. Lehrkraft-Freigabe: „Die KI macht den Entwurf, du entscheidest.“ | Schalter `termine` (`lib/schalter.ts:597–600`); `texte-web/fuer-schulen.txt`; Matrix [CEO §3](anhang/09-ceo-wettbewerb.md): als einziges Produkt ✔ | CEO, Wettbewerbsrecherche §5 („in keinem Produkt belegt“) | Die Lehrkraft-Sicht wurde im Rundgang **nicht** geprüft. Es gibt keinen belegten Lehrkraft-Piloten. Ohne Klasse bleibt es wirkungslos. |
| 6 | **Selbst-Bauen ohne Freigabe.** Schüler:innen laden hoch, und die KI baut sofort Lernseiten. Formate: Foto inkl. HEIC, PDF (große Dateien werden im Hintergrund zerlegt), Word, Text | `lib/selbst-bauen.ts:20–31`; `lib/material.ts:35–41`, `lib/heic.ts`, `lib/pdf-grenzen.ts:9`; `s1-21-lernseite-aus-heft.png` | CPO („Verbesserung, die zählt“), UX §10 | Das ist Table Stakes, kein USP. GoodNotes-Handschrift und PowerPoint-Bilder werden nicht gelesen. Der Prompt richtet sich an die Lehrkraft (CPO-12). |
| 7 | **Willkommensfenster und Assistent „Deine erste Seite“.** Eine Frage, eine klare Empfehlung. Der Schritt „Lernst du für etwas Bestimmtes?“ fragt das Datum ab. | UX-Werte: Assistent Schritt 3–5 **7,6**, Willkommensfenster **7,4** (die besten der App); `s1-09…`, `s1-17/18-erste-seite-wofuer…png` | UX („vorbildlich“), ONB, SCH (Simulation, positiv) | Bricht in Schritt 2 an der Einwilligung (Problem 1). „ca. 3 Minuten“ ist nicht haltbar. |
| 8 | **Kinderschutz und Vertrauen.** Elternzustimmung unter 14 per Mail für alle (Link 14 Tage gültig, Widerruf, KI bis dahin gesperrt), Server in der EU, keine Werbung, kein Datenverkauf, der KI-Anbieter ist genannt | `lib/schalter.ts:94–97`; `s1-30…s1-36` (Unter-14-Weg); `texte-web/fuer-eltern.txt`; Rundgang §2.2 | CEO §5.4, Diskussion 4.5 | Überzeugt Schulen und Eltern, nicht Jugendliche. KI-Anfragen gehen in die USA (offengelegt). Unter 14 ist der Kern ohne Eltern-OK leer, und `/erste-seite` liefert 404. |
| 9 | **Klassen-Bausteine.** Gruppen-Pass (Plus für alle ab 10 bestätigten Mitgliedern), anonymer Klassen-Puls ab 5 Personen, Prüfungskalender in Gruppen, mit der Klasse teilen | `lib/gruppen-pass.ts:17`; `lib/schalter.ts:420–422`; Schalter `klasse_teilen` | GRW (Rückkehr- und Viral-Baustein), CEO (Moat „Netzwerk Klasse“ Potenzial 3) | Teilen geht erst, „sobald du in einer Klasse bist“, und Klassen entstehen nur über Schule oder Lehrkraft (CEO-05). Ein Netzwerkeffekt ist nicht belegt. |
| 10 | **Die Messbasis.** PostHog in der EU, nur mit Zustimmung und nie unter 14, Trichter, UTM, neun Ereignisse. Der Notenrechner ist ein öffentlicher SEO-Einstieg ohne Konto. | [GRW](anhang/05-growth.md); `lib/nutzung.ts`; `texte-web/notenrechner.txt` | GRW („besser als am 4.12.“), CEO (Notenrechner KEEP) | Die Aktivierung ist ungemessen (GRW-04), und ein Schulbezug beendet die Messung (GRW-10). Der Notenrechner hat keine Brücke ins Produkt (UX). |

## 4.2 Wie Prepped die Stärken stärker nutzt

| # | Stärke | [Empfehlung] So wird mehr daraus | Quelle |
|---|---|---|---|
| 1 | Prüfung als Objekt | Die Prüfungsseite wird die Zentrale mit **einem** Plan statt drei Planern. Ein eigener Menüpunkt „Prüfungen“ kommt an Position 2. Neue bekommen genau eine Frage: „Wann ist deine nächste Schularbeit?“ Erinnerungen auch für eigene Prüfungen, Rückblick „Wie ist's gelaufen?“ nach dem Termin | CPO-05/08, P1-15, P0-8, CEO-06 |
| 2 | Hero-Frage und Ton | Die Frage bleibt, die Unterzeile stellt den Termin vor den Stoff ([Kapitel 5](05-positionierung-usp.md)). Den Website-Ton in die App bringen: Glossar G1–G33, Fehlertexte nach dem Drei-Teile-Muster | P1-21, P1-22, UXW-05 |
| 3 | Fehlerdidaktik | Auf der Startseite als **den** wahren „kommt wieder“-Satz zeigen: „Was du falsch hattest, kommt nach 1, 3, 7 und 14 Tagen wieder.“ Dasselbe Muster auf Lernkarten übertragen | LP-Konzept Abschnitt 3 ([10-landingpage](anhang/10-landingpage-konzepte.md) §5), P1-9 |
| 4 | AT-Prüfungslogik | Unter den drei Unterschieden auf der Startseite: „Probetest mit eurer Notenlogik“. Matura saisonal (Februar bis Juni) hervorheben, offene Aufgaben in der Probeschularbeit | CEO-15, CEO §17, P1-14 |
| 5 | Lehrkraft und Klasse | Das Lehrkraft-Minimum auf „Schularbeitsplan-Foto + ein Arbeitsblatt freigeben“ reduzieren. Schularbeitsplan einlesen auch für Klassengruppen ohne Lehrkraft (CEO-05, strittig: erst nach P0-10) | CEO §13.1, §17 |
| 6 | Selbst-Bauen | Ergebnis-Screen nach dem Bau mit einer Hauptaktion. Garantierter Kurz-Check. Schüler-Prompt mit Hinweisen an die Schüler:in statt an die Lehrkraft. Beim Upload ehrlich zu GoodNotes und PowerPoint | DES-01, ONB-06, CPO-12/13 |
| 7 | Assistent | Einwilligung, Fach (volle Liste), Schulstufe und Termin auf eine Seite im Assistenten statt in der Registrierung. Der Assistent wird das **einzige** Onboarding, die Tour schrumpft auf 4 Schritte | P0-1, Diskussion 3.2, P1-20 |
| 8 | Kinderschutz und Vertrauen | Als Verkaufsargument an Eltern und Schulen nutzen (`/fuer-eltern`, `/fuer-schulen`), nicht im Hero. Voraussetzung: falsche Versprechen weg (P0-3), denn Vertrauen ist hier das Produkt | CEO §5.4, Wettbewerbsrecherche §6.5 |
| 9 | Klassen-Bausteine | Erst nach Reparatur und Messung als Pilot mit festen Schwellen. „Stoff der Klasse übernehmen“ ohne eigenen Bau senkt die KI-Kosten pro Kopf („einmal bauen, 25-mal lernen“). Challenges und Ranglisten verbergen, der Klassen-Puls reicht | Diskussion 7.2, CEO §12 |
| 10 | Messbasis und Notenrechner | Funnel-Ereignisse für den Assistenten ergänzen (P0-10). Aktivierung = „Woche-1-Lerner“, Frühindikator = erster Abrufversuch aus eigenem Stoff. Notenrechner und Ratgeber über saisonale AT-Suchbegriffe mit einer Brücke ins Produkt verbinden | Diskussion 2.2 b, CEO-14 |

## 4.3 Was ausdrücklich **keine** Stärke ist

Diese Punkte werden oft als Stärke verkauft, belegt ist das nicht ([CEO §5](anhang/09-ceo-wettbewerb.md), [Wettbewerbsrecherche §6.6](anhang/wettbewerb.md)):

- **Upload → Lernseite** ist Table Stakes. Mindestens zwölf Produkte können das.
- **„Tutor gibt Tipps statt Lösungen“** haben ChatGPT, Gemini und Claude gratis.
- **Podcast/Hörfassung** gibt es bei Gemini Notebook, Knowt und StudySmarter.
- **Die 22 Darstellungsbausteine** (Molekül, Welle, SQL, ER-Diagramm, Karte …) sind handwerklich eindrucksvoll, aber kein Kaufgrund. Ob die KI sie passend einsetzt, ist nicht beobachtet ([CPO §5.2](anhang/01-cpo.md)).
- **Gamification** (Tagesziel, Serie, Challenges): Tagesziel und Serie zählen sogar leere Antworten (LERN-14). Sie werden entfernt.
