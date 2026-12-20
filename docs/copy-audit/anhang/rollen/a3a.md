# Bereichs-Audit a3a: App Lernen (Baukasten, Üben, Tutor, Formelsammlung, Fragen, Ganzes Beispiel, Wissenslandkarte, Merkzettel, Podcast, Notenrechner)

GEPRÜFT: korpus/3a-app-lernen.md, alle Abschnitte, IDs 1992-2136, 3323-3364, 5531-5543, 6910-6925, 6989-7039, 7040-7163, 7156-7316, 7324-7406, 7407-7579, 8574-8630, 8655-8773, 8830-9728, 10107-10629, 10729-10772, 14026-14094 (Meldungen Baukasten), 14662-14811 (Meldungen Tutor). 2396 Zeilen im Korpus, davon 108 englische Übersetzungs-Hälften der Meldungen (nicht beurteilt, deutsche Regex-Originale bei 14090-14094 und 14806-14811 fehlen im Korpus). Bilder: nur INDEX.md gelesen, kein Screenshot geöffnet; Code gezielt in lib/schalter.ts, lib/fehler-training.ts, components/StoffHochladen.tsx, Fenster-/Select-Fundstellen geprüft.

## Gesamturteil
Der Bereich ist besser als die Startseiten: viele Texte sind konkret und ehrlich (Löschfristen, Tutor-Kosten, Notenrechner-Hinweis, Fehler-Training deckt sich mit dem Code). Die Schwächen sind andere: dieselbe Information steht drei- bis sechsmal in leicht anderen Worten (Limit, Wartezeit, KI-Hinweis, „Erklär's mir“), Funktionsnamen sind mehrdeutig, der Ton schwankt zwischen sachlich und Lob-/Spruch-Ton („Stark!“, „Super!“, Emojis), und es stehen Interna in Schüler-Texten (Dollar-Kosten, API-Key, „Als Nutzer ansehen“). Zwei Zusagen stimmen nicht überall (Matura-Note „nach offiziellem Schlüssel“, „natürliche Stimme“ gegenüber „künstliche Stimmen“).

## Die 5 häufigsten Muster
1. Wiederholung derselben Aussage an mehreren Stellen (Limit ×6, Wartezeit, KI-Fehlerhinweis ×4, Erklär-Funktion ×4, „Keine Verbindung zum Server“ ×5).
2. Lob und Motivation statt Zahl: „Stark!“, „Super!“, „Besser geht's nicht“, „gut so!“, 💪, 🎉.
3. Emojis als Knopf-Icons (💡 📷 🗓 🖥 ✨ 🎯 🔮 🔄 💬 ⌨️), uneinheitlich verteilt.
4. Rhetorische Fragen und Erklärsätze unter eindeutigen Überschriften („Bereit?“, „Hängst du irgendwo?“, „Etwas nicht verstanden?“, Dranbleiben-Lead).
5. Uneinheitliche Begriffe und Satzperson: Stoff/Material/Unterlagen/Mitschrift, bauen/erstellen/anlegen, Probeschularbeit in vier Schreibungen, Fortschrittsschritte im Imperativ („Lese deinen Stoff“) neben sachlichen Statusmeldungen.

## Wichtigste Empfehlungen
- P1: „Erklär's mir“ / „Erklär's mir zurück“ / „Erklär's mir anders“ trennen (zwei davon tun das Gegenteil). „Fragen für den Lehrer“ auf „Lehrkraft“ ändern. Dollar-Kosten (8691, 8736-8738) für Schüler:innen entfernen. Matura-„Note nach dem offiziellen Schlüssel“ einschränken. „natürliche Stimme“ (10597) korrigieren.
- Lob- und Emoji-Texte streichen, Zahl und Zustand stehen lassen.
- Übersicht- und Wiederholungssätze streichen (Dranbleiben-Lead, Üben-Lead und Hinweis, „Bereit?“).
- Limit-, Wartezeit-, KI-Hinweis- und Fehlermeldungen zentral und einmal formulieren.
- Löschen-Dialoge: eigener Prepped-Dialog statt window.confirm (SetAnsicht.tsx:323, ProbeAnsicht.tsx:209, MaturaAnsicht.tsx:250, FrageKnoepfe.tsx:21, Einfach.tsx:103), mit Folge nennen. Auswahllisten vereinheitlichen (native select in StoffHochladen.tsx:239, Karte.tsx, FaecherBausteine.tsx, Begriffsnetz.tsx, puck-config.tsx).
- „An eurer Schule schon“ (7158, 7232, 7325, 7527, 14662) und „(Admin → System → KI)“ aus Schüler-Texten nehmen.
- Rechtstexte nicht angefasst: Einwilligung Tutor (10454-10464), Stoff-Upload (8722-8723), Bildsuche (8857), Quelle Formelsammlung (3335-3336), Altershinweis (9722, 10463): nur REVIEW.

## Was mich an meiner Sicht unsicher macht
- Ich habe Screenshots nicht angesehen; ob Emojis, „Als Nutzer ansehen“-Hinweise und Kosten-Zeilen wirklich Schüler:innen erreichen, ist aus dem Code abgeleitet (Kosten-Schätzung ja, StoffBauKarten.kosten an Bedingung gebunden).
- Gamification (Serie, Joker, Tagesziel) und Lob könnten für 13-Jährige gewünscht sein; ich bewerte nach Markenvorgabe.
- Fachaussagen (Matura-Pause, „Benzen“, Aufgaben mit „immer neue Zahlen“) sind Verdachtsfälle, nicht belegt.
- Ich habe mechanische UI-Beschriftungen (Physik-Regler, Chemie, SQL/Code-Editoren, Puck-Labels) gelesen, aber nicht einzeln gegen den Code geprüft.

## Begriffsliste (dieselbe Sache, mehrere Wörter)
- Unterrichtsmaterial: Stoff (7476, 7488, 8742), Lernstoff (7076, 10455), Material (2096, 2098, 8657), Unterlagen (2097, 8722), Mitschrift (7333, 7535), Heft/Foto (10404). Vorschlag: „Stoff“ (Ergebnis) und „Mitschrift“ (Eingabe).
- Probeschularbeit: Probeschularbeit (7324), Probe-Schularbeit (7506, 7564, 7566, 14768), Probe-SA (7391), Schularbeit (7221), SA (7210).
- Erklär-Funktionen: Erklär's mir (10397, 7473), Erklär's mir zurück (7040, 8609), Erklär's mir anders (9176), Anders erklären (9159, 9174).
- Tutor/KI/Mia: der Tutor (7065), die KI (7475), ich (10392), Mia · KI-Tutor (10420), KI-Tutor (10419).
- Gespräche/Chats: Gespräche (6916, 10423), Chats (10436).
- Anhören: Hörfassung (10595), Podcast (10596, 10607), Vorlesen (10617).
- Erstellen: bauen (7191, 7481), erstellen (7256, 7365), anlegen (7190), starten (7364, 7547), schreibt (10529).
- Lehrer/Lehrkraft: Lehrer (3337, 3344), Lehrkraft (3345 und sonst).
- Version/Fassung: Fassung (2023, 2042), Version (2022, 2024, 2025). Block/Baustein: Block (14030, 14048), Baustein (2006).
- Lernplan: Lernplan rückwärts (7016), Lernplan bis zur Prüfung (7017), Lernplan bis dahin (7039). Merken: Merkzettel (5531), Kurve merken (9270), Merken (9579). Eigenwort Prep-Liste (10150).
- Tipp/Tipps zum Lernen (10127) und Ratgeber (10131). Limit: „Fragen verbraucht“ (2118, 10465), „gestellt“ (7074), „Budget“ (14094).

## Ersatzlos löschen (IDs)
Ganze Texte: 2073, 2075, 2078, 2079, 2113, 3334, 3348, 6999, 7151, 7272, 7375, 7442, 7452, 7453, 7454, 7455, 7457, 7468, 7532, 8582, 8593, 8736, 8737, 8738, 9147, 9478, 10439.
Lob-/Zusatzsätze (Rest bleibt): 7300 („Stark!“), 7394, 10523, 9149 („kein Problem“), 3343 (🎉).
Emoji-Zeichen streichen, Text bleibt: 2094, 2114, 2136, 3329, 3347, 7039, 7568, 8851, 9176, 9184, 9427, 9461, 9468, 9481, 9572, 9573, 10413.
Als Admin-/Interna-Text aus Schüleransicht nehmen (nicht löschen): 8691, 14068, 14664, Ansichtsmodus-Hinweise (6915, 6990, 7045, 7073, 7112, 7159, 7194, 7233, 7326, 7415, 7450, 7551, 14678).

## Zählung
- Geprüfte Strings: 2288 deutsche Korpus-Zeilen (2396 abzüglich 108 englische Hälften).
- Zeilen mit Fund (≠ KEEP): 378 in 132 Funden; KEEP (vorbildlich): 11 Zeilen in 7 Funden; ohne Fund: 1906 Zeilen.
- Funde je Kategorie (Funde / betroffene Zeilen-IDs): SHORTEN 34/63, REWRITE 33/100, DELETE 20/46, MERGE 16/71, RENAME 16/74, REVIEW 13/39, KEEP 7/11, MOVE 0, ADD 0. Priorität: P1 6, P2 48, P3 85.

KEEP (vorbildlich, in JSONL): 7106, 7107, 7113, 7226, 7561, 8764, 9697, 9698, 9699, 10411, 10459.

KEEP-IDS: 1992-2002,2004-2011,2013-2018,2020,2022,2024,2026-2033,2035,2037,2039-2041,2043-2049,2051-2055,2059-2072,2074,2076,2080-2082,2085,2087-2093,2095,2100-2110,2115-2117,2120-2123,2125-2128,2132-2134,3323-3326,3328,3330-3333,3338-3342,3346,3349-3357,3359-3362,3364,5531-5532,5534-5543,6910-6914,6917-6921,6923-6925,6989,6991-6998,7000-7015,7018-7029,7031-7036,7038,7041,7044,7046-7048,7050-7056,7058-7061,7064-7068,7072,7075-7079,7083-7104,7108-7111,7114-7125,7127-7135,7137-7150,7152-7157,7160,7162-7168,7170-7171,7173-7174,7176-7179,7181,7183-7189,7192,7195-7196,7199-7223,7225,7227-7231,7234-7235,7238-7256,7259-7260,7262-7266,7268,7270-7271,7273-7275,7277-7281,7284-7296,7298-7299,7301-7302,7305-7306,7308-7310,7312-7316,7327-7329,7334-7340,7342-7343,7345-7360,7365,7367-7368,7370-7371,7373-7374,7376-7382,7384-7390,7392-7393,7395-7402,7404-7410,7413,7416-7441,7443-7449,7451,7456,7458,7460,7463-7465,7467,7469-7472,7476-7483,7485-7486,7500,7503-7505,7509-7513,7516-7526,7528-7531,7536-7546,7548,7550,7552-7554,7556-7560,7562-7563,7565,7567,7569-7579,8574-8575,8577-8581,8583-8589,8591-8592,8594-8608,8610-8614,8616-8617,8623-8629,8656,8658-8678,8680-8690,8692,8694-8717,8719-8721,8724-8733,8739,8741,8743-8752,8754-8757,8759-8763,8765,8767-8770,8772-8773,8830-8832,8834-8835,8838-8850,8852-8856,8858-9131,9133-9146,9148,9150-9152,9154,9156-9158,9161-9170,9172-9173,9175,9177-9180,9182-9183,9185-9298,9300-9302,9305-9409,9411-9424,9428-9434,9436-9451,9453-9460,9462-9467,9469-9477,9479-9480,9482-9571,9574-9613,9615-9649,9700-9718,9727,10107-10121,10123-10125,10133-10142,10147-10149,10151,10370-10377,10384-10386,10388-10390,10393-10396,10399-10406,10408-10410,10412,10418-10422,10424-10425,10427-10435,10437-10438,10442-10443,10445,10449-10450,10466-10472,10475-10479,10481-10507,10509-10521,10524-10527,10529-10530,10547-10567,10569-10594,10598-10603,10608-10615,10618-10623,10626,10629,10729-10762,10764,10767-10769,10772,14026,14028-14029,14032,14034,14036,14038,14042,14046-14047,14049-14050,14052,14054,14056,14058,14060,14063-14066,14070,14072,14074,14076,14078,14080,14082,14084,14086,14088,14663,14666,14668,14670,14672,14674,14676,14680,14682,14684-14686,14688,14690,14692,14694,14696,14698,14700,14702,14704,14706,14708,14710,14712,14714,14716,14718,14720,14722,14724,14726,14728,14730,14732,14734,14736,14738,14740,14742,14744,14746,14748,14750,14752,14756,14758,14760,14762,14764,14766,14770,14772,14774,14776,14778,14780,14782,14784,14786,14788,14790,14792,14794,14796,14798,14800,14802,14804
