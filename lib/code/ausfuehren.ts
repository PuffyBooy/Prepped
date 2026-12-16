"use client";

/**
 * Code ausführen (Code-Feld, Schalter code_feld) – im Browser: ein unsichtbarer, abgeschotteter Rahmen
 * (/api/code/sandbox, lib/code/sandbox.ts) für die ganze Seite, Aufträge der Reihe nach.
 */
import { GESAMT_MS } from "./sandbox-zeiten";

export type CodeFehler = { art: string; text: string; zeile: number | null };
export type TestErgebnis = { ok: boolean; bekommen: string; erwartet: string; zeile: number | null; kaputt: boolean };
export type LaufErgebnis =
  | { art: "ok"; ausgabe: string; abgeschnitten: boolean; fehler: CodeFehler | null; tests: TestErgebnis[] }
  | { art: "zeit" }
  | { art: "kaputt"; text: string };
export type LaufStatus = "laedt" | "laeuft";
/** SQL (PGlite): eine Ergebnistabelle; Zellen als Text (null = NULL) */
export type SqlTabelle = { spalten: string[]; zeilen: (string | null)[][]; anzahl: number; betroffen: number | null };
export type SqlFehler = CodeFehler;
export type SqlErgebnis =
  | { art: "ok"; schemaFehler: SqlFehler | null; fehler: SqlFehler | null; ergebnisse: SqlTabelle[]; nachher: (SqlTabelle | { fehler: SqlFehler })[] }
  | { art: "zeit" }
  | { art: "kaputt"; text: string };
/** SQL-Auftrag: frische Datenbank → `schema` (Beispiel-Daten) → `code` → Prüf-Abfragen `nachher` */
export type SqlAuftrag = { schema: string; code: string; nachher?: string[] };
export type LaufAuftrag = { sprache: "python" | "javascript"; code: string; tests: { aufruf: string; erwartet: string }[]; eingabe: string };

type Offen = { aufloesen: (e: LaufErgebnis) => void; roh?: (ergebnis: { sql?: unknown }) => void; status?: (s: LaufStatus) => void; uhr: ReturnType<typeof setTimeout> };

let rahmen: HTMLIFrameElement | null = null;
let bereit: Promise<void> | null = null;
let naechsteNr = 1;
const offen = new Map<number, Offen>();

function empfangen(ev: MessageEvent) {
  if (!rahmen || ev.source !== rahmen.contentWindow) return;
  const d = ev.data as { typ?: string; nr?: number; status?: LaufStatus; zeit?: boolean; kaputt?: string; ergebnis?: Omit<Extract<LaufErgebnis, { art: "ok" }>, "art"> & { sql?: unknown } };
  if (typeof d?.nr !== "number") return;
  const o = offen.get(d.nr);
  if (!o) return;
  if (d.typ === "prepped-code-status" && d.status) return o.status?.(d.status);
  if (d.typ !== "prepped-code-ergebnis") return;
  offen.delete(d.nr);
  clearTimeout(o.uhr);
  if (d.zeit) o.aufloesen({ art: "zeit" });
  else if (typeof d.kaputt === "string") o.aufloesen({ art: "kaputt", text: d.kaputt });
  else if (d.ergebnis && o.roh) o.roh(d.ergebnis);
  else if (d.ergebnis) o.aufloesen({ art: "ok", ausgabe: String(d.ergebnis.ausgabe ?? ""), abgeschnitten: !!d.ergebnis.abgeschnitten, fehler: d.ergebnis.fehler ?? null, tests: d.ergebnis.tests ?? [] });
  else o.aufloesen({ art: "kaputt", text: "leere Antwort" });
}

function rahmenHolen(): Promise<void> {
  if (bereit && rahmen?.isConnected) return bereit;
  rahmen?.remove();
  const r = document.createElement("iframe");
  r.setAttribute("sandbox", "allow-scripts");
  r.setAttribute("aria-hidden", "true");
  r.tabIndex = -1;
  r.title = "Code";
  r.src = "/api/code/sandbox";
  r.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
  rahmen = r;
  bereit = new Promise<void>((ok) => {
    const warten = (ev: MessageEvent) => {
      if (ev.source !== r.contentWindow || (ev.data as { typ?: string })?.typ !== "prepped-code-bereit") return;
      window.removeEventListener("message", warten);
      ok();
    };
    window.addEventListener("message", warten);
  });
  window.removeEventListener("message", empfangen);
  window.addEventListener("message", empfangen);
  document.body.appendChild(r);
  return bereit;
}

/** Rahmen wegwerfen (hängt fest): alle offenen Aufträge enden mit „Zeit“ */
function neuStarten() {
  rahmen?.remove();
  rahmen = null;
  bereit = null;
  for (const [nr, o] of offen) {
    clearTimeout(o.uhr);
    o.aufloesen({ art: "zeit" });
    offen.delete(nr);
  }
}

/** Einen Auftrag ausführen. `status` meldet „Python wird geladen“ bzw. „läuft“. */
export async function codeAusfuehren(auftrag: LaufAuftrag, status?: (s: LaufStatus) => void): Promise<LaufErgebnis> {
  await rahmenHolen();
  const nr = naechsteNr++;
  return new Promise<LaufErgebnis>((aufloesen) => {
    const uhr = setTimeout(neuStarten, GESAMT_MS);
    offen.set(nr, { aufloesen, status, uhr });
    rahmen?.contentWindow?.postMessage({ typ: "prepped-code-lauf", nr, ...auftrag }, "*");
  });
}

/** SQL ausführen (PGlite im selben abgeschotteten Rahmen). `status` meldet „SQL wird geladen“ bzw. „läuft“. */
export async function sqlAusfuehren(auftrag: SqlAuftrag, status?: (s: LaufStatus) => void): Promise<SqlErgebnis> {
  await rahmenHolen();
  const nr = naechsteNr++;
  return new Promise<SqlErgebnis>((fertig) => {
    const uhr = setTimeout(neuStarten, GESAMT_MS);
    offen.set(nr, {
      // Zeit/kaputt kommen über aufloesen (gleiche Form wie bei Python/JS)
      aufloesen: (e) => fertig(e.art === "ok" ? { art: "kaputt", text: "keine SQL-Antwort" } : e),
      roh: (ergebnis) => {
        const s = ergebnis.sql as Omit<Extract<SqlErgebnis, { art: "ok" }>, "art"> | undefined;
        if (!s) {
          const f = (ergebnis as { fehler?: SqlFehler | null }).fehler;
          return fertig({ art: "ok", schemaFehler: null, fehler: f ?? { art: "Fehler", text: "leere Antwort", zeile: null }, ergebnisse: [], nachher: [] });
        }
        fertig({ art: "ok", schemaFehler: s.schemaFehler ?? null, fehler: s.fehler ?? null, ergebnisse: s.ergebnisse ?? [], nachher: s.nachher ?? [] });
      },
      status,
      uhr,
    });
    rahmen?.contentWindow?.postMessage({ typ: "prepped-code-lauf", nr, sprache: "sql", code: auftrag.code, schema: auftrag.schema, nachher: auftrag.nachher ?? [], tests: [], eingabe: "" }, "*");
  });
}
