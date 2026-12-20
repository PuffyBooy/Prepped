# Regeln für die Zusammenführung (Chefredaktion)

Diese Regeln machen aus 1136 Rohfunden pro Korpus-ID genau eine Endempfehlung. Reihenfolge der Anwendung: (0) Entscheidungen, (1) Schutzregeln, (2) Rangfolge, (3) Muster-Auflösung, (4) Fakten- und Platzhalter-Prüfung, (5) Lektoratsregeln global.

## 0. Vorrang der Entscheidungen

`chef/entscheidungen.jsonl` geht allem vor.
- `abgelehnt`: Fund fällt aus der Auswahl. Ist er der einzige Fund zur ID, bleibt das Original.
- `geaendert`: `neu_final` ersetzt `neu`. Format für mehrere IDs: `ID: Text ‖ ID: Text`; `(weg)` heißt löschen, `unverändert` heißt Original. Sonst gilt der Text für alle IDs des Funds.
- `nur_muster`: Der Fund liefert keinen wörtlichen Ersatz. Er wird als Muster geführt (Begriff, Satzbau). Pro ID bleibt das Original, bis jemand den Ersatz für genau diese ID schreibt, oder `neu_final` enthält eine ID-Zuordnung.
- Nicht genannte Funde gelten als angenommen und laufen durch die Regeln 1 bis 5.

## 1. Schutzregeln (gelten vor jeder Rangfolge)

S1 **Rechtstexte nur REVIEW.** Alles aus `korpus/6-rechtliches.md`, Datenschutzerklärung, Nutzungsbedingungen, Impressum, AVV-Texte, Rücktritts- und Kaufzeilen in Mails sowie Einwilligungstexte: KI-Zustimmung (9837, 9838), Tutor-Einwilligung (10454–10464, darin 10459), Eltern-Zustimmung (3435, 3443, 8804, 8812, 8813, 3091), Registrier-Datenschutz (6543) und Statistik-Einwilligung (6540). Jeder `neu` zu diesen IDs wird ignoriert; es zählt nur der Vermerk REVIEW. Vorschläge, die Agents dazu geschrieben haben (r2-uxwriter-021, -132, a3a-045, r5-lektor-021, -047), sind Formulierungshilfen für die Rechtsprüfung.

S2 **Sicherheits- und Datenschutzhinweise werden nicht gekürzt**, auch wenn sie nicht unter S1 fallen: 4476, 4477, 4478 (Regelkasten Hochladen), 2839 (Löschzusage Demo), 5465 (Login-Fehler, verrät kein Konto), 10000 (Blockieren mit „verlassen kannst du sie selbst“), 9994 (Melden), 6222, der Datenteil von 6513, 7366 (Uhr läuft erst bei „Los“). Ein Fund, der hier kürzt, wird abgelehnt.

S3 **Barrierefreiheit.** Ein DELETE trifft nie `aria-label`, `alt` oder `title`. Werden sichtbare Texte durch Icons ersetzt, braucht das Icon ein `aria-label` mit vollem Text. Knöpfe für Aktionen, die Tutor-Fragen kosten oder Plus-Funktionen sind („Meine Rechnung prüfen“, „Schritt für Schritt lösen“), behalten ein sichtbares Textlabel. Tooltips tragen nie Pflichtinformation (am Handy gibt es kein Hover).

S4 **Zurückgenommene Vorschläge** aus den Kritiken sind abgelehnt (in der JSONL eingetragen): r1-copywriter-055, -075; r2-uxwriter-007; r3-brand-008 (nur Etikett), -016, -023, -027, -031, -045; r5-lektor-021, -047 (nur REVIEW); r6-schueler-015; r7-conversion-002, -007; r8-creative-001, -016, -021, -031, -032, -037, -041, -076, -088.

## 2. Rangfolge der Agents pro Bereich

Ein Skript nimmt pro ID den ersten Agent der Liste, der nach Regel 0 noch einen gültigen Fund zu dieser ID hat. KEEP eines höher gereihten Agents schlägt DELETE eines niedriger gereihten. REVIEW blockiert nur bei S1; sonst wird REVIEW als Hinweis angehängt und der nächste Agent entscheidet über den Text.

| Bereich (Korpus/Datei) | Rangfolge |
|---|---|
| Preise, Plan, Kauf, Gründer-Vorteil, CTAs auf öffentlichen Seiten (`app/preise`, Preis-Band der Startseite, Knöpfe `*knopf*`, `*cta*`) | r7, r1, r8, r3, r6, r4, r2, r5 |
| App-Plan und Kauf (`app/konto/plan`, `app/eltern/plus`, Hinweise Startphase) | r7, a3b, r2, r8, r6, r1, r5 |
| Übrige Marketingseiten (Startseite, Funktionen, So funktioniert’s, Für Eltern, Für Schulen, Über uns, Demo, Meta-Texte) | r1, r3, r8, r7, r4, r6, r2, r5 |
| Presse, Kooperationen (heute `fuer-firmen`), Footer, Kontakt | r1, r3, r8, r7, r2, a3b, r5 |
| Hilfe und FAQ (`lib/faq.ts`, `lib/hilfe.ts`, `app/faq`, `app/hilfe`) | r8 (Struktur), r1, r2, r7 (Preisantworten), r3, r4, r5 |
| Onboarding (`2-onboarding`: Registrieren, Login, Erste Seite, Rundgang, Hinweise) | r2, r6, r7, r1, r3, r4, r8, r5 |
| App Lernen (`3a`) | a3a, r2, r6, r4, r8, r3, r1, r5 |
| App Organisation (`3b`, ohne Plan) | a3b, r2, r6, r4, r8, r3, r1, r5 |
| Bestätigungsdialoge (alle `window.confirm`, überall) | Format r2; Wortlaut vom Bereichsagent, wenn dieser KEEP hat |
| Lehrkraft und Admin (`4`, `5`) | a45, r2 (nur Dialoge, Auswahl), r5, r4, r3 |
| Ratgeber, Mails (`8`, `9`) | a89, r1 (Betreffzeilen), r4, r5 |
| Rechtliches (`6`) | nur REVIEW (S1) |

r5 (Lektorat) schreibt keine Inhalte um, wo ein Inhaltsagent einen Fund hat. r5 gilt als Regelwerk (Abschnitt 5) für alle gewählten Texte.

## 3. Mehr-ID-Funde

M1 **Komposit**: IDs aus derselben Datei, direkt hintereinander, die zusammen einen sichtbaren Text bilden (Titel mit Markierung, Kicker plus Titel). `neu` ersetzt die Einheit: der Text kommt in die erste ID (bzw. nach der Markierungslogik aufgeteilt), die übrigen IDs werden geleert. Skript-Kriterium: gleiche Datei und `max(id) - min(id) <= Anzahl + 3`.

M2 **Muster**: alle anderen Mehr-ID-Funde mit verschiedenem Originalwortlaut und nur einem `neu` (automatisch 125 weitere Funde als `nur_muster` eingetragen). Kein Copy-Paste über alle IDs.

M3 Mehr-ID-Funde mit `neu` in Teilen (`A | B | C`): nur übernehmen, wenn die Zahl der Teile der Zahl der IDs entspricht oder die Teile ausdrücklich zugeordnet sind. Sonst M2.

M4 Bekannte Fehlzuordnungen sind in der JSONL aufgelöst: a3b-044 (4243), r4-antiai-039, r4-antiai-044, r7-conversion-032, a3b-112, a3b-106, a3b-039, r5-lektor-015, a3a-066, r8-creative-067, r2-uxwriter-072.

## 4. Fakten- und Platzhalter-Prüfung (Ablehnungsgründe für jeden `neu`)

F1 **Platzhalter**: Die Menge der `{…}`-Platzhalter im Ersatz muss der im Original entsprechen. Bedingte Ausdrücke (`vorname ? … : …`, `=== 1 ? "1 Tag" : …`) bleiben erhalten. Abgelehnt deswegen u. a.: a3a-116, r8-creative-068, r2-uxwriter-113, -119, -121, a3b-042.

F2 **Verbotene Aussagen** (Ersatz verwerfen, Original behalten oder Entscheidung nutzen):
- „Daten bleiben in der EU“ / „bei uns“: falsch, KI-Anfragen gehen an Anthropic in den USA (lib/rechtliches.ts:122–127), Sprache an ElevenLabs (10459).
- Reichweite ohne Zahl: „in ganz Österreich genutzt“, Nutzerzahlen, Testimonials.
- „für immer“ zu Gratis oder Preisen (Pläne sind im Admin änderbar).
- „Uploads“ für Lernstapel; ein Stapel fasst bis zu 10 Dateien (drizzle/0047_plaene.sql:79).
- Note ohne „ungefähr“; „was drankommt“ als Zusage; „Prüfung schaffen“, „bereit sein“, „entspannt“.
- Übungen, Probeschularbeit, Foto- oder Mündlich-Tutor ohne „mit Plus“ auf Flächen, die Gratis beschreiben.
- „Tipps statt Lösungen“ als absolute Aussage (der Tutor zeigt die Lösung nach einem Versuch, lib/tutor.ts:144).
- Zeitangaben, die nicht stimmen („in einer Minute“ beim 12-Schritte-Rundgang), Schrittzahlen, die nicht aufgehen.
- „mit Google“ ohne Schalterbedingung (google_login ist nur für Tester an, lib/schalter.ts:160–164).
- Hinweise, die das Bestehen eines Kontos verraten (Login).
- „Kommt bald“ ohne Datum.

F3 **Kommentare statt Text**: Folgende Felder sind nie Ersatztext und werden verworfen: `kurz` bei a89 (alle 90 Funde; enthält Begründungen wie „Wiederholung (Frage 5).“), `reduziert` bei r8 (Layoutbeschreibungen wie „0 Wörter statt ca. 35.“), außerdem jedes Feld mit Klammervermerken („(7442 streichen)“, „(Schlüssel … entfernen)“), mit „Titel „…““, „Eine Karte“, „Weg.“ oder Pfeilen. Maschinell erkannt: 82 Felder (a89 `kurz` 48, r8 `reduziert` 33, a89 `reduziert` 1); die übrigen a89-`kurz` sind ebenfalls zu verwerfen.

F4 Ein SHORTEN, dessen `neu` länger ist als das Original, wird als REWRITE behandelt und muss den Rang des Bereichs schlagen (k8).

## 5. Lektoratsregeln, global nach der Auswahl

Gelten für jeden übernommenen Text, auch für Originale, die bleiben.
- Apostroph ’ (geht’s, Sagt’s); Anführungszeichen „…“, innen ‚…‘.
- Keine Pfeile als Textzeichen (→, ←); Rückwege sind Icons mit Text („Unterricht“). Keine Emojis in UI-Texten; Emoji-Icons durch die vorhandenen Linien-Icons ersetzen.
- Gedankenstrich höchstens einmal pro Text, sonst Punkt, Doppelpunkt oder Komma.
- Kein Ausrufezeichen in App-Rückmeldungen; erlaubt nur in Grüßen wie „Viel Erfolg!“.
- UI-Namen in Anführungszeichen, Pfade mit „→“ nur zwischen Namen: „Mein Konto“ → „Plan“ (einzige erlaubte Pfeilverwendung).
- Glossar: Konto (nie Account), Lehrkraft, Schüler:innen (kein „jede:r“, keine Paarform), Plan (nicht Paket, nicht Mitgliedschaft), Hochladen, Hilfe (nicht FAQ), Kooperationen, Checkliste (nicht Prep-Liste), Probeschularbeit, Probematura, Thementest (statt Probetest pro Thema), Standardschule, Fragen an die Lehrkraft, Selbst erklären, Anders erklären, Einfacher erklärt.
- Bestätigungen: „Das lässt sich nicht rückgängig machen.“ als einziger Satz für Unumkehrbares; Zweitknopf immer „Abbrechen“.
- Zahlen: Ziffern bei Limits, Preisen, Punkten; ausgeschrieben bis zwölf im Fließtext. Pluralfälle bei 1 behalten.
- Preise: „6,99 €“ (Zeichen hinten, wie lib/zahlung-stripe-rein.ts:170), „im Monat“ im Fließtext.
- Datum: Jänner, Februar (nicht Feber). Tastenkürzel: „Strg+K (am Mac ⌘K)“.
- Anrede: Schüler:innen du, Lehrkräfte du, Schulen als Organisation ihr, Eltern Sie, Kooperationspartner ihr, Presse ohne Anrede.
- Pro Seite jede Kernformel höchstens einmal: Produktformel („Lernseite und Lernkarten“), Tipp-Formel, „kein Abo“, „geschenkt“. „auf einen Blick“, „an einem Ort“, „ehrlich“ als Etikett: nie.

## 6. Prioritäten-Korrekturen

Herabgestuft:
- a3b-031 P0 → P2 (Begrüßungszeile), a3b-001 P0 → P1, a3b-092 P0 → P1, a3b-061 P0 → P2 (kein echter Widerspruch, Text hängt am Schalter), r8-creative-017 P0 → P1, r8-creative-019 P0 → P1, r8-creative-067 P0 → P1, r6-schueler-019 P0 → P1 (Admin-Einstellung, in Produktion prüfen), r7-conversion-046 P0 → P1 (heute korrekt, nur schalterabhängig machen), a3b-030 P1 → P2, r8-creative-003 P1 → P2, a3b-062 P1 → P2.

Heraufgestuft:
- r1-copywriter-087, r3-brand-039, r8-creative-064 → P0 (als Warnung: falsche Datenschutzaussage im Vorschlag).
- r2-uxwriter-007 → P0 (als Warnung: Sicherheitslücke im Vorschlag).
- r1-copywriter-010 P2 → P1 (einzige Gratis/Plus-Trennung der Startseite), a3b-125 P3 → P1 (Eltern geduzt), r6-schueler-028 P2 → P1.

Allgemein:
- Falsche Sachaussage, Datenschutz- oder Sicherheitsfehler, falsches Gratis-Versprechen: P0.
- Fehlende Plus-Kennzeichnung auf öffentlich viel gesehener Fläche, falsche Begriffe mit Fachbedeutung (Hauptschule): P1.
- Begriffsvereinheitlichung, Wiederholung, Leerzustände: P2.
- Lob, Emoji, Satzzeichen, Geschmack (Feber/Februar, € vorne/hinten, „Be prepped.“): P3.
- Platzhalter wie „Preis folgt“ sind P1, nicht P0: sie sind ärgerlich, aber nicht falsch.
