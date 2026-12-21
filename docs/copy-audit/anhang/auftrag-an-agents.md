# Copy-Audit prepped.at: gemeinsamer Auftrag für alle Agents

Stand 20.12.2026. Auftraggeber: Alex (Gründer, Schüler in Wien, schreibt Deutsch). Du arbeitest an einem **reinen Analyse-Audit**. **Ändere keinen Code im Repo `/home/user/Prepped`** und committe nichts. Du schreibst nur in `/home/user/copy-audit-work/ergebnisse/`.

## Worum es geht
Alex hat den Verdacht, dass sich in Website und App typische KI-Texte, unnötige Erklärungen, komische Formulierungen, überflüssige Überschriften und Texte eingeschlichen haben, die dort nichts verloren haben. Prüfe **jedes einzelne Wort**, kompromisslos ehrlich, kein Schönreden, keine oberflächliche Rechtschreibprüfung. **Die bevorzugte Lösung darf ausdrücklich sein, einen Text ersatzlos zu löschen.** Ersetze nicht automatisch jeden schlechten Text durch einen anderen.

Prepped ist eine Lern-Plattform für Schüler:innen (ca. 13 bis 19 Jahre, Österreich, AHS/BHS/Mittelschule). Hauptversprechen: Schüler:innen erstellen aus ihrem **eigenen** Unterrichts- und Prüfungsstoff (Heftfotos, Mitschriften, Arbeitsblätter, PDFs) Lernseiten, Übungen, Lernkarten, Probeschularbeiten und individuelle Erklärungen. Der Nutzen soll konkret sein; „KI“ muss nicht in jeder Überschrift stehen. Keine unbelegbaren Versprechen darüber, welche Fragen in der Prüfung kommen oder welche Note jemand erreicht.

## Wo die Texte liegen
- Repo: `/home/user/Prepped` (Next.js, Texte meist in `texte.ts(x)` neben den Seiten als `const de = {…}` + `en`). Nur die **deutsche** Fassung wird geprüft (Englisch ignorieren, außer ein Widerspruch fällt auf).
- **Korpus** (aus dem Code extrahiert, deutsche Strings, mit ID): `/home/user/copy-audit-work/korpus/<bereich>.md`. Zeilenformat `ID | key@zeile | Text`. Die Datei-Überschrift (`## pfad`) ist die Quelle. Gesamtinventar als JSON: `inventar.json` (Felder id, file, key, line, text). Die ID ist die Referenz für alles, was du meldest.
- Bei Unklarheit zum Kontext (wann wird der Text angezeigt, welche Bedingung): öffne die Quelldatei im Repo (nur lesen) und suche die Stelle, an der der Text benutzt wird.
- Gerenderte Seiten und Screenshots: `/home/user/copy-audit-work/bilder/` (Index: `bilder/INDEX.md`, falls schon vorhanden). Ältere App-Screenshots (16.12.): `/mnt/project-files/product-audit/` (Trailing Slash, nicht den ganzen Ordner durchsuchen).
- Vorarbeit, nicht blind übernehmen, sondern prüfen und widersprechen, wo du anderer Meinung bist: `/home/user/Prepped/docs/product-audit/09-text-audit.md` (Glossar G1–G33 vom 16.12.), `05-positionierung-usp.md`. Entscheidungen von dort, die gelten: Hero „Schularbeit am Freitag? Passt.“ bleibt; die Formel „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ ist verworfen.

## Markenstimme (Ziel)
Intelligent, selbstbewusst, modern, direkt, natürlich, sympathisch, kompetent, unkompliziert, vertrauenswürdig, gelegentlich humorvoll, wenn es wirklich passt. Schüler:innen von 13 bis 19 fühlen sich ernst genommen. Österreichisches Schulvokabular („Schularbeit“, „Hausübung“, „Jänner“, „Matura“), kein künstlicher Dialekt. Du-Form.
Vermeide: künstliche Coolness, aufgesetzte Jugendsprache, übertriebene Motivation, Lehrersprache, Behördensprache, Unternehmensfloskeln, generische Startup-Sprache, KI-Begeisterung, komplizierte Begriffe, Infantilisierung.

## Typische KI-/Floskel-Muster (Hinweise, immer im Kontext urteilen; die Herkunft eines Textes nicht technisch behaupten)
Übertriebene Begeisterung, künstliche Emotionalität, unnatürliche Satzkonstruktionen, perfekte Werbesprache, austauschbare Versprechen, Wiederholungen, Adjektivketten, inhaltlich leere Aussagen, unnötige Dreieraufzählungen, künstliche Gegensätze („nicht X, sondern Y“), übermäßige Gedankenstriche, Ausrufezeichen, Emojis, rhetorische Fragen, Motivationssprüche, Anglizismen, übertriebene Personalisierung, erzwungene Jugendsprache, Belehrung, übersetztes Englisch, Erklärung von Selbstverständlichkeiten, Füll-Texte. Beispiele aus Alex' Prompt (nur Hinweise): „Entfalte dein volles Potenzial“, „nächstes Level“, „smarter Lernbegleiter“, „Bereit, durchzustarten?“, „Lernreise“, „Alles, was du brauchst, an einem Ort“, „maßgeschneidert“, „Nahtlos. Intelligent. Individuell.“
Richtung der Beispiele von Alex: „Lade deine Mitschrift hoch.“ statt langem Werbesatz; Übersicht-Satz unter einer eindeutigen Überschrift **ersatzlos entfernen**; Leerzustand „Fotografiere dein Heft oder lade ein PDF hoch.“; Erfolg „8 von 10 richtig.“ statt „Fantastisch!“; Ladezustand „Deine Übungen werden erstellt.“; Bestätigung „Lernstapel löschen?“ mit klarer Konsequenz bei Unumkehrbarem; „Weiterlernen“ statt Begrüßungsprosa.

## Die 16 Fragen an JEDEN Text
1 Warum steht er hier? 2 Konkreter Mehrwert? 3 Braucht der Nutzer das jetzt? 4 Sagt es das Design schon? 5 Wiederholt er eine andere Aussage? 6 Kann er ganz weg? 7 Um mindestens 50 % kürzbar? 8 Würde ein Mensch so schreiben? 9 Versteht ein 13-Jähriger das? 10 Passt er zur Situation? 11 Zur Marke? 12 Sachlich korrekt? 13 Verspricht er etwas, das das Produkt nicht kann (im Code prüfen!)? 14 Lenkt er von der Aufgabe ab? 15 Erst bei Bedarf zeigen? 16 Funktioniert die Oberfläche ohne ihn besser?

## Kategorien (genau eine pro Fund)
KEEP (gut), DELETE (ersatzlos weg), SHORTEN, REWRITE, MOVE (falsche Stelle), MERGE (mehrere zusammenführen), RENAME (Begriff/Bezeichnung), ADD (notwendige Info fehlt), REVIEW (fachliche/rechtliche/technische Prüfung nötig).

## Bewertung problematischer Texte (Skala 1 bis 10)
Sechs Werte, **Richtung beachten**: natuerlich (10 = klingt wie ein Mensch), verstaendlich (10 = ein 13-Jähriger versteht es sofort), relevanz (10 = unverzichtbar an dieser Stelle), praegnanz (10 = kürzer geht nicht), marke (10 = passt perfekt zur Markenstimme), kuenstlich (**10 = wirkt völlig künstlich, schlechtester Wert**; 1 = wirkt nicht künstlich). Nur bei Funden ≠ KEEP angeben.

## Harte Regeln
- Erfinde keine Fundstellen. Zitiere den **Originaltext wörtlich** aus dem Korpus (`orig`). Gib immer die Korpus-ID an (bei Platzhaltern wie `{bis}` den Platzhalter beibehalten).
- Verändere keine fachlichen Aussagen. **Kürze keine notwendigen Datenschutz-/Sicherheitshinweise**, erhalte barrierefreie Beschriftungen (aria-label, alt, title), und **ändere keine Rechtstexte** (Datenschutz, Nutzungsbedingungen, Impressum, Einwilligungstexte): bei Bedarf nur Kategorie REVIEW mit Begründung, kein Ersatztext.
- Gleiche Komponenten/Texte, die mehrfach vorkommen: ein Fund mit allen IDs in `ids`.
- Wo das Produkt etwas nicht kann, steht es im Code: prüfe Versprechen dort (Schalter/Pläne in `lib/schalter.ts`, `lib/plaene*.ts`, Limits). Markiere Widersprüche als `widerspruch`.
- Zitiere nur, was wirklich da ist. Kein Fund ohne Beleg. Nenne so viele Beispiele, wie es tatsächlich gibt, nicht mehr und nicht weniger.
- Schreib deutsch, ehrlich, ohne Floskeln, ohne Gedankenstrich-Ketten, ohne Ausrufezeichen-Inflation. Nutze keine Aufzählungen aus drei Wörtern aus Gewohnheit.

## Sonderthemen von Alex (17.12.), beachten, wenn dein Bereich betroffen ist
1. **Preise-Seite**: soll Pläne **Plus, Duo, Schularbeits-Pass, Team** zeigen; „Schule“ steht dort **nicht**; er will **Preisideen**. Abschnitte wie **„Kurz und ehrlich“** unten auf der Preise-Seite müssen weg.
2. Der Text **„Eure Schule, eure Farbe“** soll weg; Schulen sollen Prepped **viel individueller anpassen** können (als Funktion planen), und das soll besser klingen.
3. Der Bereich **„Für Schulen und Träger“** kann weg.
4. **FAQs** und **Presse**-Seite ausbauen. **/faq und /hilfe** gibt es beide: zusammenlegen? Vorschlag.
5. Aussagen wie **„nie Werbung“** sind nicht so wichtig (kürzen/zurücknehmen).
6. **Sponsoring** soll besser werden und umbenannt werden (**„Kooperationen“**, Alex' Idee; Alternative: „Partner“).
7. **Menüs/Auswahllisten** müssen einheitlich werden (manche eigene Prepped-Menüs, manche Betriebssystem-Auswahl). Mit Fundstelle im Code, wenn du solche findest.
8. **Social-Media-Links** (Instagram @preppedat, TikTok @preppedat, LinkedIn prepped-at) sollen auf die Website (Footer, Presse, Kontakt): Platzierung + Text vorschlagen.
9. Auf der Profilseite soll der Bereich **„Wer sieht was“** entfernt werden (nur planen).

## Ausgabeformat (verbindlich, damit alles zusammengeführt werden kann)
Schreibe **eine JSONL-Datei** `ergebnisse/<dein-kürzel>.jsonl` (eine Zeile = ein JSON-Objekt, UTF-8, gültiges JSON, Anführungszeichen in Texten escapen) mit den Feldern:
`{"ids":[123,124], "datei":"app/preise/texte.tsx", "seite":"Preise", "bereich":"Hero", "kat":"REWRITE", "orig":"…wörtlich…", "problem":"…", "massnahme":"…", "neu":"exakter Ersatztext oder \"\" bei DELETE", "reduziert":"radikal reduzierte Variante oder \"\"", "kurz":"alternative Kurzversion oder \"\"", "begruendung":"…", "prio":"P0|P1|P2|P3", "scores":{"natuerlich":4,"verstaendlich":7,"relevanz":5,"praegnanz":3,"marke":3,"kuenstlich":8}, "muster":["leere Aussage","Dreieraufzählung"], "widerspruch":"optional"}`
`prio`: P0 = falsch/irreführend/peinlich, vor Launch; P1 = deutlich schlechter Text auf viel gesehener Fläche; P2 = Verbesserung; P3 = Geschmack.
Zusätzlich schreibst du `ergebnisse/<kürzel>.md` (max. 1,5 Seiten): dein Gesamturteil aus deiner Rolle, die 5 häufigsten Muster, die wichtigsten Empfehlungen, **was dich an deiner eigenen Sicht unsicher macht**.
Als Fundmenge: alles ≠ KEEP vollständig in die JSONL. Positive Treffer (KEEP) nur, wenn sie wirklich vorbildlich sind (dann `kat":"KEEP"` mit Begründung; das sind die Kandidaten für „die 20 besten bestehenden Texte“).
Außerdem in der .md eine Zeile `GEPRÜFT: <Korpusdateien/Bereiche und ID-Spannen>`, damit klar ist, was du durchgesehen hast und was nicht.

Antworte am Ende nur kurz (Dateipfade + 5 Sätze Kernaussage). Nicht den Inhalt der Dateien wiederholen.
