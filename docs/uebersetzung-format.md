# Datenformat für den Übersetzungs-Trainer (JSON)

Vorbild: `inhalte/latein/christen-im-roemischen-reich/uebersetzen/texte/*.json`.
Nach jeder Änderung: `node scripts/uebersetzung-bauen.mjs <bereich-ordner>` (siehe NEUES-THEMA.md).

Eine Datei pro Text, z. B. `uebersetzen/texte/brand-roms.json`:

```json
{
  "id": "brand-roms",
  "kapitel": "5 A",
  "titel": "Der Brand Roms",
  "seite": 160,
  "quelle": "Tacitus, Annales 15,38 (gekürzt)",
  "einleitung": "2–3 eigene Sätze Hintergrund (Deutsch, du-Form erlaubt, NICHT wörtlich aus dem Buch abschreiben)",
  "saetze": [
    {
      "zeilen": [
        { "e": 0, "typ": "HS", "w": [ TOKEN, TOKEN, ... ] },
        { "e": 1, "typ": "GS (Relativsatz)", "w": [ ... ] }
      ],
      "de": "Musterübersetzung des ganzen Satzes (gutes, schülernahes Deutsch, nah am Latein)",
      "tipps": ["kurzer Tipp 1", "kurzer Tipp 2"],
      "k": [ { "art": "Abl. abs.", "text": "amissis omnibus fortunis", "hinweis": "vorzeitig, konzessiv: obwohl sie … verloren hatten" } ]
    }
  ]
}
```

## Sätze
- Ein Satz endet bei `.` `;` `?` `!` (bei wörtlicher Rede auch innerhalb der Anführungszeichen). Ein „Satz“ darf auch mehrere kurze Redebeiträge enthalten, wenn sie eng zusammenhängen, aber lieber kürzer.
- ALLE Wörter und Satzzeichen des Quelltextes müssen in genau der Reihenfolge vorkommen (das Prüfskript kontrolliert das). Wörter in runden Klammern wie „(est)“ gehören dazu: Token `"t": "(est)"`.

## Zeilen = Einrückmethode
- Jeder Satz wird nach der Einrückmethode in Zeilen zerlegt: Hauptsatz `e: 0`, Gliedsatz/satzwertige Konstruktion 1. Grades `e: 1`, 2. Grades `e: 2` usw. Ein Hauptsatz, der durch einen Gliedsatz unterbrochen wird, geht danach wieder bei `e: 0` weiter (eigene Zeile).
- Wo der Quelltext schon eingerückt ist, diese Einrückung übernehmen (sie stammt aus dem Buch).
- `typ` beschreibt die Zeile: `"HS"`, `"HS (Forts.)"`, `"GS (Relativsatz)"`, `"GS (ut-Satz, final)"`, `"GS (cum-Satz)"`, `"GS (indirekte Frage)"`, `"GS (quod-Satz)"`, `"sK (AcI)"`, `"sK (Abl. abs.)"`, `"sK (PC)"`, `"sK (Gerundium)"`, `"sK (nd-Form)"`, `"sK (NcI)"`, `"sK (hist. Inf.)"` usw. Satzwertige Konstruktionen nur dann als eigene Zeile, wenn sie mehr als ein Wort lang sind oder für das Verständnis wichtig.

## TOKEN
Wort:
```json
{ "t": "Sequitur", "l": "sequi, sequor, secutus sum", "b": "folgen", "f": "3. Sg. Präs. Ind. (Deponens)", "r": "P", "g": 1 }
```
Satzzeichen (inkl. „ “ – ( ) …): `{ "t": "," }` (nur t). Ein Gedankenstrich `–` ist ein eigenes Token.

- `t`: genau wie im Text (Großschreibung wie im Text; Länge-Striche wie „fessā“ übernehmen; KEIN Sternchen).
- `l` (Lernform/Grundform, OHNE Längenzeichen):
  - Nomen: `clades, -is f.`  · Adjektiv: `gravis, -e` bzw. `incertus, -a, -um`
  - Verb: `sequi, sequor, secutus sum`; `accidere, accido, accidi` (Stammformen wie in der Schule, so weit üblich)
  - Pronomen/Partikel: einfach die Grundform (`qui, quae, quod`; `sed`)
- `b`: Bedeutung HIER im Kontext (Deutsch, kurz). Wenn das Buch eine Wortangabe hat, genau diese Bedeutung verwenden. Mehrere Bedeutungen mit „/“ nur wenn sinnvoll.
- `f`: Form bestimmt, deutsche Schulbegriffe, so kurz:
  - Nomen/Adj./Pron.: `Nom. Sg. f.`, `Abl. Pl. n.` (beim Adjektiv auch Steigerung: `Komparativ, Nom. Sg. f.`)
  - Verb finit: `3. Pl. Perf. Ind. Akt.`, `3. Sg. Impf. Konj. Pass.` (Deponens dazuschreiben)
  - Infinitiv: `Inf. Präs. Akt.`, `Inf. Perf. Akt.`, `hist. Inf.`
  - Partizip: `PPP, Nom. Pl. m.`, `PPA (Partizip Präsens), Gen. Pl. f.`, `PFA ...`
  - nd-Formen: `Gerundium, Abl.` / `Gerundiv, Dat. Sg. m.`
  - unveränderlich: `Adverb`, `Präposition (+ Abl.)`, `Konjunktion`, `Subjunktion (+ Konj.)`, `Fragepartikel`, `Interjektion`
- `r` (Satzglied in seinem eigenen Teilsatz), nur einer von:
  - `P` Prädikat (auch Hilfsverb `est`, Prädikatsinfinitiv, hist. Inf.)
  - `PN` Prädikatsnomen
  - `S` Subjekt
  - `O` Objekt (Akk./Dat./Gen.-Objekt)
  - `A` Adverbiale (Orts-/Zeit-/Art-/Grund-…angaben, Präpositionalausdrücke, Abl. abs. als Ganzes)
  - `At` Attribut (Adjektiv-, Genitiv-, Apposition)
  - `K` Konjunktion/Subjunktion/Satzeinleiter (et, sed, nam, quod, ut, cum, quia, dum …)
  - weglassen bei Satzzeichen.
  Präpositionen bekommen dieselbe Rolle wie ihr Ausdruck (meist `A`). Relativpronomen bekommen die Rolle, die sie IM Relativsatz haben (S/O/A).
- `g`: 1, wenn das Wort im Buch mit Sternchen markiert ist (Wortangabe im Buch). Sonst weglassen.

## Musterübersetzung `de`
- Richtiges, flüssiges Deutsch, aber nah am Latein (so wie man es in einer Schularbeit schreiben würde). Wortangaben des Buches verwenden.
- Ergänzungen in eckigen Klammern nur wenn nötig: „[die Menschen]“.

## `tipps` (1–3 pro Satz)
Hilfen, OHNE die Lösung zu verraten: „Such zuerst das Prädikat: sequitur.“, „omnibus ist ein Vergleichsablativ zu gravior.“ …

## `k` (Konstruktionen) – nur wenn der Satz welche hat
AcI, NcI, Abl. abs., PC, nd-Formen, hist. Inf., Vergleichsablativ, indirekte Frage, cum-Satz, ut-Satz, Gerundivum mit esse, verschränkter Relativsatz usw. `hinweis`: wie man es übersetzt (Zeitverhältnis, Sinnrichtung).

## Qualität
Fachlich korrekt bestimmen (Kasus, Tempus, Modus, Diathese). Wenn eine Form mehrdeutig ist, die im Kontext richtige nehmen. Die Daten werden später von Schülerinnen und Schülern zum Lernen für eine Schularbeit benutzt, Fehler wären schlimm.

Prüfen: `node scripts/uebersetzung-bauen.mjs <bereich-ordner>` meldet fehlende Felder.
