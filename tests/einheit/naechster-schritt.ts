/**
 * „Ergebnis mit nächstem Schritt“ und „Vorher schätzen, nachher staunen“ (lib/naechster-schritt.ts): genau ein Vorschlag,
 * nächstes Thema (Reihenfolge / Wissenslandkarte), wann eine Runde im Übungsmodus fertig ist, Einschätzung gegen Ergebnis.
 *
 *   npx tsx tests/einheit/naechster-schritt.ts
 */
import assert from "node:assert/strict";
import type { Block } from "@/lib/bloecke";
import { einschaetzungVergleichen, erwarteteAufgaben, istKnapp, naechstesThemaWaehlen, rundeFertig, vorschlagWaehlen, wiederholMinuten, type Ziel } from "@/lib/naechster-schritt";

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

const ziel: Ziel = { titel: "Brüche", href: "/mathe/brueche", art: "thema" };
const basis = { ziel, fehlerHref: "/uebungen/fehlerheft/training?fach=mathe", training: true, nochmal: true, neueZahlen: true };

pruefe("100 % → nächstes Thema", () => assert.deepEqual(vorschlagWaehlen({ ...basis, richtig: 8, gesamt: 8 }), { art: "weiter", ziel }));
pruefe("100 % ohne Ziel → nichts", () => assert.equal(vorschlagWaehlen({ ...basis, ziel: null, richtig: 8, gesamt: 8 }), null));
pruefe("1 Fehler → nochmal mit neuen Zahlen", () => assert.deepEqual(vorschlagWaehlen({ ...basis, richtig: 7, gesamt: 8 }), { art: "nochmal", neueZahlen: true }));
pruefe("2 von 3 (1 Fehler) ist knapp", () => assert.equal(istKnapp(2, 3), true));
pruefe("17 von 20 ist knapp", () => assert.equal(istKnapp(17, 20), true));
pruefe("6 von 8 ist nicht knapp", () => assert.equal(istKnapp(6, 8), false));
pruefe("2 Fehler → Fehler-Training, 5 Min.", () =>
  assert.deepEqual(vorschlagWaehlen({ ...basis, richtig: 6, gesamt: 8 }), { art: "fehler", fehler: 2, minuten: 5, href: basis.fehlerHref, training: true }),
);
pruefe("Fehler ohne Fehlerheft → nochmal", () => assert.deepEqual(vorschlagWaehlen({ ...basis, fehlerHref: null, richtig: 2, gesamt: 8 }), { art: "nochmal", neueZahlen: true }));
pruefe("knapp, aber nochmal geht nicht → Fehlerheft", () => assert.equal(vorschlagWaehlen({ ...basis, nochmal: false, richtig: 7, gesamt: 8 })?.art, "fehler"));
pruefe("gar nichts möglich → null", () => assert.equal(vorschlagWaehlen({ richtig: 1, gesamt: 8 }), null));
pruefe("leer → null", () => assert.equal(vorschlagWaehlen({ ...basis, richtig: 0, gesamt: 0 }), null));
pruefe("Minuten: mind. 5, höchstens 20", () => assert.deepEqual([1, 2, 3, 8, 20].map(wiederholMinuten), [5, 5, 8, 20, 20]));

const reihe = ["m/a", "m/b", "m/c", "m/d"];
pruefe("nächstes Thema in der Reihenfolge", () => assert.equal(naechstesThemaWaehlen(reihe, ["m/b"]), "m/c"));
pruefe("mehrere aktuelle → nach dem letzten", () => assert.equal(naechstesThemaWaehlen(reihe, ["m/a", "m/c"]), "m/d"));
pruefe("letztes Thema → keins", () => assert.equal(naechstesThemaWaehlen(reihe, ["m/d"]), null));
pruefe("unbekanntes Thema → keins", () => assert.equal(naechstesThemaWaehlen(reihe, ["x/y"]), null));
pruefe("Wissenslandkarte geht vor", () => assert.equal(naechstesThemaWaehlen(reihe, ["m/a"], [{ themaId: "m/d", brauchtId: "m/a" }]), "m/d"));
pruefe("Kante zu fremdem Thema zählt nicht", () => assert.equal(naechstesThemaWaehlen(reihe, ["m/a"], [{ themaId: "x/z", brauchtId: "m/a" }]), "m/b"));

const bloecke = [
  { id: "q", typ: "quiz", titel: "", fragen: [{ frage: "?", antworten: ["a", "b"], richtig: 0, erklaerung: "" }, { frage: "?", antworten: ["a", "b"], richtig: 1, erklaerung: "" }] },
  { id: "l", typ: "lueckentext", titel: "", text: "Die [[Sonne]] scheint [[hell]]." },
  { id: "t", typ: "text", md: "nur Text" },
] as unknown as Block[];
const erwartet = erwarteteAufgaben(bloecke);
pruefe("erwartete Aufgaben je Baustein", () => assert.deepEqual([...erwartet], [["q", 2], ["l", 2]]));
pruefe("Runde noch nicht fertig", () => assert.equal(rundeFertig(erwartet, [{ blockId: "q", nr: 0, richtig: true }, { blockId: "q", nr: 1, richtig: false }]), null));
pruefe("Runde fertig, letzte Meldung zählt, Varianten nicht", () =>
  assert.deepEqual(
    rundeFertig(erwartet, [
      { blockId: "q", nr: 0, richtig: true },
      { blockId: "q", nr: 1, richtig: false },
      { blockId: "q", nr: 1, richtig: true },
      { blockId: "l", nr: 0, richtig: true },
      { blockId: "l", nr: 1, richtig: false },
      { blockId: "l", nr: 1, richtig: true, variante: true },
    ]),
    { richtig: 3, gesamt: 4 },
  ),
);
pruefe("ohne auswertbare Bausteine nie fertig", () => assert.equal(rundeFertig(new Map(), []), null));

pruefe("unsicher, 7 von 8 → unterschätzt", () => assert.equal(einschaetzungVergleichen("unsicher", 7, 8), "unterschaetzt"));
pruefe("sicher, 3 von 8 → überschätzt", () => assert.equal(einschaetzungVergleichen("sicher", 3, 8), "ueberschaetzt"));
pruefe("sicher, 8 von 8 → passt", () => assert.equal(einschaetzungVergleichen("sicher", 8, 8), "passt"));
pruefe("unsicher, 2 von 8 → passt", () => assert.equal(einschaetzungVergleichen("unsicher", 2, 8), "passt"));
pruefe("geht so, 6 von 8 → passt", () => assert.equal(einschaetzungVergleichen("mittel", 6, 8), "passt"));
pruefe("geht so, 8 von 8 → unterschätzt", () => assert.equal(einschaetzungVergleichen("mittel", 8, 8), "unterschaetzt"));
pruefe("geht so, 1 von 8 → überschätzt", () => assert.equal(einschaetzungVergleichen("mittel", 1, 8), "ueberschaetzt"));
pruefe("nichts gewertet → null", () => assert.equal(einschaetzungVergleichen("sicher", 0, 0), null));

console.log(`${anzahl - fehler} von ${anzahl} Fällen ok`);
if (fehler) process.exit(1);
