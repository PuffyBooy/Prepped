/**
 * Ausbau interaktiv: Stolperstellen und Klassen-Puls – die reine Rechnung (lib/stolperstellen-rechnen.ts).
 *
 *   npx tsx tests/einheit/stolperstellen.ts
 *
 * Aufgaben-Nummern auf einer Seite, Stolperstellen erst ab 5 Antworten und 40 % falsch, „meistens …“ nur bei klarer
 * Mehrheit, Fehlernamen, Klassen-Puls erst ab 5 Personen und 3 Übenden.
 */
import assert from "node:assert/strict";
import { leererBlock, type Block } from "@/lib/bloecke";
import { aufgabenNummern, fehlerName, pulsWaehlen, stellenAuswerten, type AntwortZahl } from "@/lib/stolperstellen-rechnen";

let fehler = 0;
function fall(name: string, f: () => void) {
  try {
    f();
    console.log("  ✓", name);
  } catch (e) {
    fehler++;
    console.log("  ✗", name, "\n   ", (e as Error).message);
  }
}

const z = (blockId: string, nr: number, richtig: boolean, anzahl: number, fehlerart: string | null = null): AntwortZahl => ({ quelle: "seite:1", blockId, nr, richtig, fehlerart, anzahl });

fall("Aufgaben-Nummern: Text zählt nicht, mehrteilige Übungen mit Buchstaben", () => {
  const text = { ...leererBlock("text"), id: "t" } as Block;
  const quiz = { ...leererBlock("quiz"), id: "q" } as Extract<Block, { typ: "quiz" }>;
  quiz.fragen = [
    { frage: "A?", antworten: ["1", "2"], richtig: 0, erklaerung: "" },
    { frage: "B?", antworten: ["1", "2"], richtig: 1, erklaerung: "" },
  ];
  const quiz1 = { ...quiz, id: "q1", fragen: [quiz.fragen[0]] };
  const nummer = aufgabenNummern([text, quiz, quiz1]);
  assert.equal(nummer("q", 0), "1a");
  assert.equal(nummer("q", 1), "1b");
  assert.equal(nummer("q1", 0), "2");
  assert.equal(nummer("t", 0), null);
  assert.equal(nummer("gibts-nicht", 0), null);
});

fall("Stolperstelle erst ab 5 Antworten", () => {
  assert.equal(stellenAuswerten([z("a", 0, false, 4)]).length, 0);
  const s = stellenAuswerten([z("a", 0, false, 4), z("a", 0, true, 1)]);
  assert.equal(s.length, 1);
  assert.equal(s[0].prozent, 80);
  assert.equal(s[0].antworten, 5);
});

fall("unter 40 % falsch ist keine Stolperstelle; Reihenfolge nach Anteil", () => {
  assert.equal(stellenAuswerten([z("a", 0, false, 3), z("a", 0, true, 7)]).length, 0);
  const s = stellenAuswerten([z("a", 0, false, 5), z("a", 0, true, 5), z("b", 0, false, 9), z("b", 0, true, 1)]);
  assert.deepEqual(
    s.map((x) => [x.blockId, x.prozent]),
    [
      ["b", 90],
      ["a", 50],
    ],
  );
});

fall("„meistens“ nur bei mindestens 2 und einem Drittel der falschen", () => {
  const s = stellenAuswerten([z("a", 0, false, 5, "vorzeichen"), z("a", 0, false, 2, null), z("a", 0, true, 3)]);
  assert.equal(s[0].meistens, "vorzeichen");
  assert.equal(s[0].prozent, 70);
  const t = stellenAuswerten([z("a", 0, false, 1, "vorzeichen"), z("a", 0, false, 6), z("a", 0, true, 1)]);
  assert.equal(t[0].meistens, null);
});

fall("höchstens 3 Stellen", () => {
  const zeilen = ["a", "b", "c", "d"].flatMap((id) => [z(id, 0, false, 5)]);
  assert.equal(stellenAuswerten(zeilen).length, 3);
});

fall("Fehlernamen Deutsch und Englisch, unbekannt = null", () => {
  assert.equal(fehlerName("vorzeichen"), "Vorzeichen");
  assert.equal(fehlerName("vorzeichen", "en"), "sign errors");
  assert.equal(fehlerName("komma"), "Komma und Zehnerstellen");
  assert.equal(fehlerName("quatsch"), null);
  assert.equal(fehlerName(null), null);
});

fall("Klassen-Puls: erst ab 5 Personen und 3 Übenden, das stärkste Fach", () => {
  assert.equal(pulsWaehlen(4, [{ fach: "mathematik", anzahl: 4 }]), null);
  assert.equal(pulsWaehlen(20, [{ fach: "mathematik", anzahl: 2 }]), null);
  assert.deepEqual(
    pulsWaehlen(20, [
      { fach: "englisch", anzahl: 3 },
      { fach: "mathematik", anzahl: 12 },
    ]),
    { fach: "mathematik", anzahl: 12 },
  );
});

console.log(fehler ? `\n${fehler} fehlgeschlagen` : "\nalles ok");
process.exit(fehler ? 1 : 0);
