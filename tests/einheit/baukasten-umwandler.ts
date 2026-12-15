/**
 * Umwandler bloecke ↔ Puck (lib/baukasten/umwandler.ts): verlustfrei hin und zurück.
 *
 *   npx tsx tests/einheit/baukasten-umwandler.ts
 *
 * 1. Einzelfälle: jeder Block-Typ und jeder Layout-Block (auch verschachtelt, doppelte ids, Zusatz-Felder).
 * 2. Alle gespeicherten Seiten aus der Datenbank (DATABASE_URL, sonst die lokale Test-Datenbank):
 *    stoff_seite, stoff_seite_version, stoff_vorschlag, uebungsset, fehlerheft – roh, so wie sie gespeichert sind.
 * 3. Alle Dateien in inhalte/, die Bausteine enthalten (Feld „bloecke“ in einer JSON-Datei).
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { ausPuck, LAYOUT_KOMPONENTEN, zuPuck, type PuckDaten } from "@/lib/baukasten/umwandler";
import { BLOCK_TYPEN, bloeckeFlach, bloeckeSchema, LAYOUT_TYPEN, leererBlock, seitenBloeckeSchema, type Block, type SeitenBlock } from "@/lib/bloecke";

let fehler = 0;
function fall(name: string, f: () => void) {
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${name}\n  ${(e as Error).message.split("\n").slice(0, 12).join("\n  ")}`);
  }
}

/** Puck-Daten prüfen: jede id einmal, nur bekannte Typen, Slots sind Listen */
function puckPruefen(d: PuckDaten) {
  const bekannt = new Set<string>([...BLOCK_TYPEN.map((t) => t.typ), ...LAYOUT_KOMPONENTEN]);
  const ids = new Set<string>();
  const gehe = (liste: unknown) => {
    assert.ok(Array.isArray(liste), "Slot ist keine Liste");
    for (const e of liste as PuckDaten["content"]) {
      assert.ok(bekannt.has(e.type), `unbekannter Puck-Typ ${e.type}`);
      assert.equal(typeof e.props.id, "string");
      assert.ok(!ids.has(e.props.id), `Puck-id doppelt: ${e.props.id}`);
      ids.add(e.props.id);
      const p = e.props as Record<string, unknown>;
      if (e.type === "abschnitt" || e.type === "aufklappen" || e.type === "vorhersage") gehe(p.inhalt);
      if (e.type === "spalten2" || e.type === "spalten3") for (const s of ["spalte1", "spalte2", ...(e.type === "spalten3" ? ["spalte3"] : [])]) gehe(p[s]);
      if (e.type === "raster" || e.type === "tabs") for (const x of p[e.type === "raster" ? "karten" : "tabs"] as { inhalt: unknown }[]) gehe(x.inhalt);
    }
  };
  gehe(d.content);
}

function hinUndZurueck(bloecke: unknown) {
  const puck = zuPuck(bloecke as SeitenBlock[]);
  puckPruefen(puck);
  // wie im Browser: als JSON gespeichert/übertragen
  const zurueck = ausPuck(JSON.parse(JSON.stringify(puck)));
  assert.deepStrictEqual(zurueck, bloecke);
  return puck;
}

/* ------------------------------ 1. Einzelfälle ------------------------------ */

const beispiele: Record<Block["typ"], Block> = {
  ueberschrift: { id: "u1", typ: "ueberschrift", text: "Zellteilung" },
  text: {
    id: "t1",
    typ: "text",
    md: "Die **Mitose** hat $4$ Phasen.\n\n| a | b |\n|---|---|\n| 1 | 2 |",
  },
  kasten: {
    id: "k1",
    typ: "kasten",
    art: "achtung",
    titel: "Wichtig",
    md: "$$a^2+b^2=c^2$$",
  },
  lernkarten: {
    id: "l1",
    typ: "lernkarten",
    titel: "Begriffe",
    karten: [{ vorne: "Zelle", hinten: "kleinste Einheit" }],
  },
  quiz: {
    id: "q1",
    typ: "quiz",
    titel: "",
    fragen: [{ frage: "2+2?", antworten: ["3", "4"], richtig: 1, erklaerung: "" }],
  },
  aufgaben: {
    id: "a1",
    typ: "aufgaben",
    titel: "Üben",
    aufgaben: [
      { frage: "Berechne", loesung: "42", tipps: ["Denk nach"] },
      { frage: "ohne Tipps", loesung: "x" },
    ],
  },
  lueckentext: {
    id: "lt",
    typ: "lueckentext",
    titel: "",
    text: "Die [[Mitose|Zellteilung]] …",
  },
  zuordnen: {
    id: "z1",
    typ: "zuordnen",
    titel: "",
    paare: [
      { links: "A", rechts: "1" },
      { links: "B", rechts: "2" },
    ],
  },
  reihenfolge: {
    id: "r1",
    typ: "reihenfolge",
    titel: "",
    schritte: ["eins", "zwei"],
  },
  richtigfalsch: {
    id: "rf",
    typ: "richtigfalsch",
    titel: "",
    aussagen: [{ aussage: "Erde ist rund", richtig: true, erklaerung: "" }],
  },
  rechnen: {
    id: "re",
    typ: "rechnen",
    titel: "",
    aufgaben: [
      {
        frage: "{a}·{b}",
        variablen: [{ name: "a", min: 1, max: 9, schritt: 1 }],
        ergebnis: "a*b",
        einheit: "m",
        stellen: 2,
        loesung: "{=a*b}",
        tipps: [],
      },
    ],
  },
  fehlersuche: {
    id: "fs",
    typ: "fehlersuche",
    titel: "",
    aufgaben: [{ angabe: "x", schritte: ["a", "b"], fehler: 1, erklaerung: "" }],
  },
  erklaeren: {
    id: "er",
    typ: "erklaeren",
    titel: "",
    fragen: [{ frage: "Warum?", muster: "Darum." }],
  },
  vokabeln: {
    id: "vo",
    typ: "vokabeln",
    titel: "",
    links: "Latein",
    rechts: "Deutsch",
    paare: [{ wort: "amare", bedeutung: "lieben" }],
  },
  schreiben: {
    id: "sc",
    typ: "schreiben",
    titel: "",
    auftrag: "Schreib",
    sprache: "Spanisch",
    minWoerter: 80,
    maxWoerter: 150,
    kriterien: ["Wortschatz"],
  },
  funktion: {
    id: "fu",
    typ: "funktion",
    titel: "",
    text: "",
    terme: [{ term: "k*x+d", name: "f" }],
    regler: [{ name: "k", min: -5, max: 5, schritt: 0.5, start: 1 }],
    xMin: -10,
    xMax: 10,
    yMin: -10,
    yMax: 10,
  },
  bild: { id: "bi", typ: "bild", materialId: 3, beschriftung: "Zelle" },
  video: {
    id: "vi",
    typ: "video",
    materialId: null,
    url: "https://youtu.be/abcdefgh",
    titel: "",
  },
  "video-stelle": {
    id: "vs",
    typ: "video-stelle",
    materialId: 4,
    start: 754,
    titel: "ab 12:34",
  },
  datei: {
    id: "da",
    typ: "datei",
    materialId: 5,
    titel: "Skript",
    anzeigen: true,
  },
  rechenweg: {
    id: "rw",
    typ: "rechenweg",
    titel: "Gleichung",
    aufgabe: "Löse $3x+4=10$",
    schritte: [{ rechnung: "$3x = 6$", warum: "−4 auf beiden Seiten", ergebnis: "3x = 6" }],
  },
  variante: {
    id: "va",
    typ: "variante",
    titel: "",
    aufgabe: "x² {+=-(a+b)}x {+=a*b} = 0",
    variablen: [{ name: "a", min: 1, max: 5, schritt: 1 }],
    ergebnisse: [{ name: "x₁", formel: "a" }],
    einheit: "",
    stellen: 0,
    ganzzahlig: true,
    schritte: [{ rechnung: "x = {a}", warum: "" }],
  },
  graph: { id: "gr", typ: "graph", titel: "", text: "", art: "quadratisch", k: 0, d: 0, a: 1, b: -2, c: -3, xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
  waage: { id: "wa", typ: "waage", titel: "", text: "", links: "3x + 4", rechts: "10" },
  link: {
    id: "li",
    typ: "link",
    url: "https://www.geogebra.org/m/x",
    titel: "",
    text: "",
  },
  // Etappe 13: Fach-Bausteine
  kette: { id: "ke", typ: "kette", titel: "Erster Weltkrieg", glieder: [{ art: "ursache", titel: "Bündnisse", erklaerung: "" }, { art: "folge", titel: "Krieg", erklaerung: "**warum**" }] },
  person: { id: "pe", typ: "person", name: "Joseph II.", zeit: "1741–1790", rolle: "Kaiser", bekannt: "Toleranzpatent", fakten: ["1781"], zitat: "", zitatQuelle: "", achtung: "" },
  vergleich: { id: "ve", typ: "vergleich", titel: "", spalten: [{ titel: "Pro", punkte: ["a"] }, { titel: "Contra", punkte: ["b"] }], fazit: "" },
  zeitquiz: { id: "zq", typ: "zeitquiz", titel: "", ereignisse: [{ datum: "1914", text: "A" }, { datum: "1917", text: "B" }, { datum: "1918", text: "C" }] },
  memo: { id: "me", typ: "memo", titel: "", paare: [{ begriff: "A", erklaerung: "1" }, { begriff: "B", erklaerung: "2" }] },
  quelle: { id: "qu", typ: "quelle", titel: "Q1", text: "„Text“", herkunft: "Franz Joseph, 1914", fragen: [{ frage: "Nenne den Verfasser.", muster: "Franz Joseph" }] },
  beschriftung: { id: "be", typ: "beschriftung", titel: "", form: "schichten", mitte: "Zelle", teile: [{ begriff: "Zellwand", hinweis: "außen" }, { begriff: "Zellkern", hinweis: "innen" }] },
  kreislauf: { id: "kr", typ: "kreislauf", titel: "", kreis: true, schritte: [{ titel: "Verdunsten", text: "" }, { titel: "Regen", text: "" }] },
  // Anschaulich (Paket A1)
  geometrie: { ...(leererBlock("geometrie") as Extract<Block, { typ: "geometrie" }>), id: "ge" },
  diagramm: { ...(leererBlock("diagramm") as Extract<Block, { typ: "diagramm" }>), id: "di", art: "zeitstrahl", ereignisse: [{ zeit: "1914", text: "Krieg" }, { zeit: "1918", text: "Ende" }] },
  // Schalter simulationen
  simulation: { id: "si", typ: "simulation", titel: "Wurf", modell: "wurf", text: "", start: { alpha: 30 }, frage: { frage: "Weite?", antwort: 19.86, toleranz: 0.1, einheit: "m" } },
  // Paket C Physik
  bewegung: { ...(leererBlock("bewegung") as Extract<Block, { typ: "bewegung" }>), id: "bw" },
  kraefte: { ...(leererBlock("kraefte") as Extract<Block, { typ: "kraefte" }>), id: "kr", vorlage: "ebene", masse: 2 },
  welle: { ...(leererBlock("welle") as Extract<Block, { typ: "welle" }>), id: "we", stehend: true },
  // Schalter molekuel / reaktionsgleichung
  molekuel: { ...(leererBlock("molekuel") as Extract<Block, { typ: "molekuel" }>), id: "mo", atome: [{ el: "O", x: 0, y: 0, z: 0 }, { el: "N", ladung: 1 }], finde: "hydroxy" },
  reaktionsgleichung: { id: "rg", typ: "reaktionsgleichung", titel: "", text: "", links: ["H2", "O2"], rechts: ["H2O(l)"], zustaende: true },
  // Schalter code_feld
  code: { ...(leererBlock("code") as Extract<Block, { typ: "code" }>), id: "co", sprache: "javascript", tests: [{ name: "zwei", aufruf: "f(1)", erwartet: "2", sichtbar: false }] },
  // Schalter sql_uebung
  sql: { ...(leererBlock("sql") as Extract<Block, { typ: "sql" }>), id: "sq", pruefung: "SELECT * FROM klasse", reihenfolge: false, tipps: ["Erst JOIN."] },
  // Schalter er_diagramm (mit eigener Position und Beziehungs-Attribut)
  er: { ...(leererBlock("er") as Extract<Block, { typ: "er" }>), id: "er", entitaeten: [{ id: "a", name: "A", attribute: [{ name: "AID", typ: "integer", pk: true }], x: 100, y: 80 }] },
  // Schalter karte und begriffsnetz (Paket D)
  karte: { ...(leererBlock("karte") as Extract<Block, { typ: "karte" }>), id: "ka" },
  begriffsnetz: { ...(leererBlock("begriffsnetz") as Extract<Block, { typ: "begriffsnetz" }>), id: "bn", positionen: [{ begriff: "Zelle", x: 10, y: 50 }] },
  // Schalter bild_antippen, bilder_quiz
  bild_antippen: { id: "ba", typ: "bild_antippen", titel: "Zelle", materialId: 7, alt: "Pflanzenzelle", text: "", stellen: [{ titel: "Zellkern", text: "", x: 40, y: 50, r: 6 }, { titel: "Vakuole", text: "", x: null, y: null, r: 6 }], modus: "beides", uebung: "antippen" },
  bilder_quiz: { id: "bq", typ: "bilder_quiz", titel: "", fragen: [{ frage: "Welche?", materialId: 0, alt: "", antworten: [{ text: "A", materialId: 7, alt: "a" }, { text: "B", materialId: 8, alt: "b" }], richtig: 1, erklaerung: "" }] },
};

for (const { typ } of BLOCK_TYPEN) {
  fall(`Block ${typ}`, () => {
    const b = beispiele[typ];
    assert.ok(seitenBloeckeSchema.safeParse([b]).success, "Beispiel passt nicht zum Schema");
    const puck = hinUndZurueck([b]);
    assert.equal(puck.content[0].type, typ);
    hinUndZurueck([leererBlock(typ, 7)]);
  });
}
assert.equal(Object.keys(beispiele).length, BLOCK_TYPEN.length);

const kinder = (p: string): SeitenBlock[] => [
  { id: `${p}-u`, typ: "ueberschrift", text: p },
  { id: `${p}-t`, typ: "text", md: `Text ${p}` },
];
const layouts: Record<string, { block: SeitenBlock; puckTyp: string }> = {
  abschnitt: {
    block: {
      id: "ab",
      typ: "abschnitt",
      titel: "Grundlagen",
      bloecke: kinder("ab"),
    },
    puckTyp: "abschnitt",
  },
  "spalten (2)": {
    block: {
      id: "s2",
      typ: "spalten",
      spalten: [{ bloecke: kinder("s2a") }, { bloecke: [] }],
    },
    puckTyp: "spalten2",
  },
  "spalten (3)": {
    block: {
      id: "s3",
      typ: "spalten",
      spalten: [{ bloecke: kinder("s3a") }, { bloecke: kinder("s3b") }, { bloecke: kinder("s3c") }],
    },
    puckTyp: "spalten3",
  },
  raster: {
    block: {
      id: "ra",
      typ: "raster",
      karten: [
        { titel: "A", bloecke: kinder("raa") },
        { titel: "B", bloecke: [] },
      ],
    },
    puckTyp: "raster",
  },
  tabs: {
    block: {
      id: "ta",
      typ: "tabs",
      tabs: [
        { titel: "Theorie", bloecke: kinder("tat") },
        { titel: "Übung", bloecke: [beispiele.quiz] },
      ],
    },
    puckTyp: "tabs",
  },
  aufklappen: {
    block: {
      id: "au",
      typ: "aufklappen",
      titel: "Lösung",
      offen: false,
      bloecke: kinder("au"),
    },
    puckTyp: "aufklappen",
  },
  vorhersage: {
    block: {
      id: "vo",
      typ: "vorhersage",
      frage: "Was passiert, wenn man k vergrößert?",
      antworten: ["steiler", "flacher"],
      richtig: 0,
      erklaerung: "Weil k die **Steigung** ist.",
      bloecke: kinder("vo"),
    },
    puckTyp: "vorhersage",
  },
};
for (const [name, { block, puckTyp }] of Object.entries(layouts)) {
  fall(`Layout ${name}`, () => {
    const seite = [beispiele.ueberschrift, block, beispiele.text];
    assert.ok(seitenBloeckeSchema.safeParse(seite).success, "Layout passt nicht zum Schema");
    const puck = hinUndZurueck(seite);
    assert.equal(puck.content[1].type, puckTyp);
    // alte Anzeigen: Kinder der Reihe nach
    const flach = bloeckeSchema.parse(seite);
    assert.deepStrictEqual(flach, bloeckeFlach(seite));
    assert.ok(flach.every((b) => !LAYOUT_TYPEN.some((l) => l.typ === (b.typ as string))));
    assert.equal(flach[0].id, "u1");
    assert.equal(flach.at(-1)!.id, "t1");
  });
}
for (const { typ } of LAYOUT_TYPEN)
  assert.ok(
    Object.values(layouts).some((l) => l.block.typ === typ),
    `kein Fall für Layout ${typ}`,
  );

fall("verschachtelte Layouts", () => {
  const seite: SeitenBlock[] = [
    {
      id: "aussen",
      typ: "tabs",
      tabs: [
        {
          titel: "1",
          bloecke: [
            {
              id: "sp",
              typ: "spalten",
              spalten: [
                {
                  bloecke: [
                    {
                      id: "auf",
                      typ: "aufklappen",
                      titel: "x",
                      offen: true,
                      bloecke: kinder("n1"),
                    },
                  ],
                },
                { bloecke: kinder("n2") },
              ],
            },
          ],
        },
      ],
    },
  ];
  assert.ok(seitenBloeckeSchema.safeParse(seite).success);
  hinUndZurueck(seite);
  assert.deepStrictEqual(
    bloeckeSchema.parse(seite).map((b) => b.id),
    ["n1-u", "n1-t", "n2-u", "n2-t"],
  );
});

fall("zu tief verschachtelt wird abgelehnt", () => {
  let b: SeitenBlock = beispiele.text;
  for (let i = 0; i < 5; i++) b = { id: `x${i}`, typ: "abschnitt", titel: "", bloecke: [b] };
  assert.equal(seitenBloeckeSchema.safeParse([b]).success, false);
});

fall("doppelte und fehlende ids bleiben erhalten", () => {
  const seite = [beispiele.text, { ...beispiele.text }, { id: "t1~2", typ: "text", md: "echte id" }, { typ: "text", md: "ohne id" }, { id: "", typ: "text", md: "leer" }];
  hinUndZurueck(seite);
});

fall("unbekannte Zusatz-Felder bleiben erhalten", () => {
  hinUndZurueck([
    { ...beispiele.kasten, altesFeld: { x: [1, null] } },
    { ...layouts.abschnitt.block, farbe: "blau" },
    {
      id: "rr",
      typ: "raster",
      karten: [{ titel: "a", bloecke: [], icon: "★" }],
    },
  ]);
});

fall("leere Seite", () => {
  hinUndZurueck([]);
});

/* ------------------------------ 2. Datenbank ------------------------------ */

const ABFRAGEN: [string, string][] = [
  ["stoff_seite", "select id, bloecke from stoff_seite"],
  ["stoff_seite_version", "select id, bloecke from stoff_seite_version"],
  ["stoff_vorschlag", "select id, bloecke from stoff_vorschlag where bloecke is not null"],
  ["uebungsset", "select id, bloecke from uebungsset"],
  ["fehlerheft", "select id, jsonb_build_array(block) as bloecke from fehlerheft"],
];

async function datenbank() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL || "postgres://sl:sl@localhost:5432/sl",
  });
  await client.connect();
  const zaehler: Record<string, number> = {};
  let ungueltig = 0;
  try {
    for (const [tabelle, sql] of ABFRAGEN) {
      const { rows } = await client.query<{ id: number; bloecke: unknown }>(sql);
      zaehler[tabelle] = rows.length;
      for (const r of rows) {
        fall(`${tabelle} #${r.id}`, () => hinUndZurueck(r.bloecke));
        if (!seitenBloeckeSchema.safeParse(r.bloecke).success) ungueltig++;
      }
    }
  } finally {
    await client.end();
  }
  return { zaehler, ungueltig };
}

/* ------------------------------ 3. inhalte/ ------------------------------ */

function inhalte() {
  const dateien: string[] = [];
  const gehe = (ordner: string) => {
    for (const n of readdirSync(ordner)) {
      const p = join(ordner, n);
      if (statSync(p).isDirectory()) gehe(p);
      else if (n.endsWith(".json")) dateien.push(p);
    }
  };
  gehe(join(process.cwd(), "inhalte"));
  let seiten = 0;
  for (const d of dateien) {
    const j = JSON.parse(readFileSync(d, "utf8")) as unknown;
    const funde: unknown[] = [];
    const suche = (x: unknown) => {
      if (Array.isArray(x)) x.forEach(suche);
      else if (x && typeof x === "object") {
        for (const [k, v] of Object.entries(x)) {
          if (k === "bloecke" && Array.isArray(v) && v.every((b) => b && typeof b === "object" && "typ" in b)) funde.push(v);
          else suche(v);
        }
      }
    };
    suche(j);
    for (const f of funde) {
      seiten++;
      fall(`inhalte ${d}`, () => hinUndZurueck(f));
    }
  }
  return { dateien: dateien.length, seiten };
}

/* ------------------------------ Lauf ------------------------------ */

async function lauf() {
  const db = await datenbank();
  const inh = inhalte();
  const gesamt = Object.values(db.zaehler).reduce((a, b) => a + b, 0) + inh.seiten;
  console.log(
    `Datenbank: ${Object.entries(db.zaehler)
      .map(([t, n]) => `${t} ${n}`)
      .join(", ")}${db.ungueltig ? ` (davon ${db.ungueltig} nicht schema-gültig, trotzdem verlustfrei geprüft)` : ""}`,
  );
  console.log(`inhalte/: ${inh.dateien} JSON-Dateien durchsucht, ${inh.seiten} mit Bausteinen (Lernseiten in inhalte/ sind HTML)`);
  console.log(`Einzelfälle: ${BLOCK_TYPEN.length} Block-Typen, ${Object.keys(layouts).length} Layout-Fälle`);
  if (fehler) {
    console.error(`\n${fehler} Fehler`);
    process.exit(1);
  }
  console.log(`OK – ${gesamt} gespeicherte Seiten verlustfrei hin und zurück umgewandelt`);
}

lauf().catch((e) => {
  console.error(e);
  process.exit(1);
});
