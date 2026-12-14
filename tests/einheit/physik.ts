/**
 * Paket C Physik: Bausteine „bewegung“, „kraefte“, „welle“ (lib/physik.ts, lib/bloecke.ts).
 *
 *   npx tsx tests/einheit/physik.ts
 *
 * Bewegung in Abschnitten (Bremsen bis zum Stillstand, kein Rückwärtsfahren), Kräfte (Summe, schiefe Ebene mit
 * Haftreibung, Gleichgewicht), Welle (Überlagerung, Knoten), Text ohne Schalter, KI-Antworten säubern.
 */
import assert from "node:assert/strict";
import { blockSchema, kiBloeckeUebernehmen, kiSeiteLesen, leererBlock, physikText, type Block } from "@/lib/bloecke";
import { bewegungKennwerte, bewegungStuecke, bewegungZustand, knoten, kraefteRechnen, ueberlagerung, welleAuslenkung, wertText } from "@/lib/physik";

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
const nah = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);

fall("leere Bausteine passen zum Schema", () => {
  for (const t of ["bewegung", "kraefte", "welle"] as const) assert.ok(blockSchema.safeParse(leererBlock(t)).success, t);
});

fall("Bewegung: Vorgabe 0 → 10 m/s → 80 m (Fläche unter v-t)", () => {
  const b = leererBlock("bewegung") as Extract<Block, { typ: "bewegung" }>;
  const st = bewegungStuecke(b.v0, b.abschnitte);
  const k = bewegungKennwerte(st);
  nah(k.dauer, 14);
  nah(k.weg, 80);
  nah(k.vMax, 10);
  nah(k.vEnde, 0);
  nah(bewegungZustand(st, 6).s, 40);
  nah(bewegungZustand(st, 6).v, 10);
});

fall("Bewegung: Bremsen endet im Stillstand (nicht rückwärts)", () => {
  const st = bewegungStuecke(10, [{ art: "bremsen", dauer: 10, a: 5 }]);
  nah(bewegungZustand(st, 10).s, 10);
  nah(bewegungZustand(st, 10).v, 0);
  nah(bewegungZustand(st, 3).a, 0);
  const neg = bewegungStuecke(4, [{ art: "beschleunigt", dauer: 5, a: -2 }]);
  nah(bewegungZustand(neg, 5).s, 4);
});

fall("Kräfte: 40 N nach rechts + 30 N nach oben = 50 N", () => {
  const e = kraefteRechnen({ vorlage: "frei", masse: 0, winkel: 0, reibung: 0, pfeile: [{ name: "F₁", betrag: 40, richtung: 0, fest: false }, { name: "F₂", betrag: 30, richtung: 90, fest: false }] });
  nah(e.res.betrag, 50);
  nah(e.res.richtung, (Math.atan2(30, 40) * 180) / Math.PI);
  assert.equal(e.gleichgewicht, false);
});

fall("Kräfte: Gleichgewicht am Seil (zwei Seile unter 60°)", () => {
  const fg = 5 * 9.81;
  const f = fg / (2 * Math.sin(Math.PI / 3));
  const e = kraefteRechnen({ vorlage: "seil", masse: 5, winkel: 0, reibung: 0, pfeile: [{ name: "F₁", betrag: f, richtung: 60, fest: false }, { name: "F₂", betrag: f, richtung: 120, fest: false }] });
  assert.ok(e.gleichgewicht);
});

fall("Kräfte: schiefe Ebene haftet bei μ ≥ tan α, gleitet sonst", () => {
  const haft = kraefteRechnen({ vorlage: "ebene", masse: 10, winkel: 20, reibung: 0.5, pfeile: [] });
  assert.ok(haft.gleichgewicht && haft.ebene?.haftet);
  nah(haft.ebene!.hangabtrieb, 98.1 * Math.sin((20 * Math.PI) / 180));
  const gleit = kraefteRechnen({ vorlage: "ebene", masse: 10, winkel: 40, reibung: 0.2, pfeile: [] });
  assert.ok(!gleit.gleichgewicht && !gleit.ebene?.haftet);
  const n = 98.1 * Math.cos((40 * Math.PI) / 180);
  nah(gleit.res.betrag, 98.1 * Math.sin((40 * Math.PI) / 180) - 0.2 * n, 1e-6);
  // Tisch: Normalkraft trägt das Gewicht, keine Reibung ohne Zug
  const tisch = kraefteRechnen({ vorlage: "tisch", masse: 2, winkel: 0, reibung: 0.3, pfeile: [] });
  assert.ok(tisch.gleichgewicht && tisch.kraefte.some((k) => k.art === "normal") && !tisch.kraefte.some((k) => k.art === "reibung"));
});

fall("Welle: gegenphasig löscht aus, gleichphasig verdoppelt; Knoten im Abstand λ/2", () => {
  const w = { A: 2, lambda: 2, f: 0.5, phase: 0, A2: 2, phase2: 180 };
  assert.equal(ueberlagerung(w).art, "ausloeschung");
  nah(welleAuslenkung(w, { art: "welle", bereich: 6, zweite: true, stehend: false }, 0.7, 1.3).summe, 0, 1e-9);
  assert.equal(ueberlagerung({ ...w, phase2: 0 }).art, "konstruktiv");
  nah(ueberlagerung({ ...w, phase2: 0 }).amplitude, 4);
  const k = knoten({ ...w, phase2: 0 }, 4);
  assert.deepEqual(k.map((x) => Math.round(x * 1000) / 1000), [0, 1, 2, 3, 4]);
});

fall("Text ohne Schalter: Werte, Ergebnis, Frage mit Lösung", () => {
  const t = physikText(leererBlock("bewegung") as Extract<Block, { typ: "bewegung" }>);
  assert.ok(t.includes("Gesamtweg = 80 m") && t.includes("Lösung: 80 m (± 2)"), t);
  const k = physikText(leererBlock("kraefte") as Extract<Block, { typ: "kraefte" }>);
  assert.ok(k.includes("resultierende Kraft = 50 N"), k);
  const w = physikText(leererBlock("welle") as Extract<Block, { typ: "welle" }>);
  assert.ok(w.includes("c = λ·f = 1 m/s") && w.includes("konstruktiv"), w);
  assert.equal(wertText(-0.0001, "N", 1), "0 N");
});

fall("KI: fehlende Felder ergänzt, Werte begrenzt, unbrauchbare fallen weg", () => {
  const g = kiSeiteLesen({
    titel: "x",
    beschreibung: "",
    hinweis: "",
    bloecke: [
      { typ: "bewegung", titel: "Fahrt", text: "", v0: 99, abschnitte: [{ art: "beschleunigt", dauer: 5, a: 30 }] },
      { typ: "kraefte", titel: "K", vorlage: "frei", pfeile: [{ name: "F", betrag: 10, richtung: 450 }] },
      { typ: "welle", titel: "W", art: "welle", A: 50, lambda: 0, f: 1, phase: 0 },
      { typ: "bewegung", titel: "leer", abschnitte: [] },
    ],
  });
  assert.ok(g.success, JSON.stringify(g.error?.issues?.slice(0, 2)));
  const b = kiBloeckeUebernehmen(g.data!.bloecke, []);
  assert.equal(b.length, 3);
  const bw = b[0] as Extract<Block, { typ: "bewegung" }>;
  assert.equal(bw.v0, 40);
  assert.equal(bw.abschnitte[0].a, 10);
  const kr = b[1] as Extract<Block, { typ: "kraefte" }>;
  assert.equal(kr.pfeile[0].richtung, 90);
  const we = b[2] as Extract<Block, { typ: "welle" }>;
  assert.equal(we.A, 10);
  assert.equal(we.lambda, 0.5);
});

if (fehler) {
  console.log(`\n${fehler} fehlgeschlagen`);
  process.exit(1);
}
console.log("\nalles gut");
