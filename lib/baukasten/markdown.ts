import type { JSONContent } from "@tiptap/core";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

/**
 * Markdown (wie es in den Blöcken gespeichert ist: text.md, kasten.md) ↔ Tiptap-Dokument für den Text-Editor im
 * Baukasten. Gelesen wird mit denselben Erweiterungen wie bei der Anzeige (components/bloecke/Md.tsx: GFM + Formeln).
 *
 * Der Editor kann: Absätze, Überschriften, Listen (auch verschachtelt), fett, kursiv, Code, Links, Zeilenumbrüche und
 * Formeln ($…$ im Text, $$…$$ abgesetzt). Alles andere (Tabellen, Zitate, Code-Blöcke, Bilder, Durchgestrichenes,
 * HTML …) kennt er nicht – dann gibt `ausMarkdown` null zurück und der Baukasten zeigt das Markdown-Textfeld, damit
 * nichts verloren geht.
 */

type Knoten = { type: string; position?: { start: { offset?: number }; end: { offset?: number } }; children?: Knoten[]; value?: string; depth?: number; ordered?: boolean | null; start?: number | null; url?: string; checked?: boolean | null };
type Marke = NonNullable<JSONContent["marks"]>[number];

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

class NichtUnterstuetzt extends Error {}

/**
 * Markdown → Tiptap-Dokument. Ein Block auf oberster Ebene, den der Editor nicht kennt (z. B. eine Tabelle), wird als
 * „mdRoh“ übernommen: genau der Markdown-Text, im Editor angezeigt und als Text bearbeitbar – so geht nichts verloren.
 * `streng`: dann null statt mdRoh (für Tests).
 */
export function ausMarkdown(md: string, opt: { streng?: boolean } = {}): JSONContent | null {
  const baum = parser.parse(md) as unknown as Knoten;
  const inhalt: JSONContent[] = [];
  for (const k of baum.children ?? []) {
    try {
      inhalt.push(block(k));
    } catch (e) {
      if (!(e instanceof NichtUnterstuetzt)) throw e;
      const a = k.position?.start.offset;
      const b = k.position?.end.offset;
      if (opt.streng || a === undefined || b === undefined) return null;
      inhalt.push({ type: "mdRoh", attrs: { md: md.slice(a, b) } });
    }
  }
  return { type: "doc", content: inhalt.length ? inhalt : [{ type: "paragraph" }] };
}

function bloecke(liste: Knoten[]): JSONContent[] {
  return liste.map(block);
}

function block(k: Knoten): JSONContent {
  switch (k.type) {
    case "paragraph": {
      const inhalt = inline(k.children ?? [], []);
      return inhalt.length ? { type: "paragraph", content: inhalt } : { type: "paragraph" };
    }
    case "heading": {
      const inhalt = inline(k.children ?? [], []);
      return { type: "heading", attrs: { level: k.depth ?? 2 }, ...(inhalt.length ? { content: inhalt } : {}) };
    }
    case "list": {
      if ((k.children ?? []).some((li) => li.checked !== null && li.checked !== undefined)) throw new NichtUnterstuetzt();
      const items = (k.children ?? []).map((li) => {
        const inhalt = bloecke(li.children ?? []);
        return { type: "listItem", content: inhalt.length ? inhalt : [{ type: "paragraph" }] };
      });
      return k.ordered ? { type: "orderedList", attrs: { start: k.start ?? 1 }, content: items } : { type: "bulletList", content: items };
    }
    case "math":
      return { type: "formelBlock", attrs: { latex: k.value ?? "" } };
    default:
      throw new NichtUnterstuetzt();
  }
}

function inline(liste: Knoten[], marken: Marke[]): JSONContent[] {
  const aus: JSONContent[] = [];
  for (const k of liste) {
    switch (k.type) {
      case "text":
        if (k.value) aus.push({ type: "text", text: k.value, ...(marken.length ? { marks: marken } : {}) });
        break;
      case "strong":
        aus.push(...inline(k.children ?? [], [...marken, { type: "bold" }]));
        break;
      case "emphasis":
        aus.push(...inline(k.children ?? [], [...marken, { type: "italic" }]));
        break;
      case "inlineCode":
        if (marken.length) throw new NichtUnterstuetzt();
        if (k.value) aus.push({ type: "text", text: k.value, marks: [{ type: "code" }] });
        break;
      case "link":
        if (marken.some((m) => m.type === "link")) throw new NichtUnterstuetzt();
        aus.push(...inline(k.children ?? [], [{ type: "link", attrs: { href: k.url ?? "" } }, ...marken]));
        break;
      case "break":
        aus.push({ type: "hardBreak" });
        break;
      case "inlineMath":
        if (marken.length) throw new NichtUnterstuetzt();
        aus.push({ type: "formel", attrs: { latex: k.value ?? "" } });
        break;
      default:
        throw new NichtUnterstuetzt();
    }
  }
  return aus;
}

/* ------------------------------ Tiptap → Markdown ------------------------------ */

/** Tiptap-Dokument → Markdown (so, wie Md.tsx es wieder anzeigt) */
export function zuMarkdown(doc: JSONContent): string {
  return blockListe(doc.content ?? [], "\n\n").replace(/\s+$/, "");
}

function blockListe(liste: JSONContent[], trenner: string): string {
  return liste.map(blockMd).join(trenner);
}

function blockMd(k: JSONContent): string {
  switch (k.type) {
    case "paragraph":
      return inlineMd(k.content ?? [], true);
    case "heading":
      return `${"#".repeat(Math.min(6, Math.max(1, Number(k.attrs?.level) || 2)))} ${inlineMd(k.content ?? [], false)}`;
    case "bulletList":
      return (k.content ?? []).map((li) => listenPunkt(li, "- ")).join("\n");
    case "orderedList": {
      const start = Number(k.attrs?.start) || 1;
      return (k.content ?? []).map((li, i) => listenPunkt(li, `${start + i}. `)).join("\n");
    }
    case "formelBlock":
      return `$$\n${String(k.attrs?.latex ?? "").trim()}\n$$`;
    case "mdRoh":
      return String(k.attrs?.md ?? "").trim();
    default:
      return inlineMd(k.content ?? [], true);
  }
}

function listenPunkt(li: JSONContent, marke: string): string {
  const inhalt = (li.content ?? []).map(blockMd);
  // Absätze im selben Punkt durch Leerzeile, verschachtelte Listen direkt darunter (eng)
  let text = "";
  (li.content ?? []).forEach((k, i) => {
    if (i > 0) text += k.type === "bulletList" || k.type === "orderedList" ? "\n" : "\n\n";
    text += inhalt[i];
  });
  const einzug = " ".repeat(marke.length);
  return marke + text.split("\n").map((z, i) => (i === 0 || !z ? z : einzug + z)).join("\n");
}

const MARKEN_REIHE = ["link", "bold", "italic"];

function inlineMd(liste: JSONContent[], absatzAnfang: boolean): string {
  let aus = "";
  const offen: Marke[] = [];
  const zu = (bis: number) => {
    while (offen.length > bis) aus += markeZu(offen.pop()!);
  };
  for (const k of liste) {
    if (k.type !== "text") {
      zu(0);
      if (k.type === "hardBreak") aus += "\\\n";
      else if (k.type === "formel") aus += `$${String(k.attrs?.latex ?? "").trim()}$`;
      continue;
    }
    const text = k.text ?? "";
    if ((k.marks ?? []).some((m) => m.type === "code")) {
      zu(0);
      const zaun = text.includes("`") ? "``" : "`";
      aus += zaun.length === 2 ? `${zaun} ${text} ${zaun}` : `${zaun}${text}${zaun}`;
      continue;
    }
    const marken = (k.marks ?? []).filter((m) => MARKEN_REIHE.includes(m.type)).sort((x, y) => MARKEN_REIHE.indexOf(x.type) - MARKEN_REIHE.indexOf(y.type));
    // gemeinsamer Anfang der offenen und der neuen Marken bleibt offen
    let gleich = 0;
    while (gleich < offen.length && gleich < marken.length && gleicheMarke(offen[gleich], marken[gleich])) gleich++;
    zu(gleich);
    // Leerzeichen am Rand gehören nicht in **…** (sonst kein Fettdruck)
    const vorne = /^\s*/.exec(text)![0];
    const hinten = text.length > vorne.length ? /\s*$/.exec(text)![0] : "";
    const kern = text.slice(vorne.length, text.length - hinten.length);
    if (vorne) aus += vorne;
    if (kern) {
      const anfang = absatzAnfang && aus.trim() === "";
      for (const m of marken.slice(gleich)) {
        aus += markeAuf(m);
        offen.push(m);
      }
      aus += escapen(kern, anfang);
    }
    if (hinten) {
      zu(0);
      aus += hinten;
    }
  }
  zu(0);
  return aus;
}

function gleicheMarke(a: Marke, b: Marke) {
  return a.type === b.type && (a.type !== "link" || a.attrs?.href === b.attrs?.href);
}

function markeAuf(m: Marke) {
  return m.type === "bold" ? "**" : m.type === "italic" ? "*" : m.type === "link" ? "[" : "";
}

function markeZu(m: Marke) {
  if (m.type === "link") return `](${String(m.attrs?.href ?? "").replace(/[()\s]/g, (z) => encodeURIComponent(z))})`;
  return m.type === "bold" ? "**" : m.type === "italic" ? "*" : "";
}

/** Zeichen, die in Markdown etwas bedeuten, mit \ schützen; am Absatzanfang auch #, -, + und „1.“ */
function escapen(text: string, anfang: boolean): string {
  let t = text.replace(/[\\*_`$[\]<~]/g, "\\$&");
  t = t.replace(/(^|\n)([ \t]*)([#>+-]|\d+[.)])(?=\s|$)/g, (z, a: string, b: string, c: string) => (a === "" && !anfang ? z : `${a}${b}${c.replace(/^(\d+)([.)])$/, "$1\\$2").replace(/^([#>+-])$/, "\\$1")}`));
  return t;
}
