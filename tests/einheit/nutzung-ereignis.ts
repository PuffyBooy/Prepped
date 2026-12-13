/**
 * Server-Ereignisse für PostHog (lib/nutzung-ereignis.ts): keine IP, nur saubere Merkmale, Dollar auf 4 Stellen.
 *
 *   npx tsx tests/einheit/nutzung-ereignis.ts
 */
import assert from "node:assert/strict";
import { dollarAusMikro, merkmaleSaeubern, serverEreignisNutzlast } from "@/lib/nutzung-ereignis";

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

const zeit = new Date("2026-12-13T10:00:00.000Z");
const n = serverEreignisNutzlast({
  schluessel: "phc_abcdefghijklmnop",
  name: "ki_kosten",
  kennung: "abc123",
  merkmale: { art: "tutor", dollar: 0.0123 },
  installation: "prepped",
  umgebung: "production",
  zeit,
});

pruefe("Grundform", () =>
  assert.deepEqual(n, {
    api_key: "phc_abcdefghijklmnop",
    event: "ki_kosten",
    distinct_id: "abc123",
    timestamp: "2026-12-13T10:00:00.000Z",
    properties: {
      art: "tutor",
      dollar: 0.0123,
      $geoip_disable: true,
      $ip: null,
      $lib: "prepped-server",
      installation: "prepped",
      umgebung: "production",
      quelle_messung: "server",
      $process_person_profile: true,
    },
  }),
);
pruefe("$ip lässt sich nicht von außen setzen", () => {
  const x = serverEreignisNutzlast({ schluessel: "k", name: "e", kennung: "i", merkmale: { $ip: "1.2.3.4", ip: "1.2.3.4" } as never, installation: "p", umgebung: "d", zeit });
  assert.equal(x.properties.$ip, null);
  assert.equal((x.properties as Record<string, unknown>).ip, undefined);
});
pruefe("Freitext fällt weg", () => assert.deepEqual(merkmaleSaeubern({ art: "hallo ich heiße Max" }), {}));
pruefe("E-Mail fällt weg", () => assert.deepEqual(merkmaleSaeubern({ art: "max@example.com" }), {}));
pruefe("langer Text fällt weg", () => assert.deepEqual(merkmaleSaeubern({ art: "a".repeat(61) }), {}));
pruefe("Zahlen, Wahrheitswerte, null bleiben", () => assert.deepEqual(merkmaleSaeubern({ a: 1, b: true, c: null, d: undefined }), { a: 1, b: true, c: null }));
pruefe("NaN fällt weg", () => assert.deepEqual(merkmaleSaeubern({ a: Number.NaN, b: Infinity }), {}));
pruefe("Großbuchstaben-/$-Schlüssel fallen weg", () => assert.deepEqual(merkmaleSaeubern({ Art: "x", $set: "y", ok_1: "z" }), { ok_1: "z" }));
pruefe("Dollar 4 Stellen", () => assert.equal(dollarAusMikro(12_345), 0.0123));
pruefe("Dollar rundet", () => assert.equal(dollarAusMikro(12_350), 0.0124));
pruefe("Dollar groß", () => assert.equal(dollarAusMikro(2_500_000), 2.5));
pruefe("Dollar 0/negativ/NaN", () => {
  assert.equal(dollarAusMikro(0), 0);
  assert.equal(dollarAusMikro(-5), 0);
  assert.equal(dollarAusMikro(Number.NaN), 0);
});

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Nutzung (Server-Ereignis): ${anzahl} Prüfungen ok.`);
