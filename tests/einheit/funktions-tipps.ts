/**
 * Funktions-Tipps: Regeln (lib/funktions-tipps-regeln.ts).
 *
 *   npx tsx tests/einheit/funktions-tipps.ts
 */
import assert from "node:assert/strict";
import { istTippId, tippErlaubt, tippErledigtListe, tippTag } from "@/lib/funktions-tipps-regeln";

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

const jetzt = new Date("2026-12-28T20:00:00Z");
const alt = new Date("2026-12-01T10:00:00Z");
const basis = { gesehen: [] as string[], id: "tutor" as const, jetzt, kontoErstellt: alt, tourGesehen: true };

fall("Tag nach Wiener Zeit (kurz nach Mitternacht schon der nächste Tag)", () => {
  assert.equal(tippTag(new Date("2026-12-28T23:30:00Z")), "20261229");
  assert.equal(tippTag(new Date("2026-12-28T22:30:00Z")), "20261228");
});
fall("normal erlaubt", () => assert.equal(tippErlaubt(basis), true));
fall("Einführung noch nicht gesehen → nein", () => assert.equal(tippErlaubt({ ...basis, tourGesehen: false }), false));
fall("neues Konto (unter 3 Tage) → nein", () => assert.equal(tippErlaubt({ ...basis, kontoErstellt: new Date("2026-12-27T10:00:00Z") }), false));
fall("Tipp schon erledigt → nein", () => assert.equal(tippErlaubt({ ...basis, gesehen: ["tipp-tutor"] }), false));
fall("heute schon ein anderer Tipp erledigt → nein, morgen wieder ja", () => {
  const g = ["tipp-unklar", "tippdatum-20261228"];
  assert.equal(tippErlaubt({ ...basis, gesehen: g }), false);
  assert.equal(tippErlaubt({ ...basis, gesehen: g, jetzt: new Date("2026-12-29T12:00:00Z") }), true);
});
fall("erledigt: Tipp + Tagesmarke, alte Tagesmarke weg, Touren bleiben", () => {
  const neu = tippErledigtListe(["uebungen", "tippdatum-20261227", "tipp-unklar"], "tutor", jetzt);
  assert.deepEqual(neu, ["uebungen", "tipp-unklar", "tipp-tutor", "tippdatum-20261228"]);
});
fall("doppeltes Erledigen ergibt keine Doppelten", () => {
  const e1 = tippErledigtListe([], "tutor", jetzt);
  assert.deepEqual(tippErledigtListe(e1, "tutor", jetzt), e1);
});
fall("nur bekannte Tipp-Namen", () => {
  assert.equal(istTippId("tutor"), true);
  assert.equal(istTippId("hack"), false);
  assert.equal(istTippId(5), false);
});

if (fehler) {
  console.log(`\n${fehler} Fehler`);
  process.exit(1);
}
console.log("\nAlles gut.");
