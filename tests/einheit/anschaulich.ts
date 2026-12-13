/**
 * Anschaulich (Paket A1): Grafik-Bausteine „geometrie“ und „diagramm“ (lib/bloecke.ts, lib/zeichnung-schema.ts).
 *
 *   npx tsx tests/einheit/anschaulich.ts
 *
 * Beispiel-Inhalte zeichenbar, Antworten prüfen (Zahl mit Einheit/Toleranz, Komma, Auswahl), KI-Antworten säubern
 * (fehlende Felder ergänzt, kaputte Grafik fällt allein weg), Text ohne Schalter, Tutor-Schema unverändert nutzbar.
 */
import assert from "node:assert/strict";
import { bildAntwortStimmt, bildLoesung, blockSchema, diagrammAusBlock, diagrammText, einzelBlock, geometrieAusBlock, geometrieStufen, geometrieText, kiBloeckeUebernehmen, kiSeiteLesen, leererBlock, type Block, type BildFrage } from "@/lib/bloecke";
import { zeichnungPruefen } from "@/lib/zeichnung";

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
type Geo = Extract<Block, { typ: "geometrie" }>;
type Dia = Extract<Block, { typ: "diagramm" }>;
const frage = (f: Partial<BildFrage>): BildFrage => ({ text: "?", antwort: "", toleranz: 0, einheit: "", auswahl: [], richtig: 0, erklaerung: "", ...f });

fall("Beispiel-Inhalte passen zum Schema und sind zeichenbar", () => {
  const g = leererBlock("geometrie") as Geo;
  const d = leererBlock("diagramm") as Dia;
  assert.ok(blockSchema.safeParse(g).success && blockSchema.safeParse(d).success);
  assert.ok(geometrieAusBlock(g).success, "Geometrie");
  assert.ok(diagrammAusBlock(d).success, "Diagramm");
  assert.equal(geometrieStufen(g), 1);
});

fall("halb fertige Skizze: speicherbar, unfertige Teile fallen beim Zeichnen weg, falscher Punkt wird genannt", () => {
  const g = { ...(leererBlock("geometrie") as Geo), strecken: [{ von: "A", bis: "", label: "", gestrichelt: false, schritt: 0 }], polygone: [{ ecken: ["A", "B"], gefuellt: true, schritt: 0 }] };
  assert.ok(blockSchema.safeParse(g).success);
  assert.ok(geometrieAusBlock(g).success);
  const kaputt = { ...g, strecken: [{ von: "A", bis: "Z", label: "", gestrichelt: false, schritt: 0 }] };
  const r = geometrieAusBlock(kaputt);
  assert.ok(!r.success && r.error.issues[0].message.includes("Z"));
});

fall("Antworten: Zahl mit Einheit, Komma, Toleranz, Wort, Auswahl", () => {
  const f = frage({ antwort: "35", toleranz: 1, einheit: "°" });
  assert.ok(bildAntwortStimmt(f, "35"));
  assert.ok(bildAntwortStimmt(f, "35°"));
  assert.ok(bildAntwortStimmt(f, " 36 ° "));
  assert.ok(!bildAntwortStimmt(f, "37"));
  assert.ok(!bildAntwortStimmt(f, ""));
  const m = frage({ antwort: "8,9", toleranz: 0.1, einheit: "Mio." });
  assert.ok(bildAntwortStimmt(m, "8,9 Mio."));
  assert.ok(bildAntwortStimmt(m, "9"));
  assert.ok(!bildAntwortStimmt(m, "8,7"));
  assert.ok(bildAntwortStimmt(frage({ antwort: "0,25" }), "1/4"));
  assert.ok(bildAntwortStimmt(frage({ antwort: "Wien" }), "wien"));
  assert.equal(bildLoesung(m), "8,9 Mio. (± 0,1)");
  assert.equal(bildLoesung(frage({ auswahl: ["2000", "2020"], richtig: 1 })), "2020");
});

fall("Fehlerheft: eine Frage pro Grafik, offene Leitfrage zählt nicht", () => {
  const g = leererBlock("geometrie") as Geo;
  assert.deepEqual(einzelBlock(g, 0), { block: g, ganz: true });
  assert.equal(einzelBlock({ ...g, frage: frage({ text: "Was fällt dir auf?" }) }, 0), null);
});

fall("KI: fehlende Felder ergänzt, kaputte Grafik fällt allein weg, Rest der Seite bleibt", () => {
  const roh = {
    titel: "T",
    beschreibung: "",
    hinweis: "",
    bloecke: [
      { typ: "text", md: "Hallo" },
      { typ: "geometrie", titel: "Dreieck", punkte: [{ name: "A", x: 0, y: 0 }, { name: "B", x: 4, y: 0 }, { name: "C", x: 0, y: 3, schritt: 2 }], polygone: [{ ecken: ["A", "B", "C"] }], frage: { text: "Wie lang ist BC?", antwort: "5", einheit: "cm" } },
      { typ: "geometrie", punkte: [{ name: "A", x: 0, y: 0 }], strecken: [{ von: "A", bis: "Z" }] },
      { typ: "diagramm", art: "balken", titel: "Ernte", werte: [{ label: "2010", wert: 3 }, { label: "2020", wert: 5 }], frage: { text: "Wie viel 2020?", auswahl: ["3", "5", ""], richtig: 7 } },
      { typ: "diagramm", art: "kreis", werte: [{ label: "x", wert: -1 }, { label: "y", wert: 2 }] },
      { typ: "geometrie", svg: "<script>", punkte: "kaputt" },
    ],
  };
  const g = kiSeiteLesen(roh);
  assert.ok(g.success, g.success ? "" : JSON.stringify(g.error.issues.slice(0, 3)));
  const bloecke = kiBloeckeUebernehmen(g.data.bloecke, []);
  assert.deepEqual(
    bloecke.map((b) => b.typ),
    ["text", "geometrie", "diagramm"],
  );
  const geo = bloecke[1] as Geo;
  assert.equal(geometrieStufen(geo), 2);
  assert.ok(!("svg" in geo));
  const dia = bloecke[2] as Dia;
  assert.deepEqual(dia.frage.auswahl, ["3", "5"]);
  assert.equal(dia.frage.richtig, 1);
});

fall("Text ohne Schalter: Inhalt, Frage und Lösung", () => {
  const t = geometrieText(leererBlock("geometrie") as Geo);
  assert.ok(t.includes("Strecke AB: a = 4 cm") && t.includes("rechter Winkel bei B") && t.includes("Lösung: 5 cm"), t);
  const d = diagrammText({ ...(leererBlock("diagramm") as Dia), art: "kreis" });
  assert.ok(d.includes("Kreisdiagramm") && d.includes("2020: 8,9 Mio.") && d.includes("%"), d);
});

fall("Tutor-Zeichnungen: dieselben Schemas, Schritt optional", () => {
  const r = zeichnungPruefen({ typ: "geometrie", punkte: [{ name: "A", x: 0, y: 0 }, { name: "B", x: 1, y: 0 }], strecken: [{ von: "A", bis: "B" }] });
  assert.ok(r.ok && r.z.typ === "geometrie" && r.z.strecken[0].schritt === 0);
  assert.ok(zeichnungPruefen({ typ: "diagramm", art: "ablauf", schritte: ["a", "b"] }).ok);
});

console.log(fehler ? `\n${fehler} fehlgeschlagen` : "\nalles ok");
process.exit(fehler ? 1 : 0);
