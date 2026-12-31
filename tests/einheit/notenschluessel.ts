/**
 * Notenschlüssel (lib/notenschluessel.ts): ganze und halbe Punkte, Beispiel A (89 / 76 / 63 / 50 %) mit 48 Punkten.
 *
 *   npx tsx tests/einheit/notenschluessel.ts
 */
import assert from "node:assert/strict";
import { ab, noteAusPunkten, schluesselTabelle, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";

let fehler = 0;
let anzahl = 0;
function pruefe(beschreibung: string, f: () => void) {
  anzahl++;
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}
const S = STANDARD_SCHLUESSEL;

// ganze Punkte (bisheriges Verhalten bleibt)
pruefe("ganze Punkte: Grenzen bei 48 Punkten 43 / 37 / 31 / 24", () => assert.deepEqual([1, 2, 3, 4].map((n) => ab(n, 48, S)), [43, 37, 31, 24]));
pruefe("ganze Punkte: 36 → 3, 37 → 2", () => {
  assert.equal(noteAusPunkten(36, 48, S), 3);
  assert.equal(noteAusPunkten(37, 48, S), 2);
});

// halbe Punkte
pruefe("halbe Punkte: Grenzen bei 48 Punkten 43 / 36,5 / 30,5 / 24", () => assert.deepEqual([1, 2, 3, 4].map((n) => ab(n, 48, S, 0.5)), [43, 36.5, 30.5, 24]));
pruefe("halbe Punkte: 36 / 36,5 / 37 → 3 / 2 / 2", () => assert.deepEqual([36, 36.5, 37].map((p) => noteAusPunkten(p, 48, S, 0.5)), [3, 2, 2]));
pruefe("halbe Punkte: 23,5 → 5, 24 → 4", () => assert.deepEqual([23.5, 24].map((p) => noteAusPunkten(p, 48, S, 0.5)), [5, 4]));
pruefe("halbe Punkte: 42,5 → 2, 43 → 1 (89 % = 42,72)", () => assert.deepEqual([42.5, 43].map((p) => noteAusPunkten(p, 48, S, 0.5)), [2, 1]));
pruefe("halbe Punkte: jede Stufe von 0 bis 48 hat genau eine Note, nie schlechter bei mehr Punkten", () => {
  let letzte = 5;
  for (let p = 0; p <= 48; p += 0.5) {
    const n = noteAusPunkten(p, 48, S, 0.5)!;
    assert.ok(n >= 1 && n <= 5 && n <= letzte, `${p}: ${n}`);
    letzte = n;
  }
});
pruefe("halbe Punkte: Tabelle ohne Lücke (bis der einen Note + 0,5 = von der nächsten)", () => {
  const t = schluesselTabelle(48, S, 0.5);
  for (let i = 1; i < t.length; i++) assert.equal(t[i].bis + 0.5, t[i - 1].von);
  assert.equal(t[1].von, 36.5);
  assert.equal(t[2].bis, 36);
});
pruefe("ganze Punkte: Tabelle ohne Lücke", () => {
  const t = schluesselTabelle(48, S);
  for (let i = 1; i < t.length; i++) assert.equal(t[i].bis + 1, t[i - 1].von);
});
pruefe("Punkte über dem Maximum bleiben Sache der Anzeige (Funktion rechnet weiter)", () => assert.equal(noteAusPunkten(49, 48, S, 0.5), 1));

if (fehler) {
  console.error(`${fehler} von ${anzahl} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`notenschluessel: ${anzahl} Prüfungen ok`);
