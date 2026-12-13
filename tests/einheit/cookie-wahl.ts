/**
 * Cookie-Einwilligung Version 3 (lib/cookie-wahl.ts): alte „Statistik ja“ (v1, v2) muss neu gefragt werden, alte „nein“ gilt weiter.
 *
 *   npx tsx tests/einheit/cookie-wahl.ts
 */
import assert from "node:assert/strict";
import { wahlLesen, wahlText } from "@/lib/cookie-wahl";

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

pruefe("v1 Statistik ja → neu fragen", () => assert.equal(wahlLesen("1.s1.c1"), null));
pruefe("v1 Statistik ja, Cache nein → neu fragen", () => assert.equal(wahlLesen("1.s1.c0"), null));
pruefe("v1 nur nötige gilt weiter", () => assert.deepEqual(wahlLesen("1.s0.c0"), { statistik: false, cache: false }));
pruefe("v1 nur Cache gilt weiter", () => assert.deepEqual(wahlLesen("1.s0.c1"), { statistik: false, cache: true }));
pruefe("v2 Statistik ja → neu fragen (Statistik umfasst jetzt auch Sentry-Sitzungen und Ladezeiten)", () => assert.equal(wahlLesen("2.s1.c0"), null));
pruefe("v2 nur nötige gilt weiter", () => assert.deepEqual(wahlLesen("2.s0.c0"), { statistik: false, cache: false }));
pruefe("v2 nur Cache gilt weiter", () => assert.deepEqual(wahlLesen("2.s0.c1"), { statistik: false, cache: true }));
pruefe("v3 Statistik ja", () => assert.deepEqual(wahlLesen("3.s1.c0"), { statistik: true, cache: false }));
pruefe("Unsinn", () => assert.equal(wahlLesen("4.s1.c1"), null));
pruefe("leer", () => assert.equal(wahlLesen(undefined), null));
pruefe("schreibt v3", () => assert.equal(wahlText({ statistik: true, cache: true }), "3.s1.c1"));
pruefe("schreibt v3 nur nötige", () => assert.equal(wahlText({ statistik: false, cache: false }), "3.s0.c0"));

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Cookie-Wahl: ${anzahl} Prüfungen ok.`);
