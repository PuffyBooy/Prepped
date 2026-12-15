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
export type LaufAuftrag = { sprache: "python" | "javascript"; code: string; tests: { aufruf: string; erwartet: string }[]; eingabe: string };

type Offen = { aufloesen: (e: LaufErgebnis) => void; status?: (s: LaufStatus) => void; uhr: ReturnType<typeof setTimeout> };

let rahmen: HTMLIFrameElement | null = null;
let bereit: Promise<void> | null = null;
let naechsteNr = 1;
const offen = new Map<number, Offen>();

function empfangen(ev: MessageEvent) {
  if (!rahmen || ev.source !== rahmen.contentWindow) return;
  const d = ev.data as { typ?: string; nr?: number; status?: LaufStatus; zeit?: boolean; kaputt?: string; ergebnis?: Omit<Extract<LaufErgebnis, { art: "ok" }>, "art"> };
  if (typeof d?.nr !== "number") return;
  const o = offen.get(d.nr);
  if (!o) return;
  if (d.typ === "prepped-code-status" && d.status) return o.status?.(d.status);
  if (d.typ !== "prepped-code-ergebnis") return;
  offen.delete(d.nr);
  clearTimeout(o.uhr);
  if (d.zeit) o.aufloesen({ art: "zeit" });
  else if (typeof d.kaputt === "string") o.aufloesen({ art: "kaputt", text: d.kaputt });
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
