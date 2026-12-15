/**
 * Code-Feld (Schalter code_feld): Baustein säubern, KI übernehmen, Text-Ersatz (lib/code/baustein.ts), Syntax-Farben
 * (lib/code/farben.ts), Rahmen-CSP (lib/code/sandbox.ts) und Fach-Typ Informatik (lib/fach-typ.ts).
 *
 *   npx tsx tests/einheit/code.ts
 */
import assert from "node:assert/strict";
import { codeAusKi, codeSaeubern, codeText, codeZaun, leererCode } from "@/lib/code/baustein";
import { codeStuecke } from "@/lib/code/farben";
import { herkunftAus, PYODIDE_DATEIEN, sandboxCsp, sandboxHtml } from "@/lib/code/sandbox";
import { fachTypAusName } from "@/lib/fach-typ";
import { blockSchema } from "@/lib/bloecke";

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

pruefe("leerer Baustein passt zum Schema", () => {
  assert.ok(blockSchema.safeParse(leererCode("x1")).success);
});

pruefe("säubern: leere Tests und Tipps weg, Tabs → Leerzeichen, Name aus Aufruf", () => {
  const b = codeSaeubern({ ...leererCode("x"), start: "def f():\n\treturn 1\r\n", tests: [{ name: "", aufruf: " f() ", erwartet: "1", sichtbar: true }, { name: "leer", aufruf: "", erwartet: "2", sichtbar: true }], tipps: ["", " a "] })!;
  assert.equal(b.start, "def f():\n    return 1\n");
  assert.deepEqual(b.tests, [{ name: "f()", aufruf: "f()", erwartet: "1", sichtbar: true }]);
  assert.deepEqual(b.tipps, ["a"]);
});

pruefe("säubern: ohne Start- und Lösungscode → null", () => {
  assert.equal(codeSaeubern({ ...leererCode("x"), start: " ", loesung: "" }), null);
});

pruefe("KI: ohne Musterlösung kein Baustein, mit Lösung gültig", () => {
  const k = { typ: "code" as const, titel: "T", text: "A", sprache: "javascript" as const, start: "function f() {}", loesung: "", tests: [], tipps: [], eingabe: "" };
  assert.equal(codeAusKi(k, "a"), null);
  const b = codeAusKi({ ...k, loesung: "function f() { return 1; }", tests: [{ name: "eins", aufruf: "f()", erwartet: "1", sichtbar: false }] }, "a");
  assert.ok(b && b.sprache === "javascript" && b.tests.length === 1);
});

pruefe("Text-Ersatz: Aufgabe, nur sichtbare Tests, Musterlösung", () => {
  const t = codeText(leererCode("x"));
  assert.ok(t.includes("Programmieraufgabe (Python): Lineare Suche"));
  assert.ok(t.includes("finde([4, 8, 15, 16], 15)"));
  assert.ok(!t.includes("finde([], 3)"));
  assert.ok(t.includes("Musterlösung") && t.includes("for i in range(len(liste))"));
});

pruefe("Code-Zaun verlängert sich bei Backticks", () => {
  assert.equal(codeZaun("a = '```'", "python").split("\n")[0], "````python");
});

pruefe("Farben: Schlüsselwort, Funktion, Text, Zahl, Kommentar", () => {
  const s = codeStuecke('def f(x):\n    return "a" + 1  # k', "python").filter((x) => x.art);
  assert.deepEqual(s.map((x) => `${x.art}:${x.text}`), ["kw:def", "fn:f", "kw:return", 'str:"a"', "zahl:1", "kom:# k"]);
  const j = codeStuecke("const s = `x${1}`; // k", "javascript").filter((x) => x.art);
  assert.deepEqual(j.map((x) => x.art), ["kw", "str", "kom"]);
  assert.equal(codeStuecke("abc", "python").map((x) => x.text).join(""), "abc");
});

pruefe("Rahmen: CSP lässt Netz nur zu den Python-Dateien, HTML ohne </script> im Worker-Text", () => {
  const csp = sandboxCsp("https://prepped.at/api/code/pyodide/");
  assert.ok(csp.includes("connect-src https://prepped.at/api/code/pyodide/;"));
  assert.ok(csp.includes("default-src 'none'") && csp.includes("frame-ancestors 'self'") && csp.includes("form-action 'none'"));
  const html = sandboxHtml("https://prepped.at/api/code/pyodide/");
  assert.equal(html.match(/<\/script>/g)?.length, 1);
  assert.ok(!Object.hasOwn(PYODIDE_DATEIEN, "package.json") && Object.hasOwn(PYODIDE_DATEIEN, "pyodide.asm.wasm"));
});

pruefe("Herkunft hinter Caddy aus X-Forwarded-*", () => {
  const r = new Request("http://127.0.0.1:3020/api/code/sandbox", { headers: { "x-forwarded-proto": "https", "x-forwarded-host": "prepped.at" } });
  assert.equal(herkunftAus(r), "https://prepped.at");
});

pruefe("Fach-Typ Informatik", () => {
  for (const n of ["Informatik", "SEW", "Softwareentwicklung", "POS", "Datenbanken und Informationssysteme", "DBI", "Wirtschaftsinformatik", "NVS"]) assert.equal(fachTypAusName(n), "informatik", n);
  assert.equal(fachTypAusName("Mathematik"), "mathe_naturwiss");
  assert.equal(fachTypAusName("Possessivpronomen"), "sonstiges");
  assert.equal(fachTypAusName("Wirtschaft und Recht"), "text_gesellschaft");
});

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Code-Feld: ${anzahl} Prüfungen ok.`);
