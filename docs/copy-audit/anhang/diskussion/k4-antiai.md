# k4-antiai: Kritik aus Sicht Anti-AI Copy Editor (Runde 2)

Grundlage: alle Berichte, konflikte-hart.md, maschinelle Zählung über alle Vorschläge in alle-funde.json (Felder neu/reduziert/kurz, KEEP/REVIEW ausgenommen, Teile an „ | “ getrennt: 1.249 Vorschlagstexte). Skript: /home/user/k4tmp/zaehl.py, ngr.py.

## Befund in Zahlen: Die Vorschläge sind sauber, aber sie bauen neue Formeln

| Muster in Vorschlägen | Treffer | Wer |
|---|---|---|
| Gedankenstrich als Verbinder | 7 | a3a-074, a3b-099, a45-041, a89-037, r5-011, r5-021, r5-040 |
| „X statt Y“ im Ersatztext | 3 echte (r1-002, r1-080, r1-019) | nur r1 |
| Ausrufezeichen | 4 | r1-105, r5-009, r5-010, r5-041 |
| Staccato (≥2 Kurzsätze ≤3 Wörter) | 6 echte | r1-065, r1-003 kurz, a3b-044, r3-025, r3-010, r7-017 |
| Emojis | 0 | |

Die alten Muster sind also weitgehend weg. Das neue Problem ist **Konvergenz**: Acht Agents schreiben unabhängig dieselben Bausteine, und nebeneinander auf einer Seite ergeben sie wieder einen Textbaukasten.
- „Lernseite(n) und/mit Lernkarten“ in 16 Funden, „Prepped macht/baut daraus“ in 11, „die KI baut/macht“ in 11, „du hakst ab“ in 7. Das ersetzt „Tipps statt Lösungen“ (31×) durch die nächste Dauerschleife. Regel für die Zusammenführung: pro Seite höchstens einmal die Produktformel, sonst konkret zum jeweiligen Abschnitt.
- „Die KI macht den Entwurf, du entscheidest, was die Klasse sieht.“ fast wortgleich bei r1-074, r3-031, r4-036, r5-053, r8-040. Inhaltlich gut, aber es ist ein künstlicher Gegensatz. Einmal auf /fuer-schulen, nirgends sonst.
- „auf einen Blick“ fünfmal behalten (r1-007, r3-017 reduziert, r4-004, r4-013, r4-020). Das ist eine Prospektfloskel. Besser r6-002: „Du siehst, welche Themen noch fehlen und wie viele Tage bleiben.“
- „geschenkt“ 5× (r1-040, r1-107, r4-032, r5-005, r7-009): Werbewort, einmal reicht (Gründer-Bonus), bei Einladungs-Tagen „dazu“ (r5-005).
- r1 hält „Tipps statt Lösungen“ in Meta, Lehrkraft-Text und Hero-Ersatz fest (r1-002, r1-019, r1-080, r1-100). Das ist genau die Formel mit 31 Vorkommen; außerdem stimmt sie für Übungen nicht (Hilfe 10949).
- r1-060 behält „KI baut“ als Überschrift; r4 hatte das als Muster gemeldet. Ergebnis nennen: „Lernseite und Karten“.

## Wo Vorschläge selbst künstlich klingen (Auswahl, mit Ersatz)
- r3-010 / r1-011 „Hochladen, lernen, abhaken.“: Dreier-Staccato ersetzt Staccato („Drei Schritte. Null Chaos.“). r6-003 „So geht's.“ ist ehrlicher.
- r3-016 „Was kommt dran? Steht in der Checkliste.“ und r1-017 „Was kommt dran? Steht alles da.“: Frage-Antwort-Slogan. Lieber normale Aussage oder weg (r8-009).
- r1-065 „Alles abgehakt. Los geht's.“: „Los geht's“ ist ein gemeldetes Muster (7×). r8-034 „Danach legst du den nächsten Termin an.“ reicht.
- r7-006 / r1-033 „Allein, zu zweit oder als Gruppe.“ und r8-019 „Ein Plan für jede Phase.“: austauschbare Pricing-Zeilen, passen zu jedem SaaS. Weglassen; die Karten sagen es.
- r8-061 „Schulen unterstützen, Wissen beitragen oder gemeinsam etwas bauen.“: Dreierkette plus Startup-Verb. r1-092 ist konkreter.
- r8-041 / r1-075 „Eure Schule auf Prepped.“: leere Zeile. r3-035 „Eingerichtet von eurer Schule.“ mit konkreten Einstellungen ist besser.
- r7-020 „Die Lösung sag ich dir nicht, aber den Weg.“: Gegensatz-Formel im Tutor-Mockup, belehrend. r1-021 (nur „Schau zuerst auf die Diskriminante…“) ist natürlicher.
- a3b-044 „Gelernt. Der Fehler ist erledigt. / Noch nicht. Morgen kommt er wieder.“: personifizierter Fehler im Staccato. Sachlich: „Richtig. Kommt nicht mehr dran.“ / „Kommt morgen nochmal.“
- r3-023, r5-009, r5-010 „Bauen wir (gleich) deine erste Lernseite?“: Wir-Persona und rhetorische Frage bleiben; r5 behält sogar „Willkommen, {vorname}!“. r6-029 „Lad gleich die erste Seite aus deinem Heft hoch.“
- r8-068 „Drei Stellen, dann geht's los.“: unverständlich (welche Stellen?) und Formel. r6-028 „Wir zeigen dir kurz, wo alles ist.“
- r5-050 „möchte herein / Hereinlassen“ und r5-054 „Unterricht aktualisiert sich von selbst“: Lektorat macht natürliche Sprache steif. „Reinlassen“ ist das Wort, das 13- bis 19-Jährige sagen.
- r8-090 „Von der KI gebaut, kann Fehler enthalten.“ (Komma-Anhängsel) und vier Varianten desselben Hinweises (a3a-073, a3b-099, r2-064, r8-090). Eine Fassung: „Von der KI erstellt. Kann Fehler enthalten.“

## Sachfehler in Vorschlägen (P0, nicht Geschmack)
- **„Daten bleiben in der EU“ (r1-087), „Deine Daten bleiben bei uns“ (r3-039), „Daten bleiben bei uns“ (r8-064)** als Ersatz für „Keine Werbung“: falsch. Uploads gehen an Anthropic (9838), Sprachaufnahmen an ElevenLabs Inc., USA (10459). Das Original sagt korrekt „Server und Datenbank liegen in der EU“. Neue Überschrift muss das abbilden, z. B. „Kein Verkauf von Daten“.
- r7-034 „Prepped wird von Schüler:innen in ganz Österreich genutzt“: unbelegt, klingt nach Pressemitteilung. Streichen oder echte Zahl.
- r7 Preise: „Für immer, ohne Abo.“ verspricht etwas, das niemand garantieren kann (Pläne sind im Admin änderbar, r1.md). „Ohne Abo.“ genügt.
- r6-015 „3 Uploads pro Monat“: Anglizismus und falsch, ein Lernstapel fasst bis zu 10 Dateien (r7.md, drizzle/0047). Wer „3 Uploads“ liest, glaubt an 3 Dateien.

## Zusammenführung: Datenhygiene (sonst landen Kommentare als Text im Produkt)
- 27 Vorschlagsfelder enthalten Kommentare statt Text: a89 `kurz` 17× („Wiederholung (Frage 5).“), r8 `reduziert` 9× („0 Wörter statt ca. 35.“), a3a-066 „(7442 streichen)“. Vor dem Einspielen filtern.
- Mehr-ID-Funde verteilen ihr `neu` falsch: konflikte-hart zeigt r4-044 „Für heute sind alle KI-Fragen verbraucht“ bei 3348 „Gerade keine. Gut so!“, r4-034 „Daten“ bei 3432, a3b-044 „Richtig.“ bei 4243, a3b-039 „Alles erledigt.“ bei 4160, r7-032 Registrier-Text bei 3432. Mehrere „Konflikte“ sind also Zuordnungsfehler, keine Meinungsverschiedenheit. Ersatztexte nur 1:1 pro ID übernehmen.

## Die acht Fragen, knapp
1. **Zu viel entfernt**: r8-009/r8-025/r8-026/r8-027 leeren ganze Landing-Karten (`neu` leer). Ohne Kartentext bleibt nur Mockup; für Screenreader und Eltern zu wenig. Ein Satz pro Karte bleibt.
2. **Orientierung fehlt**: r6-009 „Häufige Fragen“ statt „Fragen? Abgehakt.“ ist richtig; aber r6-004 „Was Prepped kann“ und r1-015 „Was Prepped für dich baut“ sind generisch, nach dem Streichen der Unterzeile weiß niemand, worum es geht.
3. **Zu stark vereinfacht**: r8-058/r8-086 „Zum Anmelden.“ streicht die Zeichenregeln beim Benutzernamen; die braucht man beim Tippen (r2-016 behalten).
4. **Mehr Persönlichkeit**: „Sagt's dir nicht vor.“ (r6-044, r1-050) und Alex' Hero sind gute Beispiele. Nicht jede Lockerheit ist KI-Ton; Lektorat und Brand glätten hier zu viel (r5-050, r5-046 „Zehnjährigen“).
5. **Künstlich**: siehe oben.
6. **Zielgruppe unterschätzt**: „Wie einer 10-Jährigen“ redet 15-Jährige klein und ist ein übersetztes ELI5-Meme. Ich stütze r1-020/r3-014 „Einfacher erklärt“, nicht r5-046 („Zehnjährigen“).
7. **Conversion**: Echte Preise statt „Preis folgt“ (r7-047), Gründer-Bonus mit Zahl (r7-009 kurz). Slogan-Zeilen über den Karten bringen nichts.
8. **Geschmack**: „Be prepped.“, „Hilft dir drauf.“, „Viel Erfolg!“ mit Ausrufezeichen (r5-041, ein menschliches Ausrufezeichen ist kein KI-Signal), „Gründer-Vorteil“ vs. „Früh dabei“.

## Harte Konflikte: klare Meinung
- **3891–3895 „Ehrlich gesagt / Keine fertigen Hausübungen“**: Überschrift „Ehrlich gesagt“ löschen (Selbstbeteuerung), Inhalt „Keine fertigen Hausübungen“ einmal behalten (r7-026 hat recht mit dem Elterneinwand).
- **5362/5363 „Wie einer 10-Jährigen“**: Rewrite auf „Einfacher erklärt“ wie im Produkt-Chip; ELI5-Übersetzung.
- **5353/5354 „Hilft dir drauf. / Sagt's dir nicht vor.“**: behalten (r6-044), einziges Wortspiel mit Charakter.
- **3432 „Es gibt keine Werbung.“**: Satz streichen, Ersatz nicht „Daten bleiben bei uns“ (falsch, s. o.).
- **5343 „ungefähre Note“**: behalten (r1-018); „ungefähr“ ist die ehrliche Einschränkung, kein Füllwort.
- **4243 „Noch nicht – kein Problem…“**: r4-071 KEEP mit Punkt statt Strich; a3b-044 „Richtig.“ ist Zuordnungsfehler.
- **9838, 4476, 10459**: unverändert lassen (Einwilligung/Sicherheit); r8-075 MERGE ablehnen.
- **5465 Login-Fehler**: KEEP (r6-051). r2-007 verrät, dass der Benutzername existiert.
- **13000 Prüfungsangst-Zitat**: KEEP (a89-087), menschlichster Absatz im Ratgeber.

## Sonderthemen: Widerspruch
- **Preise**: Karten-Unterzeilen als Fakten, nicht als Slogans (gegen r1-038 „zu zweit, ein Preis“, r7-006). „Startphase-Ticket“ (r1-032) wird zu „Startphase“. Plus 6,99 € (r7, aus docs/bezahlen.md) vor a3b 4,99 €, weil belegt.
- **„Eure Schule. Eure Farbe.“**: r3-035 übernehmen; r1-075/r8-041 „Eure Schule auf Prepped.“ ist leer.
- **FAQ+Hilfe**: zusammenlegen unter „Hilfe“; r5-030 „in den häufigen Fragen“ ist umständlich, „in der Hilfe“.
- **Kooperationen**: Name ja; Texte ohne Dreierketten (r1-091, r8-061), ohne Reichweitenbehauptung (r7-034).
- **„Keine Werbung“**: zurücknehmen ja, aber kein falscher Datenschutzsatz als Ersatz.
- **Du/Sie Lehrkräfte**: r3-031 („Sie entscheiden“) widerspricht r5-009 (Du für alle). Ich bin für Du auf Website und App für Lehrkräfte, Sie nur für Eltern; Hauptsache eine Entscheidung.
- **Lernstapel**: behalten und bei der Zahl erklären („3 Lernstapel, je bis zu 10 Dateien“), nicht „Uploads“ (r6-015). **Probetest**: ein Wort, „Probeschularbeit“ ist das Schulwort. **Konto**: überall, auch r1-105 „Hallo!“ mit Ausrufezeichen glätten.
