# 13 · Priorisierte Umsetzungsempfehlung

Reihenfolge nach Schaden, nicht nach Aufwand. Jede Stufe ist ein eigener PR mit Tests. Texte immer **de + en** anlegen (`texte.ts`), sonst fällt die englische Fassung zurück.

## Stufe 0 · Falsche Versprechen und Widersprüche (P0, vor allem anderen)

Diese zwölf Zeilen sagen etwas, das nicht stimmt, oder widersprechen sich. Sie zuerst.

| Nr. | Bereich | Datei | Korpus-IDs | Original | Maßnahme |
|---|---|---|---|---|---|
| CA-0263 | App: Organisation | `app/gruppen/texte.tsx:341` | 4152, 4486 | „Entwurf – nur du siehst das“ | REWRITE: REVIEW (im Code prüfen, ob Entwürfe wirklich nur die Person sieht) |
| CA-0297 | App: Organisation | `app/hochladen/texte.ts:33` | 4494 | „Nur für dich“ | REWRITE: Nicht geteilt |
| CA-0375 | Website | `app/landing-texte.ts:18` | 5207 | „Mach ein “ | REWRITE: Mach ein |
| CA-0376 | Website | `app/landing-texte.ts:19` | 5208 | „Foto vom Stoff“ | REWRITE: Foto vom Stoff |
| CA-0377 | Website | `app/landing-texte.ts:20` | 5209 | „. Prepped baut daraus Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist.“ | REWRITE: . Prepped baut daraus eine Lernseite und Lernkarten. Dann hakst du ab, was du kannst. |
| CA-0438 | Rechtstexte | `app/nutzungsbedingungen/page.tsx:242` | 5831 | „Prepped ist in der Grundversion kostenlos. Zusätzliche Funktionen („Plus“) gibt es derzeit“ | REVIEW: Vor dem Einschalten von Bezahlen alle drei Rechtstexte und die Mails gemeinsam durch eine Rechtsprüfung führen. Startphase/Gründer-Vorteil in den Bedi |
| CA-0445 | Preise/Plan | `app/preise/texte.tsx:16` | 5928, 5950, 5957, 5958, 5968, 5969, 5971 | „Startphase läuft bis {bis} ‖ Pläne ‖ Preise für Plus folgen vor Ende der Startphase ‖ Prei“ | REWRITE: Entscheiden und den Preis jetzt nennen („6,99 € im Monat, bis {kurz} gratis“). Startphase-Datum zwischen Website und App prüfen (zwei Umgebungen oder  |
| CA-0449 | Preise/Plan | `app/preise/texte.tsx:48` | 5954, 5955, 5956 | „Abrechnung (Preise folgen) ‖ Monatlich ‖ Jährlich“ | DELETE: Entfernen, bis es einen Jahrespreis gibt. Dann als echten Umschalter mit beiden Preisen bauen. |
| CA-0533 | Website | `app/ueber-uns/texte.ts:42` | 6948 | „Keine Werbung“ | REWRITE: Kein Verkauf von Daten |
| CA-0534 | Website | `app/ueber-uns/texte.ts:42` | 6949 | „Kein Verkauf von Daten. Server und Datenbank liegen in der EU. Details in der “ | REWRITE: Server und Datenbank liegen in der EU, KI-Anfragen gehen ohne Namen an Anthropic (USA). Details in der |
| CA-0771 | Hilfe/FAQ | `lib/hilfe.ts:16` | 10870 | „Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.“ | REWRITE: Ein Konto legst du mit deiner E-Mail-Adresse an. Hast du einen Code von deiner Lehrkraft, gib ihn dabei ein. |
| CA-0839 | Ratgeber | `lib/ratgeber/artikel/matura-2027-aenderungen.ts:12` | 12632, 12641, 12661, 12750 | „Ab dem Haupttermin 2027 zählt die Jahresnote bei der mündlichen Matura nur noch, wenn du d“ | REVIEW: Fachlich klären, wer recht hat (RIS prüfen), und beide Artikel angleichen oder den Satz im Lernplan auf einen Link zum 2027-Artikel reduzieren. |

Dazu die übrigen Punkte aus [11-widersprueche.md](11-widersprueche.md), vor allem: **ein** Startphase-Datum überall: 30.1.2027 (Alex, 20.12.), Gratis-Umfang auf allen Flächen gleich („3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“, keine KI-Übungen, keine Probeschularbeit), Tutor-Formel „Er gibt dir zuerst einen Tipp, nicht gleich die Lösung.“ überall.

Aufwand: klein, fast nur Texte. Rechtstexte (CA-0438) und Ratgeber (CA-0839) brauchen eine Prüfung, bevor Text geändert wird.

## Stufe 1 · Conversion-Pfad (P1, öffentlich)

In dieser Reihenfolge (Endentscheidung 2.7):

1. Hero-Satz (Teil von Stufe 0).
2. **Ein Code-Feld** bei der Registrierung statt zwei bis drei; das System erkennt die Art des Codes. Braucht etwas Code.
3. **Preisseite neu** nach [15-sonderthemen.md](15-sonderthemen.md): echte Preise nur für Gebautes, kein Monat/Jahr-Umschalter, „Kurz und ehrlich“ und „Für Schulen und Träger“ weg.
4. „Unter 18 zahlen deine Eltern.“ direkt an der Plus-Karte.
5. Kündbarkeit nur so versprechen, wie sie gebaut ist (Kundenportal).
6. Gründer-Angebot einmal, nicht auf jeder Seite.
7. Gesperrte Plus-Funktionen als Textknopf mit Grund statt grauem Schloss.

Danach die übrigen P1-Zeilen der Bereiche [Website](06-aenderungsliste/website.md), [Preise/Plan](06-aenderungsliste/preise-plan.md) und [Registrierung/Onboarding](06-aenderungsliste/registrierung-onboarding.md).

## Stufe 2 · Begriffe durchziehen

Glossar ([08-glossar.md](08-glossar.md)) in einem PR umsetzen, weil sonst gemischte Zustände entstehen: Konto statt Account, Plan statt Abo/Paket, Thementest/Probeschularbeit/Probematura getrennt, Lernstapel nur in der App, öffentlich „Stoff hochladen“, Checkliste statt Prep-Liste, Standardschule statt Hauptschule. Die RENAME-Zeilen (382 IDs) sind dafür die Liste. Achtung: feste Tutor-Startfragen werden per exaktem Text erkannt (`lib/tutor-start.ts`), dort Erkennung und Text gemeinsam ändern.

## Stufe 3 · Hilfe, Tour, Onboarding

- `/faq` in `/hilfe` zusammenführen (301 auf `/hilfe#fragen`), erste Frage „Was passiert nach der Startphase?“.
- Tour: „Wir zeigen dir kurz, wo alles ist.“ statt „in einer Minute“, Schritte kürzen (−40 % Wörter).
- Jede Limit-Meldung sagt, wann es wieder geht.
- Hochladen: Text vor dem Knopf kürzen, Schutzhinweise (KI kann Fehler machen, keine Personen fotografieren) bleiben.

## Stufe 4 · Menüs und Dialoge

Alle nativen `<select>` auf `components/Auswahl.tsx`, alle `confirm(` auf einen Prepped-Dialog nach B1–B5 ([Guide 8.4](../../PREPPED_WRITING_GUIDELINES.md)). Vorher prüfen, dass Auswahl.tsx mit Tastatur und Screenreader funktioniert. Rund 17–21 Dateien mit `<select>`, 73 `confirm(`-Stellen. Liste der Systemdialoge: [anhang/render/dialoge-nativ.txt](anhang/render/dialoge-nativ.txt).

## Stufe 5 · Neue öffentliche Seiten

Presse ausbauen, `/kooperationen` statt Sponsoring/`/fuer-firmen` (mit Weiterleitung), Social-Icons im Footer und `PROFILE` in `lib/suchmaschinen.ts` ergänzen. Neue Seiten in `lib/sitemap-liste.ts` und ggf. `lib/sprache.ts` (SEITEN) eintragen. Details in [15-sonderthemen.md](15-sonderthemen.md).

## Stufe 6 · Kürzungsrunde Marketing (P2)

Startseite, /so-funktionierts, /funktionen, /fuer-schulen, /eltern nach der Ansicht „Radikal reduziert“ im [Artefakt](12-artefakt.md). Doppelte Ablauf-Beschreibungen raus, Slogan-Paare raus.

## Stufe 7 · App-Microcopy, Lehrkraft, Admin, Mails, Ratgeber (P2/P3)

Bereichsweise nach [06-aenderungsliste/](06-aenderungsliste.md). Muster-Funde (nur_muster) brauchen pro Stelle einen eigenen Text; das ist Lektoratsarbeit, keine Suchen-Ersetzen-Aufgabe.

## Stufe 8 · Rechtstexte (REVIEW)

Datenschutz, Nutzungsbedingungen, Einwilligungen und Elterntexte vor dem Einschalten von `bezahlen` gemeinsam prüfen lassen. Dieses Audit hat dort nichts umgeschrieben (offene Frage 7 zu „Keine Werbung“).

## Was vorher entschieden werden muss

Die acht offenen Fragen aus [14-endentscheidung-chefredakteur.md](14-endentscheidung-chefredakteur.md#4-offene-fragen-an-alex). Frage 4 ist beantwortet (Startphase bis 30.1.2027), Stufe 0 und 2–4 können also sofort starten. Stufe 1 (Preise) hängt an Fragen 1–3, Stufe 5 an Fragen 5, 6 und 8.

## Absicherung

- Jede Stufe in einem PR mit Label `alle-tests`; E2E-Tests suchen oft nach exaktem Text, deshalb Tests im selben PR anpassen.
- Neue Texte gegen die Checkliste im Guide (Abschnitt 12) prüfen.
- KI-generierte Texte mit dem Prompt-Block aus Abschnitt 13 des Guides erzeugen.
