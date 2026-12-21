# 15 · Sonderthemen aus Alex' Wünschen (17.12.2026)

Verbindlich ist jeweils die Entscheidung der Chefredaktion in [14-endentscheidung-chefredakteur.md](14-endentscheidung-chefredakteur.md), Abschnitt 3. Die Rollen-Berichte im Anhang enthalten mehr Material, aber auch Vorschläge, die die Chefredaktion verworfen hat. **Wo sich beide widersprechen, gilt Abschnitt 3.**

## Preise-Seite: Plus, Duo, Schularbeits-Pass, Team

Entscheidung: 14 · 3.6. Fertige Seitentexte von oben nach unten und Preisrecherche mit Quellen: [anhang/rollen/r7-conversion.md](anhang/rollen/r7-conversion.md) (Abschnitte „Preise-Seite neu“ und „Preisideen“).

| Plan | Preisidee | Stand im Code |
|---|---|---|
| Gratis | 0 €, Einstieg; 10 Tutor-Fragen am Tag, 3-mal Stoff hochladen im Monat (je bis zu 10 Dateien), keine KI-Übungen, keine Probeschularbeit | gebaut |
| Plus | 6,99 € im Monat; Schuljahr 49 € einmalig, gültig bis 30.6. | Monatsabo gebaut, Bezahlen per Schalter aus |
| Schularbeits-Pass | 3,99 € für 7 Tage | „Preis folgt“ |
| Duo | 9,99 € im Monat für 2 Konten | „Preis folgt“ |
| Team | 14,99 € im Monat für 3–6 Personen | nicht gebaut |
| Schule | Schul-Plan, steht **nicht** auf der Preisseite | gebaut |

Regeln: Kaufknopf nur für Gebautes, kein Monat/Jahr-Umschalter ohne Jahrespreis, keine Streichpreise, „Unter 18 zahlen deine Eltern.“ an jeder Kaufkarte. **„Kurz und ehrlich“ und „Für Schulen und Träger“ fallen weg**, Preisfragen wandern nach `/hilfe#preise`.

Abweichungen von r7, die die Chefredaktion **nicht** übernimmt: „Plus, wenn's ernst wird“ (Slogan-Formel), „Für immer“ beim Gratis-Plan (nicht zusagbar), „3 Lernstapel im Monat“ öffentlich (Begriff nur in der App).

Offen: Team gegen Gratis-Gruppen-Pass ab 10 (Variante A empfohlen), Preispunkte, Duo nur Familie, Startphase-Datum.

## Schulen individuell statt „Eure Schule, eure Farbe“

Entscheidung: 14 · 3.7. Funktionsskizze mit Bestandsaufnahme (was im Code schon geht, was fehlt): [anhang/rollen/a45.md](anhang/rollen/a45.md), Abschnitt „Funktionsskizze“.

- Text neu: „Eure Schule stellt Prepped ein.“ und darunter „Wer dazugehört, ob die KI läuft, Logo und Farbe. Das gilt für alle Schüler:innen und Lehrkräfte eurer Schule.“
- Funktionsname in der App: **Schuleinstellungen** (a45 schlug „Schulprofil“ vor; die Chefredaktion bleibt beim beschreibenden Namen).
- Heute gebaut: Logo, Akzentfarbe mit Kontrastprüfung, Name, KI an/aus, Upload-Größe, Löschfristen, Mitglieder per Mail-Domain oder Code. Nicht gebaut: Subdomain-Routing, eigene Schul-Startseite mit Mitteilungen, Funktionen pro Schule selbst an/aus.
- Die Seite verspricht nur Gebautes. Die Ausbau-Reihenfolge ist offene Frage 8.

## Hilfe und FAQ zusammenlegen

Entscheidung: 14 · 3.8. Vorschlag mit Gliederung: [anhang/rollen/r8-creative.md](anhang/rollen/r8-creative.md), Abschnitt „FAQ und Hilfe zusammenlegen“.

Eine Seite `/hilfe`, `/faq` leitet per 301 auf `/hilfe#fragen`. Abschnitte mit Ankern und Suche, erste Frage „Was passiert nach der Startphase?“. Menüpunkt „Hilfe“ (heute steht oben „FAQ“, Hilfe fehlt im Kopfmenü). Die FAQ wird dabei ausgebaut, vor allem um Preise, Startphase, Sichtbarkeit und Daten.

## Presse ausbauen

Entscheidung: 14 · 3.9. Konzept und Texte: [anhang/rollen/r1-copywriter.md](anhang/rollen/r1-copywriter.md), Abschnitt (a).

Kurzbeschreibung in einem und in drei Sätzen, Fakten, Logo, Screenshots, Kontakt hallo@prepped.at, Social-Handles. Datensatz: „Server und Datenbank liegen in der EU. KI-Anfragen gehen ohne Namen an Anthropic (USA).“ Gründer-Angaben nur nach Alex' OK (offene Frage 5).

## Sponsoring wird „Kooperationen“

Entscheidung: 14 · 3.10. Texte: [anhang/rollen/r1-copywriter.md](anhang/rollen/r1-copywriter.md), Abschnitt (b).

Route `/kooperationen`, `/fuer-firmen` leitet weiter. Unterzeile „Für alle, die mit Prepped etwas für Schüler:innen machen wollen.“, drei Karten, ein Datensatz (keine Schülerdaten an Partner), Knopf zum Kontaktformular mit Thema „Kooperation“.

## „Nie Werbung“ zurücknehmen

Entscheidung: 14 · 3.4. In Marketing, Kooperationen und Mails fällt „Keine Werbung“ weg; auf Über-uns wird daraus „Kein Verkauf von Daten“ (CA-0533/0534, P0). In Datenschutz und Einwilligung bleibt es vorerst und ist REVIEW (offene Frage 7).

## Social-Media-Links

Entscheidung: 14 · 3.11. Platzierung: [anhang/rollen/r1-copywriter.md](anhang/rollen/r1-copywriter.md), Abschnitt (c), und [anhang/rollen/r8-creative.md](anhang/rollen/r8-creative.md), Abschnitt „Social-Media“.

Footer-Icons Instagram (@preppedat), TikTok (@preppedat), LinkedIn (prepped-at), jeweils mit `aria-label` („Prepped auf Instagram“). Handles auf der Presse-Seite. `PROFILE` in `lib/suchmaschinen.ts` um Instagram und TikTok ergänzen. Kontaktseite nur mit Instagram, wenn DMs beantwortet werden (offene Frage 6). Kein „Folge uns“, kein Social-Block in der App.

## Einheitliche Menüs und Dialoge

Entscheidung: 14 · 3.12. Bestand und Textmuster: [anhang/rollen/r2-uxwriter.md](anhang/rollen/r2-uxwriter.md), Abschnitte (a)–(c); Liste der Systemdialoge: [anhang/render/dialoge-nativ.txt](anhang/render/dialoge-nativ.txt).

Alle nativen `<select>` auf `components/Auswahl.tsx`, alle `confirm(` auf einen Prepped-Dialog nach B1–B5 (Titel sagt die Folge, ein Satz zum Verlust, Knöpfe mit Verb, Fokus auf „Abbrechen“, Esc schließt).

## „Wer sieht was“ auf dem Profil

Entscheidung: 14 · 3.13. Der Block darf erst weg, wenn jede Eingabe mit Sichtbarkeit eine eigene Zeile hat und „Nur für dich“ beim Hochladen korrigiert ist (CA-0297, P0). Bis dahin bleibt er, weil er die einzige Stelle ist, die die Sichtbarkeit vollständig erklärt.
