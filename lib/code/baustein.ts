/**
 * Lernseiten-Baustein „code“ (Schalter code_feld): Code schreiben, ausführen und mit Tests prüfen – Python oder
 * JavaScript, beides läuft nur im Browser (lib/code/ausfuehren.ts → abgeschotteter Rahmen /api/code/sandbox).
 *
 * Schema (lib/bloecke.ts nimmt es in blockSchema auf), leerer Baustein, Säubern, KI-Schema und KI-Übernahme sowie der
 * Text-Ersatz (für Tutor, Suche, Export und als Anzeige, wenn der Schalter aus ist). Ohne Abhängigkeit von lib/bloecke.ts.
 *
 * Ein Test ist ein Aufruf und ein erwartetes Ergebnis, beides als Ausdruck in der Sprache des Bausteins:
 *   aufruf „finde([4, 8, 15], 15)“, erwartet „2“ → Prepped vergleicht mit == (Python) bzw. tief (JavaScript).
 * Versteckte Tests (sichtbar: false) zeigt die Seite erst nach dem Prüfen (mit Ergebnis, aber ohne Aufruf).
 */
import { z } from "zod";

const id = z.string().min(1).max(40);
const kurz = z.string().max(300);
const md = z.string().max(30_000);

export const CODE_SPRACHEN = ["python", "javascript"] as const;
export type CodeSprache = (typeof CODE_SPRACHEN)[number];
export const CODE_SPRACHE_NAME: Record<CodeSprache, string> = { python: "Python", javascript: "JavaScript" };
export const CODE_DATEI: Record<CodeSprache, string> = { python: "loesung.py", javascript: "loesung.js" };

export const MAX_CODE = 20_000;
export const MAX_TESTS = 20;
export const MAX_TIPPS = 3;
/** Nach so vielen Prüf-Versuchen gibt es den Knopf „Lösung zeigen“ */
export const LOESUNG_AB_VERSUCHEN = 3;

const codeTest = z.object({
  name: kurz,
  aufruf: z.string().max(1000),
  erwartet: z.string().max(1000),
  sichtbar: z.boolean(),
});
export type CodeTest = z.infer<typeof codeTest>;

/**
 * text = Aufgabe (Markdown), start = Startcode im Feld, loesung = Musterlösung (erst nach Versuchen sichtbar),
 * tipps = gestufte Tipps (höchstens 3), eingabe = Zeilen für input() / prompt() (eine pro Aufruf, darf leer sein).
 */
export const codeBlockSchema = z.object({
  id,
  typ: z.literal("code"),
  titel: kurz,
  text: md,
  sprache: z.enum(CODE_SPRACHEN),
  start: z.string().max(MAX_CODE),
  loesung: z.string().max(MAX_CODE),
  tests: z.array(codeTest).max(MAX_TESTS),
  tipps: z.array(z.string().max(1000)).max(MAX_TIPPS),
  eingabe: z.string().max(2000),
});
export type CodeBlock = z.infer<typeof codeBlockSchema>;

export function istCodeSprache(s: unknown): s is CodeSprache {
  return typeof s === "string" && (CODE_SPRACHEN as readonly string[]).includes(s);
}

export function leererCode(blockId: string): CodeBlock {
  return {
    id: blockId,
    typ: "code",
    titel: "Lineare Suche",
    text: "Schreib eine Funktion `finde(liste, ziel)`, die die Position von `ziel` in der Liste zurückgibt – oder `-1`, wenn es nicht vorkommt.",
    sprache: "python",
    start: "def finde(liste, ziel):\n    # dein Code\n    return -1\n\n\nprint(finde([4, 8, 15, 16], 15))\n",
    loesung: "def finde(liste, ziel):\n    for i in range(len(liste)):\n        if liste[i] == ziel:\n            return i\n    return -1\n\n\nprint(finde([4, 8, 15, 16], 15))\n",
    tests: [
      { name: "findet 15", aufruf: "finde([4, 8, 15, 16], 15)", erwartet: "2", sichtbar: true },
      { name: "findet das erste Element", aufruf: "finde([4, 8, 15], 4)", erwartet: "0", sichtbar: true },
      { name: "fehlt in der Liste", aufruf: "finde([1, 2, 3], 9)", erwartet: "-1", sichtbar: false },
      { name: "leere Liste", aufruf: "finde([], 3)", erwartet: "-1", sichtbar: false },
    ],
    tipps: ["Geh die Liste mit einer Schleife von vorne nach hinten durch.", "Vergleiche jedes Element mit `ziel` und gib bei einem Treffer gleich die Position zurück.", "Was soll passieren, wenn die Schleife fertig ist, ohne etwas zu finden?"],
    eingabe: "",
  };
}

/** Zeilenenden vereinheitlichen, Tabs → 4 Leerzeichen (Python mag gemischte Einrückung nicht), Länge begrenzen */
export function codeNormal(s: string): string {
  return (s ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").slice(0, MAX_CODE);
}

/** Säubern (KI, Baukasten): Tests ohne Aufruf oder Erwartung fallen weg, leere Tipps auch; ohne Start- und Lösungscode → null */
export function codeSaeubern(b: CodeBlock): CodeBlock | null {
  const sprache: CodeSprache = istCodeSprache(b.sprache) ? b.sprache : "python";
  const tests = (b.tests ?? [])
    .map((t) => ({ name: (t.name ?? "").trim().slice(0, 300), aufruf: (t.aufruf ?? "").trim().slice(0, 1000), erwartet: (t.erwartet ?? "").trim().slice(0, 1000), sichtbar: t.sichtbar !== false }))
    .filter((t) => t.aufruf && t.erwartet)
    .map((t) => ({ ...t, name: t.name || t.aufruf.slice(0, 80) }))
    .slice(0, MAX_TESTS);
  const tipps = (b.tipps ?? []).map((t) => (t ?? "").trim().slice(0, 1000)).filter(Boolean).slice(0, MAX_TIPPS);
  const start = codeNormal(b.start ?? "");
  const loesung = codeNormal(b.loesung ?? "");
  if (!start.trim() && !loesung.trim()) return null;
  return { ...b, sprache, titel: (b.titel ?? "").trim().slice(0, 300), text: (b.text ?? "").slice(0, 30_000), start, loesung, tests, tipps, eingabe: (b.eingabe ?? "").replace(/\r\n?/g, "\n").slice(0, 2000) };
}

/** Code als Markdown-Block (Backticks im Code verlängern den Zaun) */
export function codeZaun(code: string, sprache: string): string {
  const laengste = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const zaun = "`".repeat(laengste + 1);
  return `${zaun}${sprache}\n${code.replace(/\n+$/, "")}\n${zaun}`;
}

/** Text-Ersatz: Aufgabe, Startcode, sichtbare Tests, Tipps, Musterlösung */
export function codeText(b: CodeBlock): string {
  const name = CODE_SPRACHE_NAME[b.sprache] ?? "Code";
  const zeilen = [`**Programmieraufgabe (${name})${b.titel?.trim() ? `: ${b.titel.trim()}` : ""}**`];
  if (b.text?.trim()) zeilen.push("", b.text.trim());
  if (b.start?.trim()) zeilen.push("", "Startcode:", "", codeZaun(b.start, b.sprache));
  const sichtbar = (b.tests ?? []).filter((t) => t.sichtbar);
  if (sichtbar.length) zeilen.push("", "Tests:", ...sichtbar.map((t) => `- ${t.name}: \`${t.aufruf}\` ergibt \`${t.erwartet}\``));
  if (b.tipps?.length) zeilen.push("", "Tipps:", ...b.tipps.map((t, i) => `${i + 1}. ${t}`));
  if (b.loesung?.trim()) zeilen.push("", "Musterlösung:", "", codeZaun(b.loesung, b.sprache));
  return zeilen.join("\n").trim();
}

/* ------------------------------ KI ------------------------------ */

/** KI-Schema (lib/ki-bau.ts CODE_TEXT) */
export const codeKiSchema = z.object({
  typ: z.literal("code"),
  titel: z.string(),
  text: z.string(),
  sprache: z.enum(CODE_SPRACHEN),
  start: z.string(),
  loesung: z.string(),
  tests: z.array(z.object({ name: z.string(), aufruf: z.string(), erwartet: z.string(), sichtbar: z.boolean() })),
  tipps: z.array(z.string()),
  eingabe: z.string(),
});

/**
 * KI-Baustein übernehmen. Ob die Musterlösung ihre Tests besteht, prüft der Server nicht (dafür müsste er fremden Code
 * ausführen) – das passiert im Browser: Die Seite führt vor dem ersten Prüfen die Musterlösung aus und lässt Tests
 * weg, an denen schon die Musterlösung scheitert (components/bloecke/CodeFeld.tsx). Ohne Musterlösung kein Baustein.
 */
export function codeAusKi(k: z.infer<typeof codeKiSchema>, blockId: string): CodeBlock | null {
  if (!k.loesung?.trim()) return null;
  const b = codeSaeubern({ id: blockId, typ: "code", titel: k.titel, text: k.text, sprache: k.sprache, start: k.start ?? "", loesung: k.loesung, tests: k.tests ?? [], tipps: k.tipps ?? [], eingabe: k.eingabe ?? "" });
  if (!b) return null;
  const g = codeBlockSchema.safeParse(b);
  return g.success ? g.data : null;
}
