/**
 * „Heute/morgen/übermorgen“ zählt Kalendertage in Wien (lib/zeit.ts kalendertageBis), nicht 24-Stunden-Abstände.
 *
 *   npx tsx tests/einheit/kalendertage.ts
 */
import assert from "node:assert/strict";
import { kalendertageBis, wienZuDate } from "@/lib/zeit";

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
const w = (s: string) => wienZuDate(s) as Date;
const frist = w("2027-01-01T21:03");

pruefe("30.12. 21:05, Frist 1.1. 21:03 → übermorgen (2), nicht morgen", () => assert.equal(kalendertageBis(frist, w("2026-12-30T21:05")), 2));
pruefe("31.12. → morgen (1)", () => assert.equal(kalendertageBis(frist, w("2026-12-31T08:00")), 1));
pruefe("1.1. vor Fristende → heute (0)", () => assert.equal(kalendertageBis(frist, w("2027-01-01T20:00")), 0));
pruefe("1.1. 00:30 → heute (0), obwohl über 20 Stunden", () => assert.equal(kalendertageBis(frist, w("2027-01-01T00:30")), 0));
pruefe("2.1. → vorbei (-1)", () => assert.equal(kalendertageBis(frist, w("2027-01-02T09:00")), -1));
pruefe("Spätabend vor Mitternacht: Frist 00:10 des Folgetags ist morgen", () => assert.equal(kalendertageBis(w("2026-12-31T00:10"), w("2026-12-30T23:50")), 1));
pruefe("Zeitumstellung Frühjahr 2027 (28.3.): 27.3. 12:00 → 28.3. 12:00 ist morgen", () => assert.equal(kalendertageBis(w("2027-03-28T12:00"), w("2027-03-27T12:00")), 1));
pruefe("Zeitumstellung Frühjahr: 27.3. 23:30 → 29.3. 00:10 ist übermorgen", () => assert.equal(kalendertageBis(w("2027-03-29T00:10"), w("2027-03-27T23:30")), 2));
pruefe("Zeitumstellung Herbst 2027 (31.10.): 30.10. 22:00 → 31.10. 01:00 ist morgen", () => assert.equal(kalendertageBis(w("2027-10-31T01:00"), w("2027-10-30T22:00")), 1));

if (fehler) {
  console.error(`${fehler} von ${anzahl} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`kalendertage: ${anzahl} Prüfungen ok`);
