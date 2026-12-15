/**
 * Code-Feld (Schalter code_feld): der abgeschottete Rahmen, in dem Python und JavaScript laufen.
 *
 * Aufbau – Code von Schülern, Lehrkräften oder der KI darf nie an Konto, Cookies oder die Prepped-Seite kommen:
 *   Prepped-Seite ──postMessage──▶ <iframe sandbox="allow-scripts" src="/api/code/sandbox">  (eigene, leere Herkunft)
 *                                     └─ Web-Worker (blob:) ── führt den Code aus, Python über Pyodide (WebAssembly)
 *
 *   - sandbox ohne allow-same-origin: Der Rahmen hat eine undurchsichtige Herkunft. Er kann weder auf die Seite noch auf
 *     Cookies, localStorage oder IndexedDB von Prepped zugreifen. Anfragen von dort zählen als fremde Seite: Login-Cookies
 *     (SameSite=Lax) gehen nicht mit, Antworten ohne CORS kann er nicht lesen.
 *   - CSP des Rahmens: Netz nur zu /api/code/ (Python- und SQL-Dateien), keine Formulare, keine Bilder, kein Rahmen.
 *   - SQL (sql_uebung, er_diagramm): PGlite – ein echtes Postgres im Worker, nur im Speicher. Jeder Lauf beginnt mit
 *     einem leeren Schema „public“, dann Beispiel-Daten (schema), dann der Code, dann Prüf-Abfragen (nachher).
 *   - Zeitlimit: Der Rahmen beendet den Worker nach LAUF_MS (Endlosschleife), die Seite lädt den Rahmen notfalls neu.
 *   - Ausgabe begrenzt (MAX_AUSGABE Zeichen), Testergebnisse gekürzt.
 *
 * Die Python-Dateien liefert app/api/code/pyodide/[datei]/route.ts aus node_modules/pyodide (kein fremdes CDN – sonst
 * ginge die IP der Schüler an Dritte). Geladen wird erst beim ersten Ausführen; danach hat der Browser sie im Cache.
 */

import { LAUF_MS, MAX_AUSGABE, MAX_SQL_ZEILEN } from "./sandbox-zeiten";

/** Dateien von Pyodide, die ausgeliefert werden (Pakete wie numpy nicht – nur die Standardbibliothek) */
export const PYODIDE_DATEIEN: Record<string, string> = {
  "pyodide.mjs": "text/javascript; charset=utf-8",
  "pyodide.asm.mjs": "text/javascript; charset=utf-8",
  "pyodide.asm.wasm": "application/wasm",
  "python_stdlib.zip": "application/zip",
  "pyodide-lock.json": "application/json; charset=utf-8",
};

/** Herkunft dieser Anfrage (hinter Caddy aus X-Forwarded-*), z. B. https://prepped.at */
export function herkunftAus(anfrage: Request): string {
  const url = new URL(anfrage.url);
  const proto = anfrage.headers.get("x-forwarded-proto")?.split(",")[0].trim() || url.protocol.replace(":", "");
  const host = anfrage.headers.get("x-forwarded-host")?.split(",")[0].trim() || anfrage.headers.get("host") || url.host;
  return `${proto === "https" ? "https" : "http"}://${host}`;
}

/**
 * Dateien von PGlite (Postgres als WebAssembly, Apache-2.0) aus node_modules/@electric-sql/pglite/dist – für SQL-Übung
 * und ER-Diagramm (Schalter sql_uebung, er_diagramm). Die Namen der Teil-Dateien (chunk-…) ändern sich mit der Version,
 * darum ein Muster statt einer festen Liste; Erweiterungen (*.tar.gz) werden nicht ausgeliefert.
 */
export function pgliteTyp(datei: string): string | null {
  if (/^(index|chunk-[A-Z0-9]+)\.js$/.test(datei)) return "text/javascript; charset=utf-8";
  if (datei === "pglite.wasm" || datei === "initdb.wasm") return "application/wasm";
  if (datei === "pglite.data") return "application/octet-stream";
  return null;
}

/** `basis`: Ordner der Ausführ-Dateien, z. B. https://prepped.at/api/code/ (darunter pyodide/ und pglite/) */
export function sandboxCsp(basis: string): string {
  return [
    "default-src 'none'",
    // eingebettetes Skript des Rahmens; im Worker: new Function (JavaScript-Lauf) und WebAssembly (Python, SQL)
    `script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' ${basis} blob:`,
    "worker-src blob:",
    `connect-src ${basis}`,
    "style-src 'unsafe-inline'",
    "frame-ancestors 'self'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join("; ");
}

/**
 * Worker-Quelltext (als Modul-Worker aus einem blob: gestartet). Nachrichten:
 *   rein:  { typ: "lauf", sprache, code, tests: [{ aufruf, erwartet }], eingabe }
 *   raus:  { typ: "laedt" } (Python wird geladen) · { typ: "start" } (Lauf beginnt, ab hier zählt das Zeitlimit)
 *          { typ: "fertig", ergebnis: { ausgabe, abgeschnitten, fehler, tests } } · { typ: "kaputt", text } (Python lädt nicht)
 */
function workerQuelle(basis: string, maxAusgabe: number): string {
  return `
const BASIS = ${JSON.stringify(basis + "pyodide/")};
const PG_BASIS = ${JSON.stringify(basis + "pglite/")};
const MAX = ${maxAusgabe};
const MAX_ZEILEN = ${MAX_SQL_ZEILEN};
let py = null;
let pg = null;
let ausgabe = "";
let abgeschnitten = false;
let eingaben = [];
function schreiben(s) {
  if (abgeschnitten) return;
  if (ausgabe.length + s.length > MAX) { ausgabe += s.slice(0, MAX - ausgabe.length); abgeschnitten = true; return; }
  ausgabe += s;
}
// Nach dem Laden braucht der Code kein Netz mehr: fetch & Co. weg (die CSP lässt ohnehin nur /api/code/pyodide/ zu)
function netzWeg() {
  for (const n of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "Worker", "SharedWorker", "indexedDB", "caches"]) {
    try { Object.defineProperty(self, n, { value: undefined, configurable: false, writable: false }); } catch (_) {}
  }
}
const PY_LAUF = String.raw\`
import json, traceback, builtins
def _prepped_fehler(e):
    zeile = None
    for fr in traceback.extract_tb(e.__traceback__):
        if fr.filename == "<code>":
            zeile = fr.lineno
    text = str(e)
    if isinstance(e, SyntaxError):
        zeile = e.lineno
        text = e.msg
    return {"art": type(e).__name__, "text": text[:400], "zeile": zeile}
def _prepped_kurz(w):
    try:
        s = repr(w)
    except BaseException:
        s = "<?>"
    return s if len(s) <= 300 else s[:297] + "..."
def _prepped_lauf(code, tests_json):
    tests = json.loads(tests_json)
    ns = {"__name__": "__main__"}
    fehler = None
    try:
        exec(compile(code, "<code>", "exec"), ns)
    except SystemExit:
        pass
    except BaseException as e:
        fehler = _prepped_fehler(e)
    marke = _prepped_marke()
    erg = []
    for t in tests:
        r = {"ok": False, "bekommen": "", "erwartet": "", "zeile": None, "kaputt": False}
        if fehler is not None and fehler["art"] in ("SyntaxError", "IndentationError", "TabError"):
            r["bekommen"] = fehler["art"]
            erg.append(r)
            continue
        try:
            erwartet = eval(compile(t["erwartet"], "<test>", "eval"), dict(ns))
            r["erwartet"] = _prepped_kurz(erwartet)
        except BaseException as e:
            r["kaputt"] = True
            r["erwartet"] = t["erwartet"][:300]
            erg.append(r)
            continue
        try:
            bekommen = eval(compile(t["aufruf"], "<test>", "eval"), ns)
            r["bekommen"] = _prepped_kurz(bekommen)
            r["ok"] = bool(bekommen == erwartet) and (type(bekommen) is not bool or type(erwartet) is bool)
        except BaseException as e:
            f = _prepped_fehler(e)
            r["bekommen"] = f["art"] + (": " + f["text"] if f["text"] else "")
            r["zeile"] = f["zeile"]
            if isinstance(e, SyntaxError) and f["zeile"] is not None and t["aufruf"]:
                r["kaputt"] = True
        erg.append(r)
    _prepped_zurueck(marke)
    return json.dumps({"fehler": fehler, "tests": erg})
\`;
async function pythonLaden() {
  if (py) return py;
  postMessage({ typ: "laedt" });
  const m = await import(BASIS + "pyodide.mjs");
  py = await m.loadPyodide({ indexURL: BASIS, lockFileURL: BASIS + "pyodide-lock.json", packages: [], fullStdLib: false, checkAPIVersion: false });
  py.setStdout({ write: (b) => { schreiben(new TextDecoder().decode(b)); return b.length; } });
  py.setStderr({ write: (b) => { schreiben(new TextDecoder().decode(b)); return b.length; } });
  py.setStdin({ stdin: () => (eingaben.length ? eingaben.shift() : undefined), isatty: false });
  py.globals.set("_prepped_marke", () => ausgabe.length);
  py.globals.set("_prepped_zurueck", (n) => { ausgabe = ausgabe.slice(0, n); });
  py.runPython(PY_LAUF);
  netzWeg();
  return py;
}
function kurz(s) { s = String(s); return s.length <= 300 ? s : s.slice(0, 297) + "..."; }
function zeigen(w) {
  if (typeof w === "string") return JSON.stringify(w);
  if (typeof w === "undefined") return "undefined";
  if (typeof w === "function") return "[Funktion]";
  if (typeof w === "bigint") return w + "n";
  try { const j = JSON.stringify(w); return j === undefined ? String(w) : j; } catch (_) { return String(w); }
}
function logText(w) { return typeof w === "string" ? w : zeigen(w); }
function gleich(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (_) { return false; }
}
// Zeile im eigenen Code aus dem Stapel (new Function: 2 Zeilen Kopf + 1 Zeile "use strict")
function jsZeile(e) {
  const m = /<anonymous>:(\\d+):\\d+/.exec(String(e && e.stack || ""));
  if (!m) return null;
  const z = Number(m[1]) - 3;
  return z >= 1 ? z : null;
}
function jsLauf(code, tests) {
  const konsole = {};
  for (const n of ["log", "info", "warn", "error", "debug"]) konsole[n] = (...a) => schreiben(a.map(logText).join(" ") + "\\n");
  const eingabe = () => (eingaben.length ? eingaben.shift() : null);
  const huelle = (rumpf) => new Function("console", "prompt", "alert", '"use strict";\\n' + rumpf);
  const testTeil = tests.map((t) => "[() => (" + t.aufruf + "\\n), () => (" + t.erwartet + "\\n)]").join(",");
  let fn = null, testsKaputt = false, fehler = null;
  try { fn = huelle(code + "\\n;return [" + testTeil + "];"); } catch (e) {
    try { huelle(code); testsKaputt = true; fn = huelle(code + "\\n;return [];"); } catch (e2) { fehler = { art: e2.name || "SyntaxError", text: kurz(e2.message), zeile: null }; }
  }
  let paare = [];
  if (fn) {
    try { paare = fn(konsole, eingabe, (x) => schreiben(String(x) + "\\n")) || []; } catch (e) { fehler = { art: (e && e.name) || "Error", text: kurz(e && e.message || e), zeile: jsZeile(e) }; }
  }
  const marke = ausgabe.length;
  const erg = tests.map((t, i) => {
    const r = { ok: false, bekommen: "", erwartet: "", zeile: null, kaputt: false };
    if (testsKaputt) { r.kaputt = true; r.erwartet = kurz(t.erwartet); return r; }
    const p = paare[i];
    if (!p) { r.bekommen = fehler ? fehler.art : "nicht gelaufen"; return r; }
    let erwartet;
    try { erwartet = p[1](); r.erwartet = kurz(zeigen(erwartet)); } catch (e) { r.kaputt = true; r.erwartet = kurz(t.erwartet); return r; }
    try { const b = p[0](); r.bekommen = kurz(zeigen(b)); r.ok = gleich(b, erwartet); }
    catch (e) { r.bekommen = kurz(((e && e.name) || "Error") + ": " + (e && e.message || e)); r.zeile = jsZeile(e); }
    return r;
  });
  ausgabe = ausgabe.slice(0, marke);
  return { fehler, tests: erg };
}
// ---- SQL (PGlite): eine Datenbank im Speicher, für jeden Lauf ein frisches Schema „public“ ----
async function sqlLaden() {
  if (pg) return pg;
  postMessage({ typ: "laedt" });
  const m = await import(PG_BASIS + "index.js");
  pg = await m.PGlite.create();
  netzWeg();
  return pg;
}
function zelle(w) {
  if (w === null || w === undefined) return null;
  if (w instanceof Date) return isNaN(w.getTime()) ? String(w) : w.toISOString().replace("T00:00:00.000Z", "").replace("T", " ").replace(".000Z", "");
  if (typeof w === "bigint") return w.toString();
  if (typeof w === "number") return Number.isInteger(w) ? String(w) : String(Math.round(w * 1e9) / 1e9);
  if (typeof w === "boolean") return w ? "true" : "false";
  if (w instanceof Uint8Array) return "\\\\x" + Array.from(w.slice(0, 64), (b) => b.toString(16).padStart(2, "0")).join("");
  if (typeof w === "object") { try { return JSON.stringify(w); } catch (_) { return String(w); } }
  return kurz(String(w));
}
function tabelle(r) {
  const spalten = (r.fields || []).map((f) => String(f.name));
  const zeilen = (r.rows || []).slice(0, MAX_ZEILEN).map((z) => (Array.isArray(z) ? z : Object.values(z)).map(zelle));
  return { spalten, zeilen, anzahl: (r.rows || []).length, betroffen: typeof r.affectedRows === "number" ? r.affectedRows : null };
}
// Zeile (1-basiert) aus der Zeichenposition, die Postgres beim Fehler meldet
function sqlFehler(e, text) {
  const pos = Number(e && e.position);
  let zeile = null;
  if (pos > 0 && typeof text === "string") zeile = text.slice(0, pos - 1).split("\\n").length;
  return { art: (e && e.code) ? "SQL " + e.code : "SQL", text: kurz(String(e && e.message || e)), zeile };
}
async function sqlLauf(d) {
  const db = await sqlLaden();
  postMessage({ typ: "start" });
  await db.exec("ROLLBACK; RESET ALL; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; SET search_path TO public;").catch(() =>
    db.exec("RESET ALL; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; SET search_path TO public;"));
  const schema = String(d.schema || "");
  if (schema.trim()) {
    try { await db.exec(schema); } catch (e) { return { schemaFehler: sqlFehler(e, schema), fehler: null, ergebnisse: [], nachher: [] }; }
  }
  const code = String(d.code || "");
  let ergebnisse = [], fehler = null;
  if (code.trim()) {
    try { ergebnisse = (await db.exec(code, { rowMode: "array" })).map(tabelle); }
    catch (e) { fehler = sqlFehler(e, code); }
  }
  // Prüf-Abfragen danach (z. B. nach UPDATE den Tabelleninhalt, beim ER-Diagramm die angelegten Tabellen)
  const nachher = [];
  for (const q of Array.isArray(d.nachher) ? d.nachher.slice(0, 10) : []) {
    try { const r = await db.exec(String(q), { rowMode: "array" }); nachher.push(tabelle(r[r.length - 1] || {})); }
    catch (e) { await db.exec("ROLLBACK").catch(() => {}); nachher.push({ fehler: sqlFehler(e, String(q)) }); }
  }
  return { schemaFehler: null, fehler, ergebnisse: ergebnisse.slice(-20), nachher };
}
onmessage = async (ev) => {
  const d = ev.data || {};
  if (d.typ !== "lauf") return;
  if (d.sprache === "sql") {
    ausgabe = ""; abgeschnitten = false;
    try {
      let e;
      try { await sqlLaden(); } catch (x) { postMessage({ typ: "kaputt", text: String(x && x.message || x) }); return; }
      e = await sqlLauf(d);
      postMessage({ typ: "fertig", ergebnis: { ausgabe: "", abgeschnitten: false, fehler: e.fehler, tests: [], sql: e } });
    } catch (e) {
      postMessage({ typ: "fertig", ergebnis: { ausgabe: "", abgeschnitten: false, fehler: { art: "Fehler", text: kurz(e && e.message || e), zeile: null }, tests: [] } });
    }
    return;
  }
  ausgabe = ""; abgeschnitten = false;
  eingaben = String(d.eingabe || "").split("\\n");
  if (eingaben.length && eingaben[eingaben.length - 1] === "") eingaben.pop();
  const tests = Array.isArray(d.tests) ? d.tests.map((t) => ({ aufruf: String(t.aufruf || ""), erwartet: String(t.erwartet || "") })) : [];
  try {
    if (d.sprache === "python") {
      let p;
      try { p = await pythonLaden(); } catch (e) { postMessage({ typ: "kaputt", text: String(e && e.message || e) }); return; }
      postMessage({ typ: "start" });
      const roh = p.globals.get("_prepped_lauf")(String(d.code || ""), JSON.stringify(tests));
      const e = JSON.parse(roh);
      postMessage({ typ: "fertig", ergebnis: { ausgabe, abgeschnitten, fehler: e.fehler, tests: e.tests } });
    } else {
      netzWeg();
      postMessage({ typ: "start" });
      const e = jsLauf(String(d.code || ""), tests);
      postMessage({ typ: "fertig", ergebnis: { ausgabe, abgeschnitten, fehler: e.fehler, tests: e.tests } });
    }
  } catch (e) {
    postMessage({ typ: "fertig", ergebnis: { ausgabe, abgeschnitten, fehler: { art: "Fehler", text: kurz(e && e.message || e), zeile: null }, tests: [] } });
  }
};
`;
}

/**
 * HTML des Rahmens. Er nimmt Aufträge nur vom umgebenden Fenster an (event.source === parent), antwortet mit der
 * Auftragsnummer und hält pro Sprache einen Worker (Python bleibt geladen). Läuft ein Auftrag länger als LAUF_MS,
 * wird der Worker beendet (beim nächsten Mal neu, Python lädt dann aus dem Browser-Cache).
 */
export function sandboxHtml(basis: string): string {
  const quelle = workerQuelle(basis, MAX_AUSGABE);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Code</title></head><body><script>
"use strict";
const QUELLE = ${JSON.stringify(quelle).replace(/</g, "\\u003c")};
const LAUF_MS = ${LAUF_MS};
const url = URL.createObjectURL(new Blob([QUELLE], { type: "text/javascript" }));
const worker = {};
function holen(sprache) {
  if (!worker[sprache]) worker[sprache] = new Worker(url);
  return worker[sprache];
}
function beenden(sprache) {
  try { worker[sprache] && worker[sprache].terminate(); } catch (_) {}
  worker[sprache] = null;
}
let laeuft = false;
const warteschlange = [];
function weiter() {
  if (laeuft || !warteschlange.length) return;
  laeuft = true;
  const a = warteschlange.shift();
  const sprache = a.sprache === "javascript" || a.sprache === "sql" ? a.sprache : "python";
  const w = holen(sprache);
  let uhr = null;
  const fertig = (antwort) => {
    clearTimeout(uhr);
    w.onmessage = null; w.onerror = null;
    parent.postMessage(Object.assign({ typ: "prepped-code-ergebnis", nr: a.nr }, antwort), "*");
    laeuft = false;
    weiter();
  };
  w.onmessage = (ev) => {
    const d = ev.data || {};
    if (d.typ === "laedt") parent.postMessage({ typ: "prepped-code-status", nr: a.nr, status: "laedt" }, "*");
    else if (d.typ === "start") {
      parent.postMessage({ typ: "prepped-code-status", nr: a.nr, status: "laeuft" }, "*");
      uhr = setTimeout(() => { beenden(sprache); fertig({ zeit: true }); }, LAUF_MS);
    } else if (d.typ === "kaputt") { beenden(sprache); fertig({ kaputt: String(d.text || "") }); }
    else if (d.typ === "fertig") fertig({ ergebnis: d.ergebnis });
  };
  w.onerror = (ev) => { beenden(sprache); fertig({ kaputt: String((ev && ev.message) || "Worker-Fehler") }); };
  w.postMessage({ typ: "lauf", sprache, code: a.code, tests: a.tests, eingabe: a.eingabe, schema: a.schema, nachher: a.nachher });
}
addEventListener("message", (ev) => {
  if (ev.source !== parent) return;
  const d = ev.data || {};
  if (d.typ !== "prepped-code-lauf" || typeof d.nr !== "number") return;
  warteschlange.push({ nr: d.nr, sprache: d.sprache, code: String(d.code || "").slice(0, 20000), tests: Array.isArray(d.tests) ? d.tests.slice(0, 40) : [], eingabe: String(d.eingabe || "").slice(0, 2000), schema: String(d.schema || "").slice(0, 60000), nachher: Array.isArray(d.nachher) ? d.nachher.slice(0, 10).map((q) => String(q).slice(0, 4000)) : [] });
  weiter();
});
parent.postMessage({ typ: "prepped-code-bereit" }, "*");
</script></body></html>`;
}
