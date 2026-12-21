# R4 Anti-AI Copy Editor: Ergebnis

Rolle: nur Wirkung von Sprache (künstlich, austauschbar, übertrieben, unnötig erklärend). Ob ein Text von einer KI stammt, lässt sich nicht feststellen und wird hier nicht behauptet. Funde: `ergebnisse/r4-antiai.jsonl` (71 Zeilen, 63 Handlungsfunde, 8 KEEP, 869 IDs). Mehrteilige Originale sind in `orig` mit „ ‖ “ getrennt, jedes Stück steht wörtlich im Korpus.

## Gesamturteil

Die öffentlichen Seiten sind schon sichtbar entschlackt (kaum Gedankenstriche, wenig Ausrufezeichen). Was dort bleibt, ist ein **Formel-Problem**: Dieselben vier, fünf Bausteine kehren ständig wieder („Tipps statt Lösungen“ 31-mal, „X rein. Y raus.“ 7 Varianten, „Es startet kein Abo“ 10-mal, „an einem Ort“ 7-mal, „Be prepped.“ in zwei Schreibweisen). Einzeln gut, gehäuft wirkt es wie ein Textbaukasten. Dazu kommen Slogan-Überschriften mit Einwort-Sätzen („Drei Schritte. Null Chaos.“, „Kein Schummeln. Nur Kapieren.“) und Gefühlsversprechen („Dann ruhig schlafen“, „gehst entspannt in die Schularbeit“, „Genau das bleibt bei der Schularbeit hängen“).

Die App ist anders gelagert: **Gedankenstriche** (über 400 Texte), **Ausrufezeichen-Lob** („Stark!“, „Super!“, 💪) und **Emojis als Icons** (✨ vor KI-Knöpfen). Außerdem spricht die App mit vier Stimmen: „ich“ (Lernplan, Erste Seite), „wir“, „Prepped“, „die KI“. Das ist das stärkste Künstlichkeits-Signal im eingeloggten Bereich.

Der Ratgeber ist fachlich ordentlich, hat aber pro Artikel doppelte Eigenwerbung in fast gleichem Wortlaut und eine einheitliche Schablone in Beschreibungen und Überschriften („Frage? So …:“, „X statt Y“, „wirklich“).

## Die 5 häufigsten Muster

1. **Gedankenstrich als Satzverbinder**: 739 Vorkommen gesamt, Lernbereich 7,4 pro 100 Texte. Regel: Punkt, Doppelpunkt oder Komma.
2. **Formel-Wiederholung**: „Tipps statt Lösungen“ (31), „kein Abo“ (10), „an einem Ort“ (7), rein/raus (7), „Ohne Anmeldung/Login“ (15).
3. **Ausrufezeichen-Lob und Coach-Sprech**: 125 echte Ausrufezeichen (CSS `!important` herausgerechnet), davon 46 im Lernbereich; „Stark!“ 8-mal, „Weiter so“, „Lust auf ein neues Set?“.
4. **Staccato- und Slogan-Überschriften**, oft mit rhetorischer Frage: 33 Frage-Überschriften, dazu Einwort-Sätze in geteilten Strings (vom Regex nicht erfasst, manuell 12 Stellen).
5. **Emojis als Bedienelemente**: 108 Zeilen, davon ✨ an 6 KI-Knöpfen.

## Wichtigste Empfehlungen

- Pro Seite jede Kernbotschaft höchstens einmal. „Tipps statt Lösungen“ fachlich präzisieren („Erst Tipps, dann die Lösung“), weil es bei Übungen die Lösung sehr wohl gibt (Widerspruch, Hilfe 10949).
- Gefühls- und Prüfungsversprechen streichen (5357, 5310, 6729, 6840, 5321).
- App: Lob durch Ergebnis ersetzen („Alles beim ersten Mal richtig.“), Ausrufezeichen durch Punkt, ✨/🎉 raus, eine Sprechhaltung ohne Ich-Persona außerhalb des Tutors.
- „Account“ überall „Konto“ (38 gegen 97 Zeilen, teils im selben Satz).
- Ratgeber: Werbung nur im Kasten „So geht's in Prepped“.
- Sonderthemen aus meiner Sicht berührt: „Kurz und ehrlich“ weg (6082/6083), „keine Werbung“ zurücknehmen (3432, 3526, 6948), „Eine Plattform. Vier Blicke.“ mit dem Träger-Teil weg, Emoji-Icons gehören zur Menü-/Icon-Vereinheitlichung.

## Was mich an meiner Sicht unsicher macht

- Die Zählungen sind musterbasiert. „Dreierkette“ zählt jede Liste „A, B und C“, im Ratgeber und in Rechtstexten sind die meisten davon sachlich nötig. „Füllwörter“ zählt auch „gleich“ und „kurz“ in normaler Bedeutung. Die Tabelle zeigt Häufungen, nicht Fehler.
- Überschriften und Knöpfe sind über Schlüsselnamen erkannt (titel, kicker, knopf …). Geteilte Strings (`titel.0` + `titel.1`) zählt das Regex nicht als Satz; Staccato-Überschriften sind darum manuell ergänzt.
- „Be prepped.“, „Hilft dir drauf“, „Weniger nachlaufen. Mehr unterrichten.“ sind Markengeschmack. Ich habe sie als REVIEW/P3 markiert, nicht als Fehler.
- Ein Teil der Gedankenstriche ist legitim (echter Einschub). Ich empfehle eine Regel, keine blinde Ersetzung.
- 6-rechtliches hat viele Gedankenstriche (85) und Dreierketten; ich habe dort nichts geändert (Rechtstexte), nur gezählt.

## Zählungen pro Korpusdatei

Nur deutsche Zeilen (englische Meldungen herausgefiltert). „GS spaced“ = „ – “ oder „ — “ mit Leerzeichen (keine Bereiche wie 3–30). „!“ ohne CSS/HTML. „Füllw.“ = einfach, ganz, direkt, sofort, wirklich, genau, gleich, kurz, smart, clever, perfekt, ideal, mühelos, nahtlos, endlich. „Hype“ = Stark, Super, Wow, Hey, Los geht's, Bereit?, Level, Lernreise, Potenzial, startklar, Weiter so, Lust auf, Kein Stress, Null Chaos, Be prepped/prepared. „Anglizismen“ = Challenge, Crew, Cockpit, Ticket, Tool, Feature, Upload, Feedback, Account, Login, Session, Bento, Update, Support, Tester. Überschrift/Knopf über Schlüsselnamen erkannt.

| Korpusdatei | Zeilen | GS spaced | — (em) | ! | Emoji | ?-Überschr | Dreierkette | statt/sondern | Füllw. | Hype | KI ges. | KI Überschr/Knopf | Anglizismen | :-Überschr | Damit/So-Satz |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1-oeffentlich | 2048 | 23 | 0 | 16 | 2 | 10 | 51 | 17 | 54 | 11 | 89 | 8 | 20 | 11 | 11 |
| 2-onboarding | 748 | 44 | 0 | 14 | 4 | 6 | 28 | 1 | 44 | 5 | 33 | 1 | 17 | 3 | 5 |
| 3a-app-lernen | 2339 | 173 | 0 | 46 | 34 | 8 | 24 | 4 | 48 | 11 | 124 | 10 | 1 | 2 | 5 |
| 3b-app-organisation | 2329 | 133 | 0 | 23 | 17 | 4 | 31 | 3 | 70 | 10 | 81 | 0 | 47 | 6 | 11 |
| 4-lehrkraft | 1349 | 70 | 0 | 5 | 24 | 0 | 24 | 0 | 27 | 3 | 57 | 4 | 17 | 1 | 10 |
| 5-admin | 2362 | 124 | 0 | 2 | 11 | 1 | 37 | 1 | 55 | 0 | 69 | 5 | 86 | 2 | 9 |
| 6-rechtliches | 531 | 85 | 0 | 1 | 2 | 0 | 47 | 4 | 19 | 0 | 90 | 0 | 13 | 0 | 2 |
| 7-hilfe-faq | 543 | 65 | 0 | 0 | 14 | 4 | 35 | 3 | 17 | 0 | 53 | 0 | 31 | 0 | 2 |
| 8-ratgeber | 1149 | 3 | 0 | 1 | 0 | 0 | 118 | 64 | 103 | 4 | 50 | 0 | 12 | 2 | 34 |
| 9-mails | 589 | 19 | 0 | 17 | 0 | 0 | 7 | 1 | 27 | 4 | 15 | 0 | 17 | 0 | 5 |
| **Summe** | 13987 | 739 | 0 | 125 | 108 | 33 | 402 | 98 | 464 | 48 | 661 | 28 | 261 | 27 | 94 |

Dichte (pro 100 Texte): Gedankenstriche 1-oeffentlich 1,1 · 2-onboarding 5,9 · 3a 7,4 · 3b 5,7 · 4 5,2 · 5-admin 5,2 · 6-rechtliches 16,0 · 7-hilfe-faq 12,0 · 8-ratgeber 0,3 · 9-mails 3,2. Ausrufezeichen am dichtesten in 9-mails (2,9) und 3a (2,0). Gesuchte Wörter mit 0 Treffern im ganzen Korpus: smart, clever, mühelos, nahtlos, Lernreise, Potenzial, Hey, Wow, maßgeschneidert, „nächstes Level“ (Level nur 2× in englischen Meldungen). Die klassischen KI-Floskeln aus Alex' Liste kommen also kaum vor; die Künstlichkeit steckt in Wiederholung, Satzzeichen und Lob-Ton.

## Unerwünschte Formulierungen

| Wort/Muster | Häufigkeit | Beispiel-IDs | Ersatzregel |
|---|---|---|---|
| „ – “ als Satzverbinder | 739 (App 400+) | 2070, 9839, 9823, 7074 | Punkt, Doppelpunkt oder Komma; höchstens ein echter Einschub pro Text |
| „Stark!“, „Super!“, „Super gemacht“, 💪 | 11 | 10198, 7080, 7300, 10523, 7442 | Ergebnis nennen („3 von 3 richtig.“) oder nichts |
| „Richtig!“ / „Alles richtig!“ mit Ausrufezeichen | 22 | 9458, 9412, 10686 | Punkt statt Ausrufezeichen |
| „Tipps statt Lösungen“ / „statt fertige Lösungen hinzuschreiben“ | 31 | 2890, 3805, 10800, 12440 | einmal pro Seite; bei Übungen „Erst Tipps, dann die Lösung“ |
| „X rein. Y raus.“ | 7 Varianten | 2896, 3530, 5239, 5288, 11801 | nur beim Notenrechner (5601); sonst sachlich |
| „Es startet kein Abo“ / „Gratis heißt gratis“ | 10 | 3450, 5418, 6089, 6961 | einmal auf Preise, einmal auf Eltern |
| „… an einem Ort“ | 7 (+1 legitim im Ratgeber) | 3866, 3921, 5902, 7733 | Lead streichen |
| „Ohne Login / ohne Anmeldung / ohne E-Mail“-Ketten | 15 | 2810, 2841, 6887 | einmal pro Seite, „Konto“ statt „Login“ |
| „ehrlich“ als Selbstlob | 4 (öffentlich) | 3891, 6035, 6083, 6960 | streichen; Inhalt zeigen |
| „Be prepped.“ / „Be prepared.“ | 9 | 2794, 5448, 8784 | eine Schreibweise, nur im Logo/Footer (Entscheidung Alex) |
| „heiße Phase“ | 4 | 5938, 5953, 5969 | einmal pro Seite |
| „Schön, dass du (wieder) da bist“ | 4 | 4216, 4292, 3010 | in der App streichen |
| Ich-Stimme der App („ich hab's“, „Mein Vorschlag“) | 6 | 4251, 4253, 3205 | keine Ich-Persona außerhalb des Tutors |
| ✨ an KI-Knöpfen, 🎉 im Leerzustand | 7 | 2114, 8501, 3343 | kein Emoji; festes App-Icon |
| Emojis als Icons in Knöpfen | ca. 100 Zeilen | 2094, 9427, 8446 | App-Icon-Set |
| „Account“ neben „Konto“ | 38 Zeilen | 5523, 7633, 11796 | immer „Konto“ |
| „wirklich“ als Verstärker | 48 (14 im Ratgeber, 12 Admin) | 12404, 12969, 13076, 3766 | streichen |
| „Damit …“/„So …“-Nutzensatz | 94 (34 Ratgeber) | 3874, 12121, 13025 | streichen, wenn er Offensichtliches erklärt |
| „X statt Y“-Überschrift (Ratgeber) | 6 | 12143, 12586, 13083 | höchstens zwei, Rest positiv formulieren |
| „Frage? So … : A, B, C.“ (Ratgeber-Beschreibung) | 9 | 12121, 13025, 12587 | Satzbau variieren |
| Rhetorische Frage als Überschrift | 33 | 5383, 6017, 7272 | Aussage statt Frage, wo die Frage nichts klärt |
| Staccato-/Slogan-Überschrift | ca. 12 (geteilte Strings) | 5294/5295, 5380, 3558/3559 | normaler Satz |
| „Los geht's“ als Knopf | 7 | 7050, 3322, 10258 | Verb der Aktion |
| „Alles, was du (vor dem Test) brauchst“ | 2 | 5316, 6727 | konkret aufzählen |
| „KI baut“ als Überschrift | 10 | 3591, 6746, 6774 | Ergebnis nennen, KI im Text |

GEPRÜFT: KERN-fuer-rollen.md vollständig gelesen (enthält 1-oeffentlich IDs 1–10256, 2-onboarding 3018–14025, 7-hilfe-faq 3265–11256). Musterbasiert gezählt und stichprobenhaft gelesen: 3a-app-lernen (1992–14811), 3b-app-organisation (19–15241), 4-lehrkraft (55–15195), 6-rechtliches (2466–10106, nur gezählt, keine Änderungsvorschläge), 8-ratgeber (6390–13172), 9-mails (11257–12118, Vorlagen 11770–11990 gelesen). 5-admin (113–13813) nur gezählt. Nicht Zeile für Zeile gelesen: 3a, 3b, 4 außerhalb der Treffer meiner Muster; Ratgeber-Fließtext außerhalb der Produkt-Absätze und Überschriften.
