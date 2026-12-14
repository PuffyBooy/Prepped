/**
 * Chemie-Bausteine (Schalter molekuel und reaktionsgleichung): Formel-Parser (lib/chemie/formel.ts), Ausgleichen
 * mit rationaler Gauß-Elimination (lib/chemie/ausgleichen.ts) und Moleküle (lib/chemie/molekuel.ts).
 *
 *   npx tsx tests/einheit/chemie.ts
 */
import assert from "node:assert/strict";
import { formelLesen, formelTextUnicode, hillFormel, type Formel } from "@/lib/chemie/formel";
import { bilanz, gleichungAusgleichen, gleichungLesen, naechsterTipp } from "@/lib/chemie/ausgleichen";
import { molekuelBauen, MOL_VORLAGEN, molVorlage, type Molekuel } from "@/lib/chemie/molekuel";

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
const lies = (s: string): Formel => {
  const g = formelLesen(s);
  if (!g.ok) throw new Error(`„${s}“: ${g.fehler}`);
  return g.formel;
};
const koeff = (l: string[], r: string[]) => {
  const e = gleichungAusgleichen(l, r);
  if (e.status !== "ok") throw new Error(`${l.join(" + ")} → ${r.join(" + ")}: ${e.status} ${"grund" in e ? e.grund : "fehler" in e ? e.fehler : ""}`);
  return e.koeffizienten;
};

/* ---------------- Formel-Parser ---------------- */
pruefe("Fe2O3", () => assert.deepEqual(lies("Fe2O3").atome, { Fe: 2, O: 3 }));
pruefe("Ca(OH)2", () => assert.deepEqual(lies("Ca(OH)2").atome, { Ca: 1, O: 2, H: 2 }));
pruefe("Al2(SO4)3", () => assert.deepEqual(lies("Al2(SO4)3").atome, { Al: 2, S: 3, O: 12 }));
pruefe("CH3COOH zählt zusammen", () => assert.deepEqual(lies("CH3COOH").atome, { C: 2, H: 4, O: 2 }));
pruefe("Hydrat CuSO4·5H2O", () => assert.deepEqual(lies("CuSO4·5H2O").atome, { Cu: 1, S: 1, O: 9, H: 10 }));
pruefe("Hydrat mit * und Leerzeichen", () => assert.deepEqual(lies("CuSO4 * 5 H2O").atome, { Cu: 1, S: 1, O: 9, H: 10 }));
pruefe("Komplex [Cu(NH3)4]SO4", () => assert.deepEqual(lies("[Cu(NH3)4]SO4").atome, { Cu: 1, N: 4, H: 12, S: 1, O: 4 }));
pruefe("Unicode H₂O", () => assert.deepEqual(lies("H₂O").atome, { H: 2, O: 1 }));
pruefe("Ion SO4^2-", () => {
  const f = lies("SO4^2-");
  assert.deepEqual([f.atome, f.ladung], [{ S: 1, O: 4 }, -2]);
});
pruefe("Ion SO₄²⁻ (Unicode)", () => assert.equal(lies("SO₄²⁻").ladung, -2));
pruefe("Ion „SO4 2-“ mit Leerzeichen", () => assert.equal(lies("SO4 2-").ladung, -2));
pruefe("Fe3+ = Eisen(III)-Ion", () => {
  const f = lies("Fe3+");
  assert.deepEqual([f.atome, f.ladung], [{ Fe: 1 }, 3]);
});
pruefe("NH4+ = Ammonium (4 ist Index)", () => {
  const f = lies("NH4+");
  assert.deepEqual([f.atome, f.ladung], [{ N: 1, H: 4 }, 1]);
});
pruefe("Fe^3+ und Fe^+3", () => assert.deepEqual([lies("Fe^3+").ladung, lies("Fe^+3").ladung], [3, 3]));
pruefe("Elektron e-", () => {
  const f = lies("e-");
  assert.deepEqual([f.elektron, f.ladung, f.atome], [true, -1, {}]);
});
pruefe("Zustand (aq)", () => {
  const f = lies("NaCl(aq)");
  assert.deepEqual([f.atome, f.zustand], [{ Na: 1, Cl: 1 }, "aq"]);
});
pruefe("Zustand (s) nach Klammer", () => assert.deepEqual(lies("Ca(OH)2 (s)").atome, { Ca: 1, O: 2, H: 2 }));
pruefe("Anzeige Fe₂O₃, SO₄²⁻, CuSO₄·5H₂O", () => assert.deepEqual([formelTextUnicode("Fe2O3"), formelTextUnicode("SO4^2-"), formelTextUnicode("CuSO4·5H2O"), formelTextUnicode("H2O(l)", true)], ["Fe₂O₃", "SO₄²⁻", "CuSO₄·5H₂O", "H₂O (l)"]));
pruefe("Stücke: tief und hoch", () => assert.deepEqual(lies("Fe3+").stuecke, [{ t: "Fe", art: "n" }, { t: "3+", art: "hoch" }]));
pruefe("Fehler: unbekanntes Element", () => {
  const g = formelLesen("Xy2");
  assert.ok(!g.ok && g.fehler.includes("Xy"));
});
pruefe("Fehler: Kleinbuchstabe", () => assert.ok(!formelLesen("co2").ok));
pruefe("Fehler: Klammer offen", () => assert.ok(!formelLesen("Ca(OH2").ok));
pruefe("Fehler: Klammer zu viel", () => assert.ok(!formelLesen("CaOH)2").ok));
pruefe("Fehler: Koeffizient in der Formel", () => {
  const g = formelLesen("2H2O");
  assert.ok(!g.ok && g.fehler.includes("Koeffizient"));
});
pruefe("Fehler: leer", () => assert.ok(!formelLesen("  ").ok));
pruefe("Co ≠ CO", () => assert.deepEqual([lies("Co").atome, lies("CO").atome], [{ Co: 1 }, { C: 1, O: 1 }]));
pruefe("Hill: C2H6O, H2O, H3N", () => assert.deepEqual([hillFormel({ O: 1, C: 2, H: 6 }), hillFormel({ O: 1, H: 2 }), hillFormel({ N: 1, H: 3 })], ["C2H6O", "H2O", "H3N"]));

/* ---------------- Ausgleichen ---------------- */
pruefe("H2 + O2 → H2O: 2, 1, 2", () => assert.deepEqual(koeff(["H2", "O2"], ["H2O"]), [2, 1, 2]));
pruefe("Fe2O3 + C → Fe + CO2: 2, 3, 4, 3", () => assert.deepEqual(koeff(["Fe2O3", "C"], ["Fe", "CO2"]), [2, 3, 4, 3]));
pruefe("Methan verbrennt: 1, 2, 1, 2", () => assert.deepEqual(koeff(["CH4", "O2"], ["CO2", "H2O"]), [1, 2, 1, 2]));
pruefe("Neutralisation Ca(OH)2 + H3PO4: 3, 2, 1, 6", () => assert.deepEqual(koeff(["Ca(OH)2", "H3PO4"], ["Ca3(PO4)2", "H2O"]), [3, 2, 1, 6]));
pruefe("Hydrat entwässern: 1, 1, 5", () => assert.deepEqual(koeff(["CuSO4·5H2O"], ["CuSO4", "H2O"]), [1, 1, 5]));
pruefe("Glucose-Verbrennung: 1, 6, 6, 6", () => assert.deepEqual(koeff(["C6H12O6", "O2"], ["CO2", "H2O"]), [1, 6, 6, 6]));
pruefe("Ionen: Cu + Ag+ → Cu2+ + Ag: 1, 2, 1, 2", () => assert.deepEqual(koeff(["Cu", "Ag+"], ["Cu2+", "Ag"]), [1, 2, 1, 2]));
pruefe("Permanganat: 1, 5, 8, 1, 5, 4", () => assert.deepEqual(koeff(["MnO4-", "Fe2+", "H+"], ["Mn2+", "Fe3+", "H2O"]), [1, 5, 8, 1, 5, 4]));
pruefe("KMnO4 + HCl: 2, 16, 2, 2, 8, 5", () => assert.deepEqual(koeff(["KMnO4", "HCl"], ["KCl", "MnCl2", "H2O", "Cl2"]), [2, 16, 2, 2, 8, 5]));
pruefe("Teilgleichung mit Elektronen: Fe3+ + e- → Fe2+", () => assert.deepEqual(koeff(["Fe3+", "e-"], ["Fe2+"]), [1, 1, 1]));
pruefe("Zustände stören nicht", () => assert.deepEqual(koeff(["Na(s)", "H2O(l)"], ["NaOH(aq)", "H2(g)"]), [2, 2, 2, 1]));
pruefe("unlösbar: Element nur links", () => {
  const e = gleichungAusgleichen(["H2", "O2"], ["H2"]);
  assert.ok(e.status === "unloesbar" && e.grund.includes("O"));
});
pruefe("mehrdeutig: H2O → H2 + O2 + H2O2", () => assert.equal(gleichungAusgleichen(["H2O"], ["H2", "O2", "H2O2"]).status, "mehrdeutig"));
pruefe("unlösbar: Stoff auf der falschen Seite", () => assert.equal(gleichungAusgleichen(["H2O", "H2"], ["O2"]).status, "unloesbar"));
pruefe("mehrdeutig: H2 + O2 → H2O + H2O2", () => assert.equal(gleichungAusgleichen(["H2", "O2"], ["H2O", "H2O2"]).status, "mehrdeutig"));
pruefe("unlösbar: Ladung passt nicht", () => assert.equal(gleichungAusgleichen(["Fe"], ["Fe2+"]).status, "unloesbar"));
pruefe("Fehler in der Formel mit Stelle", () => {
  const e = gleichungAusgleichen(["H2", "Q2"], ["H2O"]);
  assert.ok(e.status === "fehler" && e.stelle === "links" && e.index === 1);
});
pruefe("Bilanz: grün erst bei 2,1,2", () => {
  const g = gleichungLesen(["H2", "O2"], ["H2O"]);
  assert.ok(g.ok);
  if (!g.ok) return;
  const b1 = bilanz(g.gleichung, [1, 1, 1]);
  assert.deepEqual(b1.zeilen.map((z) => [z.element, z.links, z.rechts, z.ok]), [["H", 2, 2, true], ["O", 2, 1, false]]);
  assert.equal(b1.ausgeglichen, false);
  const b2 = bilanz(g.gleichung, [2, 1, 2]);
  assert.ok(b2.ausgeglichen && b2.kleinste);
  const b3 = bilanz(g.gleichung, [4, 2, 4]);
  assert.ok(b3.ausgeglichen && !b3.kleinste);
});
pruefe("Bilanz mit Ladung", () => {
  const g = gleichungLesen(["Cu", "Ag+"], ["Cu2+", "Ag"]);
  if (!g.ok) throw new Error("lesen");
  const b = bilanz(g.gleichung, [1, 1, 1, 1]);
  assert.deepEqual(b.ladung, { links: 1, rechts: 2, ok: false });
});
pruefe("Tipp: zuerst Fe, H und O zuletzt", () => {
  const g = gleichungLesen(["Fe2O3", "C"], ["Fe", "CO2"]);
  if (!g.ok) throw new Error("lesen");
  assert.deepEqual(naechsterTipp(g.gleichung, [1, 1, 1, 1]), { element: "Fe" });
  assert.deepEqual(naechsterTipp(g.gleichung, [2, 3, 4, 3]), null);
  const h = gleichungLesen(["CH4", "O2"], ["CO2", "H2O"]);
  if (!h.ok) throw new Error("lesen");
  assert.deepEqual(naechsterTipp(h.gleichung, [1, 1, 1, 1]), { element: "H" });
  assert.deepEqual(naechsterTipp(h.gleichung, [1, 1, 1, 2]), { element: "O" });
});

/* ---------------- Moleküle ---------------- */
const bau = (id: string): Molekuel => {
  const v = molVorlage(id);
  if (!v) throw new Error(`Vorlage ${id} fehlt`);
  const e = molekuelBauen(v);
  if (!e.ok) throw new Error(`${id}: ${e.fehler}`);
  return e.molekuel;
};
const abstand = (m: Molekuel, i: number, j: number) => Math.hypot(...[0, 1, 2].map((k) => m.atome[i].p3[k] - m.atome[j].p3[k]));
const winkel = (m: Molekuel, i: number, c: number, j: number) => {
  const a = [0, 1, 2].map((k) => m.atome[i].p3[k] - m.atome[c].p3[k]);
  const b = [0, 1, 2].map((k) => m.atome[j].p3[k] - m.atome[c].p3[k]);
  const cos = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
};
const nachbarn = (m: Molekuel, i: number) => m.bindungen.filter((b) => b.a === i || b.b === i).map((b) => (b.a === i ? b.b : b.a));

pruefe("alle Vorlagen bauen, Summenformel passt", () => {
  for (const v of MOL_VORLAGEN) {
    const e = molekuelBauen(v);
    assert.ok(e.ok, `${v.id}: ${e.ok ? "" : e.fehler}`);
    if (!e.ok) continue;
    assert.equal(e.molekuel.formelPasst, true, `${v.id}: ${v.formel} ≠ ${hillFormel(e.molekuel.formel)}`);
  }
});
pruefe("Wasser: H ergänzt, gewinkelt ~104,5°", () => {
  const m = bau("wasser");
  assert.equal(m.atome.length, 3);
  const o = m.atome.findIndex((a) => a.el === "O");
  const [h1, h2] = nachbarn(m, o);
  const w = winkel(m, h1, o, h2);
  assert.ok(Math.abs(w - 104.5) < 4, `Winkel ${w.toFixed(1)}°`);
  assert.equal(m.atome[o].freiePaare, 2);
});
pruefe("CO2 linear", () => {
  const m = bau("kohlendioxid");
  const c = m.atome.findIndex((a) => a.el === "C");
  const [o1, o2] = nachbarn(m, c);
  assert.ok(winkel(m, o1, c, o2) > 175);
});
pruefe("Methan tetraedrisch ~109,5°", () => {
  const m = bau("methan");
  const c = m.atome.findIndex((a) => a.el === "C");
  const n = nachbarn(m, c);
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(Math.abs(winkel(m, n[i], c, n[j]) - 109.5) < 4, `Winkel ${winkel(m, n[i], c, n[j]).toFixed(1)}°`);
  assert.ok(Math.abs(abstand(m, c, n[0]) - 1.07) < 0.1);
});
pruefe("Ammoniak pyramidal (~107°, 1 freies Paar)", () => {
  const m = bau("ammoniak");
  const n = m.atome.findIndex((a) => a.el === "N");
  const h = nachbarn(m, n);
  assert.ok(Math.abs(winkel(m, h[0], n, h[1]) - 107) < 4);
  assert.equal(m.atome[n].freiePaare, 1);
});
pruefe("Benzol eben (alle C in einer Ebene)", () => {
  const m = bau("benzol");
  const c = m.atome.map((a, i) => i).filter((i) => m.atome[i].el === "C");
  // Abstand jedes C von der Ebene durch drei C
  const [a, b, d] = c.map((i) => m.atome[i].p3);
  const u = [0, 1, 2].map((k) => b[k] - a[k]);
  const v = [0, 1, 2].map((k) => d[k] - a[k]);
  const nrm = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...nrm);
  for (const i of c) {
    const p = m.atome[i].p3;
    const dist = Math.abs(((p[0] - a[0]) * nrm[0] + (p[1] - a[1]) * nrm[1] + (p[2] - a[2]) * nrm[2]) / l);
    assert.ok(dist < 0.15, `C ${i} liegt ${dist.toFixed(2)} Å neben der Ebene`);
  }
});
pruefe("Gruppen: Ethanol Hydroxy, Essigsäure Carboxy, Glycin Amino + Carboxy", () => {
  assert.deepEqual(bau("ethanol").gruppen.map((g) => g.art), ["hydroxy"]);
  assert.deepEqual(bau("essigsaeure").gruppen.map((g) => g.art), ["carboxy"]);
  assert.deepEqual(bau("glycin").gruppen.map((g) => g.art).sort(), ["amino", "carboxy"]);
  assert.deepEqual(bau("aceton").gruppen.map((g) => g.art), ["carbonyl"]);
  assert.deepEqual(bau("wasser").gruppen, []);
});
pruefe("Glucose (Ring): 5 Hydroxy + Ether im Ring", () => {
  const g = bau("glucose").gruppen.map((x) => x.art);
  assert.equal(g.filter((x) => x === "hydroxy").length, 5);
  assert.ok(g.includes("ether"));
});
pruefe("Summenformel falsch angegeben → erkannt", () => {
  const e = molekuelBauen({ atome: [{ el: "C" }, { el: "O" }], bindungen: [{ a: 1, b: 2, ordnung: 1 }], wasserstoff: true, formel: "C2H6O" });
  assert.ok(e.ok && !e.molekuel.formelPasst && hillFormel(e.molekuel.formel) === "CH4O");
});
pruefe("Fehler: Bindung zu Atom, das es nicht gibt", () => assert.ok(!molekuelBauen({ atome: [{ el: "C" }], bindungen: [{ a: 1, b: 5, ordnung: 1 }], wasserstoff: true, formel: "" }).ok));
pruefe("Fehler: unbekanntes Element", () => assert.ok(!molekuelBauen({ atome: [{ el: "Q" }], bindungen: [], wasserstoff: true, formel: "" }).ok));
pruefe("Warnung: zu viele Bindungen am C", () => {
  const e = molekuelBauen({ atome: [{ el: "C" }, { el: "O" }, { el: "O" }, { el: "O" }], bindungen: [{ a: 1, b: 2, ordnung: 2 }, { a: 1, b: 3, ordnung: 2 }, { a: 1, b: 4, ordnung: 1 }], wasserstoff: false, formel: "" });
  assert.ok(e.ok && e.warnungen.some((w) => w.includes("C")));
});
pruefe("eigene 3D-Koordinaten bleiben", () => {
  const e = molekuelBauen({ atome: [{ el: "O", x: 0, y: 0, z: 0 }, { el: "H", x: 0.96, y: 0, z: 0 }, { el: "H", x: -0.24, y: 0.93, z: 0 }], bindungen: [{ a: 1, b: 2, ordnung: 1 }, { a: 1, b: 3, ordnung: 1 }], wasserstoff: true, formel: "H2O" });
  assert.ok(e.ok);
  if (e.ok) assert.deepEqual(e.molekuel.atome[1].p3, [0.96, 0, 0]);
});

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Chemie: ${anzahl} Prüfungen ok.`);
