/**
 * Bilder-Bausteine „bild_antippen“ und „bilder_quiz“ (lib/bloecke.ts, Schalter bild_antippen / bilder_quiz).
 *
 *   npx tsx tests/einheit/bilder-bausteine.ts
 *
 * Treffer in echten Pixeln (Prozent-Koordinaten, Mindest-Radius), Üben erst ab zwei gesetzten Stellen, Material-ids
 * (auch in Quiz-Antworten), Text-Ersatz, KI-Übernahme (ohne Koordinaten; ohne Bild → Merke-Liste; Antwort-Bild fehlt
 * → Frage weg), Säubern.
 */
import assert from "node:assert/strict";
import { antippenUebbar, antippTreffer, bildAntippenText, bilderQuizFragen, bilderQuizText, blockSchema, kiBloeckeUebernehmen, kiSeiteLesen, leererBlock, verwendeteMaterialien, type Block } from "@/lib/bloecke";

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

const ba = {
  id: "ba",
  typ: "bild_antippen" as const,
  titel: "Pflanzenzelle",
  materialId: 7,
  alt: "Schema einer Pflanzenzelle",
  text: "",
  stellen: [
    { titel: "Zellkern", text: "Steuerzentrale", x: 40, y: 50, r: 6 },
    { titel: "Vakuole", text: "Speicher", x: 70, y: 30, r: 15 },
    { titel: "Zellwand", text: "", x: null, y: null, r: 6 },
  ],
  modus: "beides" as const,
  uebung: "antippen" as const,
};

fall("Schema: Beispiel und leere Bausteine gültig", () => {
  assert.ok(blockSchema.safeParse(ba).success);
  assert.ok(blockSchema.safeParse(leererBlock("bild_antippen")).success);
  assert.ok(blockSchema.safeParse(leererBlock("bilder_quiz")).success);
  assert.ok(!blockSchema.safeParse({ ...ba, stellen: [{ titel: "x", text: "", x: 120, y: 0, r: 6 }] }).success, "x > 100 ungültig");
});

fall("Treffer: im Radius, daneben, Mindest-Radius in Pixeln, nächste Stelle gewinnt", () => {
  // Bild 400 × 300 px: Zellkern bei (160, 150), Radius 6 % von 400 = 24 px
  assert.equal(antippTreffer(ba.stellen, 40, 50, 400, 300), 0);
  assert.equal(antippTreffer(ba.stellen, 45, 50, 400, 300), 0, "20 px daneben ist noch drin");
  assert.equal(antippTreffer(ba.stellen, 48, 50, 400, 300), -1, "32 px daneben ist draußen");
  // Vakuole als Bereich (15 % = 60 px)
  assert.equal(antippTreffer(ba.stellen, 80, 30, 400, 300), 1);
  // auf einem kleinen Handy-Bild (200 px) ist 6 % = 12 px – der Mindest-Radius (22 px) gilt
  assert.equal(antippTreffer(ba.stellen, 49, 50, 200, 150), 0);
  // Stellen ohne Position zählen nicht
  assert.equal(antippTreffer(ba.stellen, 0, 0, 400, 300), -1);
});

fall("Üben erst ab zwei gesetzten Stellen und mit Bild", () => {
  assert.equal(antippenUebbar(ba), true);
  assert.equal(antippenUebbar({ ...ba, modus: "erkunden" }), false);
  assert.equal(antippenUebbar({ ...ba, materialId: 0 }), false);
  assert.equal(antippenUebbar({ ...ba, stellen: ba.stellen.map((s, i) => (i ? { ...s, x: null, y: null } : s)) }), false);
});

const bq: Block = {
  id: "bq",
  typ: "bilder_quiz",
  titel: "Zellen",
  fragen: [
    { frage: "Welche Zelle ist pflanzlich?", materialId: 0, alt: "", antworten: [{ text: "Tierzelle", materialId: 11, alt: "Tierzelle" }, { text: "Pflanzenzelle", materialId: 12, alt: "Pflanzenzelle" }], richtig: 1, erklaerung: "Zellwand!" },
    { frage: "Was zeigt das Bild?", materialId: 13, alt: "Mitochondrium", antworten: [{ text: "Mitochondrium", materialId: 0, alt: "" }, { text: "", materialId: 0, alt: "" }, { text: "Ribosom", materialId: 0, alt: "" }], richtig: 2, erklaerung: "" },
    { frage: "kaputt", materialId: 0, alt: "", antworten: [{ text: "nur eine", materialId: 0, alt: "" }], richtig: 0, erklaerung: "" },
  ],
};

fall("Material-ids: Bild, Frage-Bild und Antwort-Bilder", () => {
  assert.deepEqual(verwendeteMaterialien([ba, bq]).sort((a, b) => a - b), [7, 11, 12, 13]);
});

fall("Quiz-Fragen: leere Antworten weg, richtig neu gezählt, kaputte Frage weg", () => {
  const f = bilderQuizFragen(bq as Extract<Block, { typ: "bilder_quiz" }>);
  assert.equal(f.length, 2);
  assert.equal(f[1].antworten.length, 2);
  assert.equal(f[1].antworten[f[1].richtig].text, "Ribosom");
});

fall("Text-Ersatz: nummerierte Liste bzw. Fragen mit Lösung", () => {
  const t = bildAntippenText(ba);
  assert.match(t, /\[Bild: Schema einer Pflanzenzelle\]/);
  assert.match(t, /1\. Zellkern – Steuerzentrale/);
  assert.match(t, /3\. Zellwand/);
  const q = bilderQuizText(bq as Extract<Block, { typ: "bilder_quiz" }>);
  assert.match(q, /B\) Pflanzenzelle \[Bild: Pflanzenzelle\] \(richtig\)/);
  assert.match(q, /Was zeigt das Bild\? \[Bild: Mitochondrium\]/);
});

fall("KI: Bild aufgelöst → Stellen ohne Koordinaten; ohne Bild → Merke-Liste", () => {
  const roh = {
    titel: "T",
    beschreibung: "",
    hinweis: "",
    bloecke: [
      { typ: "bild_antippen", titel: "Zelle", suche: "plant cell", alt: "Pflanzenzelle", text: "Tipp an", stellen: [{ titel: "Zellkern", text: "a" }, { titel: "Vakuole", text: "b" }], uebung: "zuordnen" },
      { typ: "bild_antippen", titel: "Zelle 2", suche: "x", alt: "", text: "", stellen: [{ titel: "A", text: "" }, { titel: "B", text: "" }], uebung: "antippen" },
    ],
  };
  const g = kiSeiteLesen(roh);
  assert.ok(g.success, "KI-Schema");
  (g.data.bloecke[0] as { materialId?: number }).materialId = 42;
  const [a, b] = kiBloeckeUebernehmen(g.data.bloecke, []);
  assert.equal(a.typ, "bild_antippen");
  if (a.typ === "bild_antippen") {
    assert.equal(a.materialId, 42);
    assert.equal(a.uebung, "zuordnen");
    assert.ok(a.stellen.every((s) => s.x === null && s.y === null), "keine Koordinaten von der KI");
    assert.equal(antippenUebbar(a), false, "erst nach dem Setzen übbar");
  }
  assert.equal(b.typ, "kasten");
  if (b.typ === "kasten") assert.match(b.md, /1\. \*\*A\*\*/);
});

fall("KI: Bilder-Quiz – fehlendes Antwort-Bild ohne Text lässt die Frage weg, Frage-Bild optional", () => {
  const g = kiSeiteLesen({
    titel: "T",
    beschreibung: "",
    hinweis: "",
    bloecke: [
      {
        typ: "bilder_quiz",
        titel: "Zellen",
        fragen: [
          { frage: "Welche ist pflanzlich?", suche: "", alt: "", antworten: [{ text: "", suche: "animal cell", alt: "Tierzelle" }, { text: "", suche: "plant cell", alt: "Pflanzenzelle" }], richtig: 1, erklaerung: "" },
          { frage: "Welche ist pflanzlich (2)?", suche: "", alt: "", antworten: [{ text: "", suche: "animal cell", alt: "Tierzelle" }, { text: "", suche: "plant cell", alt: "Pflanzenzelle" }], richtig: 1, erklaerung: "" },
          { frage: "Was ist das?", suche: "mitochondrion", alt: "Mitochondrium", antworten: [{ text: "Mitochondrium", suche: "", alt: "" }, { text: "Zellkern", suche: "", alt: "" }], richtig: 0, erklaerung: "" },
        ],
      },
    ],
  });
  assert.ok(g.success);
  const q = g.data.bloecke[0] as { fragen: { antworten: { materialId?: number }[]; materialId?: number }[] };
  q.fragen[0].antworten[0].materialId = 1;
  q.fragen[0].antworten[1].materialId = 2;
  q.fragen[1].antworten[0].materialId = 3; // zweites Bild nicht gefunden
  const [b] = kiBloeckeUebernehmen(g.data.bloecke, []);
  assert.equal(b.typ, "bilder_quiz");
  if (b.typ === "bilder_quiz") {
    assert.equal(b.fragen.length, 2);
    assert.deepEqual(b.fragen[0].antworten.map((a) => a.materialId), [1, 2]);
    assert.equal(b.fragen[0].antworten[1].alt, "Pflanzenzelle");
    assert.equal(b.fragen[1].materialId, 0, "Frage-Bild nicht gefunden → Frage ohne Bild");
  }
});

if (fehler) {
  console.log(`\n${fehler} fehlgeschlagen`);
  process.exit(1);
}
console.log("\nalles ok");
