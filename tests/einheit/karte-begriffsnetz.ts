/**
 * Paket D: Bausteine „karte“ (lib/karte.ts) und „begriffsnetz“ (lib/begriffsnetz.ts).
 *
 *   npx tsx tests/einheit/karte-begriffsnetz.ts
 *
 * Abstand in km, Bewertung mit Toleranz, Projektion hin und zurück, Ausschnitt, Zeitregler, Range-Kopf,
 * Text ohne Schalter, KI-Antworten säubern; Layout deterministisch und ohne Überlappung (quer und hochkant).
 */
import assert from "node:assert/strict";
import { blockSchema, kiBloeckeUebernehmen, leererBlock, type Block, type KiSeite } from "@/lib/bloecke";
import { abstandKm, AUSSCHNITTE, bereichFuer, karteAlsText, kmText, orteBis, pinBewerten, projektion, rangeLesen } from "@/lib/karte";
import { autoLayout, FLAECHE, lueckenKanten, lueckenKnoten, netzAlsText, netzInFlaeche, netzSaeubern } from "@/lib/begriffsnetz";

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
type Ka = Extract<Block, { typ: "karte" }>;
type Bn = Extract<Block, { typ: "begriffsnetz" }>;
const wien = { lat: 48.2082, lon: 16.3738 };
const graz = { lat: 47.0707, lon: 15.4395 };

fall("Abstand Wien–Graz ≈ 145 km, Text auf Deutsch", () => {
  const km = abstandKm(wien, graz);
  assert.ok(km > 140 && km < 150, String(km));
  assert.equal(kmText(1234.4), "1.234 km");
  assert.equal(kmText(3.44), "3,4 km");
});
fall("Bewertung: richtig / knapp / daneben", () => {
  assert.equal(pinBewerten(20, 25), "richtig");
  assert.equal(pinBewerten(60, 25), "knapp");
  assert.equal(pinBewerten(100, 25), "daneben");
});
fall("Projektion hin und zurück (Österreich, Welt)", () => {
  for (const b of [AUSSCHNITTE.oesterreich, AUSSCHNITTE.welt, AUSSCHNITTE.europa]) {
    const p = projektion(b, 800);
    assert.ok(p.hoehe >= 400 && p.hoehe <= 680, `Höhe ${p.hoehe}`);
    const q = p.punkt(wien.lon, wien.lat);
    const z = p.zurueck(q.x, q.y);
    assert.ok(Math.abs(z.lat - wien.lat) < 1e-6 && Math.abs(z.lon - wien.lon) < 1e-6);
    assert.ok(q.x > 0 && q.x < 800 && q.y > 0 && q.y < p.hoehe);
  }
});
fall("Ausschnitt auto: Orte in Österreich → Österreich, sonst passend mit Rand", () => {
  assert.deepEqual(bereichFuer("auto", [{ ort: "Wien", ...wien, titel: "", text: "" }, { ort: "Graz", ...graz, titel: "", text: "" }]), AUSSCHNITTE.oesterreich);
  const b = bereichFuer("auto", [{ ort: "Paris", lat: 48.86, lon: 2.35, titel: "", text: "" }, { ort: "Rom", lat: 41.9, lon: 12.5, titel: "", text: "" }]);
  assert.ok(b.west < 2.35 && b.ost > 12.5 && b.sued < 41.9 && b.nord > 48.86);
});
fall("Zeitregler: Orte ohne Jahr bleiben, spätere fallen weg", () => {
  const o = (jahr: number | null) => ({ ort: "x", lat: 0, lon: 0, titel: "", text: "", jahr });
  assert.equal(orteBis([o(1500), o(1600), o(null)], 1550).length, 2);
});
fall("Range-Kopf: Anfang-Ende, offen, Suffix, ungültig", () => {
  assert.deepEqual(rangeLesen("bytes=0-99", 1000), { start: 0, ende: 99 });
  assert.deepEqual(rangeLesen("bytes=900-", 1000), { start: 900, ende: 999 });
  assert.deepEqual(rangeLesen("bytes=-100", 1000), { start: 900, ende: 999 });
  assert.deepEqual(rangeLesen("bytes=990-5000", 1000), { start: 990, ende: 999 });
  assert.equal(rangeLesen("bytes=1000-", 1000), "ungueltig");
  assert.equal(rangeLesen(null, 1000), null);
  assert.equal(rangeLesen("items=1-2", 1000), null);
});
fall("Beispiel-Karte passt zum Schema; Text ohne Schalter listet die Orte", () => {
  const k = leererBlock("karte") as Ka;
  assert.ok(blockSchema.safeParse(k).success);
  const t = karteAlsText(k);
  assert.ok(t.includes("**Karte: Landeshauptstädte**") && t.includes("- **Wien – Bundeshauptstadt** (48,21° N, 16,37° O)"), t);
  // leere Zahlfelder aus dem Baukasten (NaN/undefined) brechen das Speichern nicht
  const roh = { ...k, orte: [{ ...k.orte[0], jahr: Number.NaN }], toleranzKm: undefined };
  const g = blockSchema.safeParse(roh);
  assert.ok(g.success && (g.data as Ka).orte[0].jahr === null && (g.data as Ka).toleranzKm === 50);
});
fall("KI: Karte mit kaputtem Ort und Jahr 0, Netz mit unbekanntem Begriff", () => {
  const ki = [
    { typ: "karte", titel: "Kongresse", text: "", modus: "erkunden", ausschnitt: "europa", orte: [{ ort: "Wien", lat: 48.21, lon: 16.37, titel: "Wiener Kongress", text: "…", jahr: 1815 }, { ort: "Nirgendwo", lat: 123, lon: 0, titel: "", text: "", jahr: 0 }, { ort: "Berlin", lat: 52.52, lon: 13.4, titel: "", text: "", jahr: 0 }], toleranzKm: 150, zeitregler: true },
    { typ: "begriffsnetz", titel: "Zelle", text: "", modus: "begriffe", knoten: [{ begriff: "Zelle", luecke: false }, { begriff: " Zellkern ", luecke: true }, { begriff: "Zelle", luecke: false }], kanten: [{ von: "Zelle", nach: "Zellkern", text: "enthält", luecke: false }, { von: "Zelle", nach: "Mitochondrium", text: "x", luecke: false }], ablenker: ["Zellwand", "Zellwand"] },
  ] as unknown as KiSeite["bloecke"];
  const aus = kiBloeckeUebernehmen(ki, []);
  assert.equal(aus.length, 2);
  const k = aus[0] as Ka;
  assert.equal(k.orte.length, 2);
  assert.equal(k.orte[1].jahr, null);
  const n = aus[1] as Bn;
  assert.deepEqual(n.knoten.map((x) => x.begriff), ["Zelle", "Zellkern"]);
  assert.equal(n.kanten.length, 1);
  assert.deepEqual(n.ablenker, ["Zellwand"]);
});
fall("Begriffsnetz: Text „A – Verbindung → B“, Lücken ohne Markierung", () => {
  const b = leererBlock("begriffsnetz") as Bn;
  assert.ok(blockSchema.safeParse(b).success);
  const t = netzAlsText(b);
  assert.ok(t.includes("- Zelle – enthält → Zellkern") && t.includes("- Zellmembran – regelt → Stoffaustausch"), t);
  assert.deepEqual(lueckenKnoten(netzSaeubern(b), "begriffe"), ["Zellkern", "Zellmembran"]);
  const ohne = netzSaeubern({ ...b, knoten: b.knoten.map((k) => ({ ...k, luecke: false })) });
  assert.deepEqual(lueckenKnoten(ohne, "begriffe"), ["Zellkern", "Stoffaustausch"]);
  assert.deepEqual(lueckenKanten(ohne, "verbindungen"), [0, 2]);
});
fall("Layout: deterministisch, in der Fläche, ohne Überlappung (quer und hochkant)", () => {
  const knoten = Array.from({ length: 12 }, (_, i) => ({ begriff: `Begriff ${i}` }));
  const kanten = knoten.slice(1).map((k, i) => ({ von: knoten[Math.floor(i / 2)].begriff, nach: k.begriff, text: "führt zu" }));
  const n = { knoten, kanten: [...kanten, { von: "Begriff 11", nach: "Begriff 0", text: "Kreis" }] };
  const a = autoLayout(n), b = autoLayout(n);
  assert.deepEqual([...a.entries()], [...b.entries()]);
  for (const art of ["quer", "hoch"] as const) {
    const { b: B, kb, kh } = FLAECHE[art];
    const f = netzInFlaeche(a, art);
    const H = f.hoehe;
    assert.ok(H < FLAECHE[art].h * 1.6, `${art}: Höhe ${H}`);
    const p = [...f.p.values()];
    for (const x of p) assert.ok(x.x >= kb / 2 - 0.01 && x.x <= B - kb / 2 + 0.01 && x.y >= kh / 2 - 0.01 && x.y <= H - kh / 2 + 0.01);
    let ueber = 0;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (Math.abs(p[i].x - p[j].x) < kb - 1 && Math.abs(p[i].y - p[j].y) < kh - 1) ueber++;
    assert.equal(ueber, 0, `${art}: ${ueber} Überlappungen`);
  }
});

console.log(fehler ? `\n${fehler} fehlgeschlagen` : "\nalle ok");
process.exit(fehler ? 1 : 0);
