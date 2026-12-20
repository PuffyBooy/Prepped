# K7 Conversion: Kritik Runde 2

Sicht: Was bringt jemanden vom Lesen zum Registrieren oder Zahlen, und was nimmt Eltern die Angst vor Abo, KI und Daten? Nur Abweichungen vom Konsens.

## 1. Zu viel entfernt: Vertrauen und Einwandbehandlung gehen verloren
- **r4-antiai-033** setzt „kein Abo“ an allen 10 Stellen auf `neu:""`, auch bei 6019, 6089 und 5418. Dort steht es direkt neben „Monate Plus geschenkt“. Bei einem Geschenk fragen Eltern zuerst, ob danach ein Abo startet. Empfehlung wie **r3-brand-029**: genau einmal auf /preise beim Gründer-Vorteil („endet von selbst“), einmal auf /fuer-eltern (3452 bleibt, r3-005), dazu die Rechtszeile in der Eltern-Mail 3091 (nicht anfassen). Überall sonst streichen.
- **Gründer-Vorteil verschwindet ganz:** r7 streicht den Gründer-Abschnitt und behält das Ticket, **r8-creative-021** streicht das Ticket und behält die Zeitleiste, **r8-022** streicht 6031 („Plus nur, wenn du es aktiv buchst“). Zusammengeführt bleibt nichts übrig. Bis zum Ende der Startphase ist er aber der einzige Grund, sich *jetzt* zu registrieren. Genau ein Träger, Text: „+{monate} Monate Plus geschenkt, wenn du dich bis {kurz} registrierst. Danach endet es von selbst.“ Den letzten Satz hatte ich in r7 vergessen.
- **r8-creative-075** legt den Regelkasten beim Hochladen mit `neu:""` in die Einwilligung. Darin steckt 4478 („niemand prüft sie vorher … Fehler enthalten … eigene Verantwortung“). Das ist ein Haftungs- und Sicherheitshinweis, und in 9837/9838 steht er nicht. Weil r8 die Einwilligung nur beim ersten Mal zeigt, fällt dann auch „keine Fotos von Personen“ weg. Mindestens bleibt eine dauerhafte Zeile am Knopf: „Nur Schulstoff, keine Fotos von Personen. Die KI kann Fehler machen.“ 4478 kommt auf REVIEW.
- **r8-creative-001** löscht den ganzen Video-Block (5287–5290). Damit verschwindet der einzige Beweis für „Foto → Lernseite“ und der einzige Satz auf der Startseite, der Gratis und Plus trennt (5290). Wenn 5209 nicht angepasst wird, ist das ein P0. Video und 5290 in der Fassung **r1-copywriter-010** bleiben, nur „Dein Stoff rein. Alles raus.“ fällt weg.
- **r4-antiai-028** ersetzt in der Demo 2839 „Danach wird alles gelöscht. Automatisch.“ durch „Ohne Konto, ohne E-Mail.“ Die Löschzusage ist der Grund, warum man die Demo ohne Bedenken ausprobiert, und sie ist ein Datenschutzhinweis. Sie bleibt.
- **r8-creative-017 / r6-017 / r1-045** löschen 6084+6089. Mit dem ganzen „Kurz und ehrlich“-Block (Alex will ihn weg, da habe ich in r7 zu viel behalten) gehen drei Antworten verloren, die Eltern vor dem Kauf brauchen: wer zahlt unter 18, wie man kündigt, was nach der Startphase passiert. Lösung ohne FAQ-Block: an der Plus-Karte die Zeile „Monatlich kündbar. Unter 18 zahlen deine Eltern.“ und darunter ein Link „Fragen zu Preisen“ auf /hilfe#preise.
- **a3b-003** (4808 „als Abo · Details folgen“ löschen): besser **r7-051** „als Abo · monatlich kündbar“. Kündbarkeit ist im Kaufmoment der wichtigste Einwand und funktioniert im Code schon (Stripe-Portal).
- **a3a-062** (7366 → „Dauert etwa eine Minute.“): Dabei fällt „Die Uhr läuft erst, wenn du auf „Los“ tippst“ weg. Gerade dieser Satz verhindert, dass jemand die Probeschularbeit abbricht (r6-050). Bleibt.

## 2. Merge-Fehler in den Rohfunden (gefährlich bei automatischer Übernahme)
- **r7-conversion-032** (mein eigener Fund): Ein einziges `neu` (der Registrier-Satz) hängt an 7 IDs. 3432, 3502, 3690 und 6948 würden dadurch zu „Für den Anmelde-Code …“. Das `neu` darf nur für 6513 gelten.
- **r4-antiai-044**: „Für heute sind alle KI-Fragen verbraucht.“ würde 3348 (offene Fragen), 7151 (Fehlerheft) und 7462 ersetzen. Das ist sachlich falsch.
- **a3b-044**: 4243 „Noch nicht – kein Problem …“ (der Fehlerfall) würde zu „Richtig.“, also zum Gegenteil. **a3b-039**: 4160 würde zu „Alles erledigt.“.
- Regel für die Zusammenführung: Funde mit mehreren IDs und einem einzigen `neu` nur übernehmen, wenn alle Originale gleich sind.

## 3. Preise: passen a3b und r7 zusammen? Nein, an drei Stellen nicht
| Punkt | a3b | r7 | Problem |
|---|---|---|---|
| Plus vs. Pass | 4,99 €/Mon. vs. 3,99 € Pass | 6,99 € vs. 3,99 € | Bei a3b kostet der Pass 80 % eines kündbaren Monats, dann kauft ihn niemand. Entweder Plus 6,99 € oder Pass ≤ 2,49 €. |
| Team vs. Gruppen-Pass | Variante A: gratis ab 5 | 14,99 € für 3–6, Pass bleibt ab 10 | Ist Plus ab 5 gratis, verkaufen sich weder Duo noch Team. Auch r7 geht nur auf, wenn der Gratis-Pass mit der Startphase endet oder auf Lehrkraft-Gruppen beschränkt wird. Das muss Alex entscheiden, bevor Team einen Preis bekommt. |
| Jahrespreis | 39,90 € Schuljahr (–20 %) | 49 € (–42 %), Umschalter-Label „2 Monate gratis“ | r7 widerspricht sich selbst: „2 Monate gratis“ wären 69,90 €. Auch die Rabatte von Duo/Team sind uneinheitlich (38 % bzw. 34 %). |

**Empfehlung, die beides verbindet:** Plus **6,99 €/Monat** (steht im Code) und **„Schuljahr“ 49 € einmal, endet Ende Juni von selbst** (die Idee kommt von a3b). Schuljahr und Schularbeits-Pass brauchen dieselbe Technik: Einmalzahlung plus `plan_zuweisung.bis`. Ein Bau reicht also für zwei Produkte, und beide tragen die stärkste Eltern-Botschaft „kein Abo“. Pass **3,99 € / 7 Tage**. Kartentext: „Ab der zweiten Schularbeit im Monat ist Plus günstiger.“ Duo **9,99 €**. Team erst nach der Entscheidung zum Gruppen-Pass.
- **Unter 18 zahlen die Eltern** (bezahlen.nurEltern). Das „Impulskauf in der Woche davor“-Argument für den Pass (a3b, r7) stimmt deshalb nicht: Es läuft über eine Eltern-Mail. Pass und Duo deshalb an Eltern texten. Duo mit „Geschwister“ vorn, weil bei zwei Freund:innen unter 18 Eltern das Konto eines fremden Kindes bezahlen würden.
- Fehler in meinen eigenen r7-Karten: Bei Team stehen „Prüfungskalender und Challenges“ als Vorteil, obwohl beides gratis ist. Das ist ein Scheinvorteil und muss raus. „Probetests mit Note“ muss „ungefähre Note“ heißen (r1-018/5343). Beim Pass ist „20 (anteilig)“ keine Zahl, dort gehört eine feste Zahl hin. „Plus, wenn's ernst wird“ ist ein Slogan-Paar und unterstellt, dass Gratis nicht ernst gemeint ist. Besser 5938 behalten. „Heiße Phase“ höchstens einmal (r6-016).
- **„Lernstapel“** ist die Zahl, an der sich Gratis und Plus unterscheiden (r6). Solange niemand sie versteht, funktioniert die Vergleichstabelle nicht. r6s „Uploads“ ist ein Anglizismus. Vorschlag: „3-mal Stoff hochladen im Monat (je bis 10 Dateien)“.
- Euro: r7 nennt „6,99 €“ „österreichisch“. Das stimmt so nicht, im Handel ist „€ 6,99“ mindestens genauso üblich (r5 sieht das auch). Eine Form festlegen, das ist Geschmack.

## 4. Konflikte aus konflikte-hart.md mit klarer Meinung
- **3891–3898**: Kicker „Ehrlich gesagt“ löschen, **„Was Prepped nicht macht.“ mit beiden Punkten behalten**. Das ist die einzige Stelle auf /funktionen, die den Elterneinwand „macht die KI die Hausübung?“ beantwortet. Das Etikett „ehrlich“ ist das Problem, der Inhalt nicht.
- **6513**: „…und schicken keine Werbung“ streichen (Alex). „**Wir geben deine Adresse nicht weiter.**“ bleibt, weil das ein Datenschutzhinweis im Moment der Dateneingabe ist (REVIEW, wie r1-106).
- **4846**: „Nichts bezahlt. Du kannst Plus jederzeit hier holen.“ Das nimmt Fakt von a3b und Rückweg von r7 zusammen.
- **4696/4722**: r7-047, eine Zeile „Kommt bald: …“ ohne Preis. Leere Plankarten löschen (a3b).
- **4853**: KEEP. Das ist UI-Text und kein Rechtstext, ein REVIEW (a3b-024) ist unnötig.
- **5465**: KEEP (r6). r2s „Das Passwort stimmt nicht“ verrät, dass das Konto existiert.
- **6907/5449**: r1-027 „Lad dein erstes Foto hoch. Das dauert eine Minute.“ Die Zeitangabe senkt die Hürde, deshalb nicht löschen (gegen r8-037/016).
- **5209**: r1-003 (P0). r3-047 ist für einen Hero zu lang.
- **3936–3942** (Gruppe/Klasse/Kurs): behalten wie r6-049. Ein Tooltip ist am Handy unsichtbar (r2-087 sagt das selbst).
- **6054/6079**: löschen (Alex).

## 5. Künstlich, zu stark vereinfacht, Zielgruppe unterschätzt
- r3-016 „Was kommt dran? Steht in der Checkliste.“ ist ein Prüfungsversprechen, das der Brief verbietet. a45 „Prepped passt sich eurer Schule an.“ verspricht mehr, als gebaut ist (a45 sagt selbst: etwa ein Drittel). r1-071 „Wer was davon hat.“ ist leer.
- r8 „Meine Rechnung prüfen / Schritt für Schritt lösen als Icon mit Tooltip“ versteckt die beiden greifbarsten Plus-Funktionen. Das kostet Upsell und ist am Handy unbedienbar. Sie bleiben Textknöpfe.
- Mehr Persönlichkeit: Dass ein Schüler aus Wien Prepped gebaut hat, ist das stärkste Vertrauenssignal, das es gibt, und keine Rolle nutzt es. Auf /ueber-uns und /presse mit einem Satz von Alex, sofern er das will. Keine erfundenen Nutzerzahlen oder Testimonials (r1 sieht das richtig).

## 6. Sonderthemen, wo ich widerspreche
- **„Eure Schule. Eure Farbe.“**: r3s „Eingerichtet von eurer Schule.“ verkauft der Direktion Kontrolle (wer dazugehört, KI an/aus, Daten), und genau danach entscheidet sie. r1 („Eure Schule auf Prepped.“) ist zu blass, a45 verspricht zu viel.
- **Du/Sie**: Gegen r5 („Lehrkräfte durchgehend duzen“). Auf /fuer-schulen und in Kooperationen **Sie**, weil dort Direktion, IT und Firmen entscheiden. In der App für Lehrkräfte ist Du vertretbar, aber pro Fläche einheitlich. r1s Kooperationsseite im „Ihr“ entsprechend auf Sie umstellen.
- **FAQ+Hilfe**: Zusammenlegen wie r8, mit Reiter „Eltern“. Die Preisantworten stehen nur dort, /preise verlinkt hin.
- **„Keine Werbung“**: Kürzen, wie alle sagen. Datenweitergabe-Zusagen (3502-Rest, 6949, 6513-Rest) bleiben, 3690 bleibt REVIEW.

## 7. Geschmacksfragen (P3, nicht streiten)
Unter-14-Zeile auf /preise (r7 weg, r8 bleibt), Ticket-Optik, „Schön, dass du da bist“ beim Login, HTL-Beispiel 6529, „Hilft dir drauf“-Sticker, die doppelte Frage „Was brauche ich für den Zweier?“, Schulsuche im Hero, Feber/Februar, € vor oder hinter der Zahl.
