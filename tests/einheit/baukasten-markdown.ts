/**
 * Text-Editor des Baukastens (lib/baukasten/markdown.ts): Markdown → Tiptap → Markdown ändert nichts an dem, was
 * angezeigt wird. Verglichen wird der Markdown-Baum (wie Md.tsx ihn liest), nicht der Text – „*“ statt „-“ bei Listen
 * oder ein zusätzliches „\“ ändern die Anzeige nicht.
 *
 *   npx tsx tests/einheit/baukasten-markdown.ts
 *
 * 1. Einzelfälle (fett, kursiv, Links, Listen, Formeln, Sonderzeichen …)
 * 2. Was der Editor nicht kennt (Tabellen, Zitate …), bleibt als Markdown-Stück („mdRoh“) erhalten.
 * 3. Alle Texte (text.md, kasten.md) aller gespeicherten Seiten und Versionen der Datenbank: hin und zurück gleich.
 */
import assert from "node:assert/strict";
import pg from "pg";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { ausMarkdown, zuMarkdown } from "@/lib/baukasten/markdown";

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

/** Markdown-Baum ohne Positionen und ohne Unterschiede, die man nicht sieht (Listen-Abstand, Zeichen der Liste) */
function baum(md: string): unknown {
  const weg = (k: unknown): unknown => {
    if (Array.isArray(k)) return k.map(weg);
    if (!k || typeof k !== "object") return k;
    const o: Record<string, unknown> = {};
    for (const [s, w] of Object.entries(k)) if (s !== "position" && s !== "spread" && s !== "data") o[s] = weg(w);
    // benachbarte Text-Knoten zusammenfassen (entsteht durch \-Escapes)
    if (Array.isArray(o.children)) {
      const kinder: Record<string, unknown>[] = [];
      for (const c of o.children as Record<string, unknown>[]) {
        const letzt = kinder[kinder.length - 1];
        if (letzt && letzt.type === "text" && c.type === "text") letzt.value = String(letzt.value) + String(c.value);
        else kinder.push({ ...c });
      }
      o.children = kinder;
    }
    if (o.type === "inlineMath" || o.type === "math") o.value = String(o.value).trim();
    return o;
  };
  return weg(parser.parse(md));
}

let fehler = 0;
function gleich(md: string, name: string) {
  const doc = ausMarkdown(md);
  if (!doc) return false;
  const zurueck = zuMarkdown(doc);
  try {
    assert.deepEqual(baum(zurueck), baum(md));
    // zweimal hin und zurück ergibt denselben Text (stabil)
    assert.equal(zuMarkdown(ausMarkdown(zurueck)!), zurueck);
  } catch (e) {
    fehler++;
    console.error(`✗ ${name}\n--- vorher\n${md.slice(0, 400)}\n--- nachher\n${zurueck.slice(0, 400)}\n${(e as Error).message.slice(0, 600)}`);
  }
  return true;
}

const FAELLE: Record<string, string> = {
  absatz: "Ein einfacher Absatz.",
  zweiAbsaetze: "Erster Absatz.\n\nZweiter Absatz.",
  weicherUmbruch: "Zeile eins\nZeile zwei",
  harterUmbruch: "Zeile eins\\\nZeile zwei",
  fett: "Das ist **wichtig** und *betont* und ***beides***.",
  fettMitLeer: "Vor **fett mit Ende** danach",
  code: "Mit `code` im Text.",
  link: "Siehe [die Seite](https://example.org/a_b) für mehr.",
  fettLink: "Siehe [**fett** verlinkt](https://example.org).",
  liste: "- eins\n- zwei\n- drei",
  sternListe: "* eins\n* zwei",
  nummern: "1. eins\n2. zwei\n3. drei",
  nummernAb3: "3. drei\n4. vier",
  verschachtelt: "- oben\n  - unten\n  - auch unten\n- wieder oben",
  listeAbsatz: "- Punkt mit\n\n  zweitem Absatz\n- nächster",
  ueberschrift: "### Zwischentitel\n\nText darunter.",
  formel: "Die Formel $a^2 + b^2 = c^2$ gilt.",
  formelBlock: "Davor\n\n$$\n\\int_0^1 x\\,dx = \\frac{1}{2}\n$$\n\nDanach",
  sonderzeichen: "Preis: 3 * 4 = 12, a_b, [Klammer], 5 $ und \\ Backslash ~ Tilde",
  zeilenanfang: "Text\n- kein Punkt\n# kein Titel\n1. keine Nummer",
  umlaute: "Größe, Übung, Maß – „Anführung“ … ✓",
};

async function datenbank() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL || process.env.TEST_DATABASE_URL || "postgres://sl:sl@localhost:5432/sl" });
  await client.connect();
  const texte: { wo: string; md: string }[] = [];
  const sammeln = (wo: string, x: unknown) => {
    if (Array.isArray(x)) return x.forEach((y, i) => sammeln(`${wo}[${i}]`, y));
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if ((o.typ === "text" || o.typ === "kasten") && typeof o.md === "string") texte.push({ wo: `${wo} ${String(o.typ)}`, md: o.md });
    for (const [k, v] of Object.entries(o)) if (typeof v === "object") sammeln(`${wo}.${k}`, v);
  };
  for (const t of ["stoff_seite", "stoff_seite_version"]) {
    const r = await client.query(`select id, bloecke from ${t}`);
    for (const z of r.rows) sammeln(`${t}#${z.id}`, z.bloecke);
  }
  await client.end();
  return texte;
}

async function lauf() {
  for (const [name, md] of Object.entries(FAELLE)) {
    const ok = gleich(md, name);
    if (!ok) {
      fehler++;
      console.error(`✗ ${name}: sollte der Editor können`);
    }
  }
  // Was der Editor nicht kann, muss er erkennen – und als Markdown-Stück unverändert behalten
  for (const md of ["| a | b |\n|---|---|\n| 1 | 2 |", "> Zitat", "```\ncode\n```", "~~weg~~", "![Bild](x.png)", "- [ ] Aufgabe", "Text <b>html</b>"]) {
    if (ausMarkdown(md, { streng: true }) !== null) {
      fehler++;
      console.error(`✗ sollte nicht im Editor gehen: ${JSON.stringify(md)}`);
    }
    const doc = ausMarkdown(`Davor **fett**.\n\n${md}\n\nDanach.`)!;
    if (!doc.content?.some((k) => k.type === "mdRoh")) {
      fehler++;
      console.error(`✗ kein Markdown-Stück für ${JSON.stringify(md)}`);
    }
    gleich(`Davor **fett**.\n\n${md}\n\nDanach.`, `Markdown-Stück ${JSON.stringify(md)}`);
  }
  const texte = await datenbank();
  let roh = 0;
  for (const t of texte) {
    gleich(t.md, t.wo);
    if (ausMarkdown(t.md)?.content?.some((k) => k.type === "mdRoh")) roh++;
  }
  console.log(`Einzelfälle: ${Object.keys(FAELLE).length}; Datenbank: ${texte.length} Texte, davon ${roh} mit Markdown-Stücken (Tabellen …)`);
  if (fehler) {
    console.error(`\n${fehler} Fehler`);
    process.exit(1);
  }
  console.log("OK – Markdown → Text-Editor → Markdown ohne sichtbare Änderung");
}

lauf().catch((e) => {
  console.error(e);
  process.exit(1);
});
