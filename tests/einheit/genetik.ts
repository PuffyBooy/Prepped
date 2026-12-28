/**
 * Genetik zum Üben (Schalter genetik): Kreuzungsquadrat, Phänotypen, Aufgaben, Transkription, Translation, Mutationen.
 *
 *   npx tsx tests/einheit/genetik.ts
 */
import assert from "node:assert/strict";
import {
  BEISPIEL_GENE, auswerten, genotypSortieren, codons, gameten, kreuzAufgabe, kreuzungsquadrat, mutationAuswerten, mutieren, phaenotyp,
  transkribieren, uebersetzen, verhaeltnis,
} from "@/lib/genetik";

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

pruefe("Gameten Aa/Bb", () => assert.deepEqual(gameten(["Aa", "Bb"]), ["AB", "Ab", "aB", "ab"]));
pruefe("Aa × Aa → 1 AA : 2 Aa : 1 aa, Phänotypen 3 : 1", () => {
  const a = auswerten(kreuzungsquadrat(["Aa"], ["Aa"]), "vollstaendig");
  assert.equal(a.gesamt, 4);
  assert.deepEqual(a.genotypen.map((g) => [g.schluessel, g.anzahl]), [["AA", 1], ["Aa", 2], ["aa", 1]]);
  assert.equal(verhaeltnis(a.phaenotypen.map((p) => p.anzahl)), "3 : 1");
});
pruefe("Unvollständige Dominanz: Aa × Aa → 1 : 2 : 1", () => {
  const a = auswerten(kreuzungsquadrat(["Aa"], ["Aa"]), "unvollstaendig");
  assert.equal(verhaeltnis(a.phaenotypen.map((p) => p.anzahl)), "2 : 1 : 1");
  assert.equal(a.phaenotypen[0].text, "rosa");
});
pruefe("Dihybrid AaBb × AaBb → 9 : 3 : 3 : 1", () => {
  const a = auswerten(kreuzungsquadrat(["Aa", "Bb"], ["Aa", "Bb"]), "vollstaendig");
  assert.equal(a.gesamt, 16);
  assert.equal(verhaeltnis(a.phaenotypen.map((p) => p.anzahl)), "9 : 3 : 3 : 1");
  assert.equal(a.phaenotypen[0].text, "violett, rund");
});
pruefe("AA × aa: alle Aa", () => {
  const q = kreuzungsquadrat(["AA"], ["aa"]);
  assert.ok(q.zellen.flat().every((g) => g === "Aa"));
});
pruefe("Genotyp wird Groß vor klein geschrieben", () => assert.equal(genotypSortieren("aA"), "Aa"));
pruefe("Phänotyp je Gen", () => {
  assert.deepEqual(phaenotyp("AaBB", "vollstaendig"), ["dom", "dom"]);
  assert.deepEqual(phaenotyp("aaBb", "unvollstaendig"), ["rez", "mix"]);
});
pruefe("Aufgaben: stabil, Antwort stimmt mit Quadrat überein", () => {
  for (let n = 1; n <= 60; n++)
    for (const m of [1, 2] as const)
      for (const d of ["vollstaendig", "unvollstaendig"] as const) {
        const a = kreuzAufgabe(n, m, d);
        assert.deepEqual(a, kreuzAufgabe(n, m, d));
        const aus = auswerten(kreuzungsquadrat(a.eltern1, a.eltern2), a.dominanz);
        const treffer = aus.phaenotypen.find((p) => p.schluessel === a.gesucht.join("-"));
        assert.equal(treffer?.anzahl, a.zaehler);
        assert.equal(a.prozent, (a.zaehler / a.nenner) * 100);
        assert.ok(aus.phaenotypen.length >= 2 || n === 0);
      }
});
pruefe("Transkription und Translation", () => {
  assert.equal(transkribieren("TACGTG"), "AUGCAC");
  assert.deepEqual(codons("AUGCACGA"), ["AUG", "CAC"]);
  assert.equal(uebersetzen("AUGCACGAAUUUGGCUAA"), "MHEFG*");
  assert.equal(uebersetzen("AUGUAGCAC"), "M*");
});
pruefe("Beispiel-Gene beginnen mit Met und enden mit Stopp", () => {
  for (const g of BEISPIEL_GENE) {
    const k = uebersetzen(transkribieren(g.matrize));
    assert.ok(k.startsWith("M") && k.endsWith("*") && !k.slice(0, -1).includes("*"), g.id);
  }
});
const G = BEISPIEL_GENE[0].matrize; // TAC GTG CTT AAA CCG ATT → M H E F G *
pruefe("Mutationen: gleich", () => assert.equal(mutationAuswerten(G, G).ergebnis, "gleich"));
pruefe("Mutationen: stumm (CTT→CTC = GAA→GAG, beide Glu)", () => {
  const a = mutationAuswerten(G, mutieren(G, "ersatz", 8, "C"));
  assert.equal(a.ergebnis, "stumm");
  assert.equal(a.kette, "MHEFG*");
});
pruefe("Mutationen: missense", () => {
  const a = mutationAuswerten(G, mutieren(G, "ersatz", 4, "A"));
  assert.equal(a.ergebnis, "missense");
  assert.equal(a.ersteAbweichung, 1);
});
pruefe("Mutationen: nonsense (GTG→ATT: CAC→UAA)", () => {
  const a = mutationAuswerten(G, mutieren(mutieren(mutieren(G, "ersatz", 3, "A"), "ersatz", 4, "T"), "ersatz", 5, "T"));
  assert.equal(a.ergebnis, "nonsense");
  assert.equal(a.kette, "M*");
});
pruefe("Mutationen: Stoppverlust", () => {
  const a = mutationAuswerten(G, mutieren(G, "ersatz", 15, "C")); // ATT → CTT: UAA → GAA
  assert.equal(a.ergebnis, "stoppverlust");
});
pruefe("Mutationen: Leserasterverschiebung bei Einfügen und Löschen", () => {
  assert.equal(mutationAuswerten(G, mutieren(G, "einfuegen", 4, "A")).ergebnis, "raster");
  assert.equal(mutationAuswerten(G, mutieren(G, "loeschen", 6)).ergebnis, "raster");
});
pruefe("Mutationen: drei Basen weg/dazu hält das Raster", () => {
  const dazu = mutieren(mutieren(mutieren(G, "einfuegen", 6, "A"), "einfuegen", 6, "A"), "einfuegen", 6, "A");
  assert.equal(mutationAuswerten(G, dazu).ergebnis, "dazu");
  const weg = mutieren(mutieren(mutieren(G, "loeschen", 6), "loeschen", 6), "loeschen", 6);
  assert.equal(mutationAuswerten(G, weg).ergebnis, "weg");
  assert.equal(mutationAuswerten(G, weg).kette, "MHFG*");
});
pruefe("mutieren: ungültige Eingaben ändern nichts", () => {
  assert.equal(mutieren(G, "ersatz", 99, "A"), G);
  assert.equal(mutieren(G, "ersatz", 2, "X"), G);
  assert.equal(mutieren(G, "loeschen", -1), G);
});

console.log(`${anzahl - fehler}/${anzahl} Genetik-Tests ok`);
if (fehler) process.exit(1);
