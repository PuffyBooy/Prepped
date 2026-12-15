/**
 * Schulform (lib/schulform.ts): aus der Schule ableiten, eigene Wahl vor der Schule, stabile Vorsortierung.
 *
 *   npx tsx tests/einheit/schulform.ts
 *
 * Ohne Datenbank: alle Schulen sind erfunden.
 */
import assert from "node:assert/strict";
import { mitMatura, schulformAusSchule, schulformWirksam, technikZuerst, vorneZuerst } from "@/lib/schulform";
import { maturaReihenfolge } from "@/lib/matura";

let anzahl = 0;
let fehler = 0;
function pruefe(name: string, f: () => void) {
  anzahl++;
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${name}\n  ${e instanceof Error ? e.message : e}`);
  }
}

/* ---------- aus dem Schulverzeichnis (schultyp + schulart, lib/schulverzeichnis.ts TYP_TEXT) ---------- */
pruefe("AHS", () => assert.equal(schulformAusSchule({ schultyp: "AHS", schulart: "Allgemeinbildende höhere Schule", name: "BG/BRG Klosterneuburg" }), "ahs"));
pruefe("MS", () => assert.equal(schulformAusSchule({ schultyp: "MS", schulart: "Mittelschule", name: "MS Leopoldstadt" }), "ms"));
pruefe("schultyp klein/mit Leerzeichen", () => assert.equal(schulformAusSchule({ schultyp: " ahs ", name: "Irgendwas" }), "ahs"));
pruefe("BHS Technik → htl", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Berufsbildende Schule (Technik, Gewerbe, Kunst)", name: "Höhere Bundeslehranstalt Mödling" }), "htl"));
pruefe("BHS Technik, privat → htl", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Berufsbildende Schule (Technik, Gewerbe, Kunst), privat", name: "Schule X" }), "htl"));
pruefe("BHS Wirtschaft → hak", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Berufsbildende Schule (Wirtschaft, HAK/HAS)", name: "Bundeshandelsakademie Linz" }), "hak"));
pruefe("BHS wirtschaftliche Berufe → bhs", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Berufsbildende Schule (wirtschaftliche Berufe)", name: "HLW Krems" }), "bhs"));
pruefe("BHS Elementarpädagogik → bhs", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Bildungsanstalt für Elementar-/Sozialpädagogik", name: "BAfEP Wien" }), "bhs"));
pruefe("BHS allgemein, Name HTL → htl", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Berufsbildende mittlere und höhere Schule", name: "HTBLuVA Wiener Neustadt" }), "htl"));
pruefe("BHS allgemein, Name HAK → hak", () =>
  assert.equal(schulformAusSchule({ schultyp: "BHS", schulart: "Berufsbildende mittlere und höhere Schule", name: "BHAK/BHAS Steyr" }), "hak"));

/* ---------- nur am Namen (inoffizielle Schulen) ---------- */
pruefe("Name HTL Spengergasse → htl", () => assert.equal(schulformAusSchule({ name: "HTL Spengergasse" }), "htl"));
pruefe("Name Höhere Technische … → htl", () => assert.equal(schulformAusSchule({ name: "Höhere Technische Lehranstalt Rennweg" }), "htl"));
pruefe("Name BHAK Wien 10 → hak", () => assert.equal(schulformAusSchule({ name: "BHAK Wien 10" }), "hak"));
pruefe("Name Handelsakademie → hak", () => assert.equal(schulformAusSchule({ schultyp: null, schulart: null, name: "Handelsakademie Graz" }), "hak"));
pruefe("Name BRG Wien → ahs", () => assert.equal(schulformAusSchule({ name: "BRG Wien" }), "ahs"));
pruefe("Name Gymnasium → ahs", () => assert.equal(schulformAusSchule({ name: "Akademisches Gymnasium" }), "ahs"));
pruefe("Name Mittelschule → ms", () => assert.equal(schulformAusSchule({ name: "Mittelschule Hallein" }), "ms"));
pruefe("Name ohne Hinweis → null", () => assert.equal(schulformAusSchule({ name: "Schule am See" }), null));
pruefe("„has“ nicht mitten im Wort", () => assert.equal(schulformAusSchule({ name: "Hasenschule" }), null));
pruefe("nichts → null", () => {
  assert.equal(schulformAusSchule(null), null);
  assert.equal(schulformAusSchule(undefined), null);
  assert.equal(schulformAusSchule({}), null);
  assert.equal(schulformAusSchule({ schultyp: "", schulart: "", name: "" }), null);
});

/* ---------- eigene Wahl vor der Schule ---------- */
pruefe("Wahl gewinnt", () => assert.equal(schulformWirksam("hak", "htl"), "hak"));
pruefe("ohne Wahl: Schule", () => assert.equal(schulformWirksam(null, "htl"), "htl"));
pruefe("Wahl undefined: Schule", () => assert.equal(schulformWirksam(undefined, "ms"), "ms"));
pruefe("Wahl „andere“ gewinnt auch", () => assert.equal(schulformWirksam("andere", "ahs"), "andere"));
pruefe("nichts → null", () => assert.equal(schulformWirksam(null, null), null));

/* ---------- Helfer ---------- */
pruefe("technikZuerst nur HTL/HAK", () => {
  assert.ok(technikZuerst("htl") && technikZuerst("hak"));
  assert.ok(!technikZuerst("ahs") && !technikZuerst("bhs") && !technikZuerst("ms") && !technikZuerst(null));
});
pruefe("mitMatura ohne Mittelschule", () => {
  assert.ok(mitMatura("ahs") && mitMatura("htl") && mitMatura("hak") && mitMatura("bhs"));
  assert.ok(!mitMatura("ms") && !mitMatura("andere") && !mitMatura(null));
});

/* ---------- vorneZuerst: stabil, nimmt nichts weg ---------- */
pruefe("vorneZuerst stabil", () => {
  const liste = [
    { n: "a", x: false },
    { n: "b", x: true },
    { n: "c", x: false },
    { n: "d", x: true },
    { n: "e", x: false },
  ];
  const r = vorneZuerst(liste, (e) => e.x);
  assert.deepEqual(r.map((e) => e.n), ["b", "d", "a", "c", "e"]);
  assert.equal(r.length, liste.length);
  assert.deepEqual(liste.map((e) => e.n), ["a", "b", "c", "d", "e"], "Eingabe bleibt unverändert");
});
pruefe("vorneZuerst ohne Treffer / alle Treffer / leer", () => {
  assert.deepEqual(vorneZuerst([1, 2, 3], () => false), [1, 2, 3]);
  assert.deepEqual(vorneZuerst([1, 2, 3], () => true), [1, 2, 3]);
  assert.deepEqual(vorneZuerst([], () => true), []);
});

/* ---------- Matura-Reihenfolge (lib/matura.ts) ---------- */
const MATURA = [{ id: "mathematik-ahs" }, { id: "mathematik-bhs" }, { id: "deutsch" }];
pruefe("Matura: AHS und neutral unverändert", () => {
  for (const f of ["ahs", "ms", "andere", null] as const) assert.deepEqual(maturaReihenfolge(MATURA, f).map((x) => x.id), ["mathematik-ahs", "mathematik-bhs", "deutsch"]);
});
pruefe("Matura: HTL/HAK/BHS – Mathematik (BHS) zuerst", () => {
  for (const f of ["htl", "hak", "bhs"] as const) assert.deepEqual(maturaReihenfolge(MATURA, f).map((x) => x.id), ["mathematik-bhs", "mathematik-ahs", "deutsch"]);
});

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Schulform: ${anzahl} Prüfungen ok.`);
