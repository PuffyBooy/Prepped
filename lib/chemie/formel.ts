/**
 * Formel-Parser für die Chemie-Bausteine (Schalter reaktionsgleichung und molekuel): liest Formeln wie Fe2O3, Ca(OH)2,
 * [Cu(NH3)4]SO4, CuSO4·5H2O, CH3COOH, Ionen (Fe3+, SO4^2-, NH4+, SO₄²⁻, „SO4 2-“), Elektronen (e-) und den Zustand
 * am Ende ((s), (l), (g), (aq)). Ergebnis: Atome je Element, Ladung und Stücke zum Anzeigen (tief-/hochgestellt).
 * Reine Logik, läuft im Browser und am Server. Einheitentest: tests/einheit/chemie.ts.
 */
import { istElement } from "./elemente";

export const ZUSTAENDE = ["s", "l", "g", "aq"] as const;
export type Zustand = (typeof ZUSTAENDE)[number];

/** Ein Stück der Anzeige: normal, tiefgestellt (Anzahl) oder hochgestellt (Ladung) */
export type FormelStueck = { t: string; art: "n" | "tief" | "hoch" };

export type Formel = {
  /** Eingabe ohne Zustand, zum Wiedererkennen */
  roh: string;
  atome: Record<string, number>;
  ladung: number;
  zustand: Zustand | null;
  elektron: boolean;
  stuecke: FormelStueck[];
};

export type FormelErgebnis = { ok: true; formel: Formel } | { ok: false; fehler: string };

const TIEF = "₀₁₂₃₄₅₆₇₈₉";
const HOCH = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const MAX_LAENGE = 80;
const MAX_ANZAHL = 999;

/** Unicode-Ziffern und -Zeichen in einfache Schreibweise: H₂O → H2O, SO₄²⁻ → SO4^2-, Punkte → · */
function vereinheitlichen(s: string): string {
  let aus = "";
  let hoch = "";
  for (const c of s) {
    const t = TIEF.indexOf(c);
    const h = HOCH.indexOf(c);
    if (t >= 0) aus += String(t);
    else if (h >= 0) hoch += String(h);
    else if (c === "⁺") hoch += "+";
    else if (c === "⁻") hoch += "-";
    else {
      if (hoch) {
        aus += "^" + hoch;
        hoch = "";
      }
      aus += c === "−" || c === "–" ? "-" : c === "•" || c === "∙" || c === "⋅" || c === "*" ? "·" : c;
    }
  }
  if (hoch) aus += "^" + hoch;
  return aus;
}

/** Ladung am Ende abtrennen; gibt [Rumpf, Ladung] zurück (oder einen Fehler) */
function ladungAbtrennen(s: string): { rumpf: string; ladung: number } | { fehler: string } {
  const zahl = (z: string) => (z === "" ? 1 : Number(z));
  const vz = (v: string) => (v === "+" ? 1 : -1);
  let m = s.match(/\^(\d*)([+-])$/) ?? s.match(/\^([+-])(\d*)$/);
  if (m) {
    const [ziffern, zeichen] = /\d/.test(m[1]) || m[1] === "" ? [m[1], m[2]] : [m[2], m[1]];
    return { rumpf: s.slice(0, m.index).trimEnd(), ladung: vz(zeichen) * zahl(ziffern) };
  }
  if (s.includes("^")) return { fehler: "Ladung nach ^ bitte so schreiben: SO4^2- oder Fe^3+." };
  m = s.match(/\s+(\d*)([+-])$/);
  if (m) return { rumpf: s.slice(0, m.index), ladung: vz(m[2]) * zahl(m[1]) };
  // ein einzelnes Element mit Zahl und Zeichen (Fe3+, Ca2+, O2-): die Zahl ist die Ladung
  m = s.match(/^([A-Z][a-z]?)(\d+)([+-])$/);
  if (m && istElement(m[1])) return { rumpf: m[1], ladung: vz(m[3]) * Number(m[2]) };
  m = s.match(/(\++|-+)$/);
  if (m) return { rumpf: s.slice(0, m.index), ladung: vz(m[1][0]) * m[1].length };
  return { rumpf: s, ladung: 0 };
}

type Leser = { s: string; i: number; stuecke: FormelStueck[] };

function ziffernLesen(l: Leser): string {
  let z = "";
  while (l.i < l.s.length && /\d/.test(l.s[l.i])) z += l.s[l.i++];
  return z;
}

function dazu(ziel: Record<string, number>, quelle: Record<string, number>, faktor: number) {
  for (const [el, n] of Object.entries(quelle)) ziel[el] = (ziel[el] ?? 0) + n * faktor;
}

/** Eine Gruppe bis zur schließenden Klammer (oder zum Ende des Teils) lesen */
function gruppeLesen(l: Leser, schluss: ")" | "]" | null): Record<string, number> | string {
  const atome: Record<string, number> = {};
  let leer = true;
  while (l.i < l.s.length) {
    const c = l.s[l.i];
    if (c === ")" || c === "]") {
      if (schluss === null) return `Klammer „${c}“ ohne passende öffnende Klammer.`;
      if (c !== schluss) return `Klammern passen nicht zusammen („${schluss === ")" ? "(" : "["}“ und „${c}“).`;
      if (leer) return "Leere Klammer.";
      return atome;
    }
    if (c === "(" || c === "[") {
      l.stuecke.push({ t: c, art: "n" });
      l.i++;
      const innen = gruppeLesen(l, c === "(" ? ")" : "]");
      if (typeof innen === "string") return innen;
      if (l.i >= l.s.length) return `Klammer „${c}“ wird nicht geschlossen.`;
      l.stuecke.push({ t: l.s[l.i], art: "n" });
      l.i++;
      const z = ziffernLesen(l);
      if (z) l.stuecke.push({ t: z, art: "tief" });
      const n = z ? Number(z) : 1;
      if (n < 1 || n > MAX_ANZAHL) return "Anzahl hinter der Klammer ist zu groß oder 0.";
      dazu(atome, innen, n);
      leer = false;
      continue;
    }
    if (/[A-Z]/.test(c)) {
      const zwei = c + (l.s[l.i + 1] ?? "");
      let symbol: string;
      if (/[a-z]/.test(l.s[l.i + 1] ?? "")) {
        if (istElement(zwei)) symbol = zwei;
        else return `Unbekanntes Element „${zwei}“.`;
      } else if (istElement(c)) symbol = c;
      else return `Unbekanntes Element „${c}“.`;
      l.i += symbol.length;
      l.stuecke.push({ t: symbol, art: "n" });
      const z = ziffernLesen(l);
      if (z) l.stuecke.push({ t: z, art: "tief" });
      const n = z ? Number(z) : 1;
      if (n < 1 || n > MAX_ANZAHL) return `Anzahl bei ${symbol} ist zu groß oder 0.`;
      atome[symbol] = (atome[symbol] ?? 0) + n;
      leer = false;
      continue;
    }
    if (/[a-z]/.test(c)) return `„${c}“: Elementsymbole beginnen mit einem Großbuchstaben (z. B. Co, nicht co).`;
    if (/\d/.test(c)) return "Zahl an falscher Stelle (Koeffizienten gehören nicht in die Formel).";
    return `Unerwartetes Zeichen „${c}“.`;
  }
  if (schluss) return `Klammer wird nicht geschlossen („${schluss}“ fehlt).`;
  if (leer) return "Leere Formel.";
  return atome;
}

/** Formel lesen. Fehlertexte auf Deutsch (für den Baukasten). */
export function formelLesen(eingabe: string): FormelErgebnis {
  let s = vereinheitlichen(String(eingabe ?? "")).trim();
  if (!s) return { ok: false, fehler: "Leere Formel." };
  if (s.length > MAX_LAENGE) return { ok: false, fehler: "Formel ist zu lang." };
  let zustand: Zustand | null = null;
  const zm = s.match(/\s*\((s|l|g|aq)\)$/);
  if (zm) {
    zustand = zm[1] as Zustand;
    s = s.slice(0, zm.index).trim();
  }
  // Elektron (für Teilgleichungen): e-, e^-, e⁻
  if (/^e(\^?-|\^?1-|\^-1)$/.test(s)) return { ok: true, formel: { roh: s, atome: {}, ladung: -1, zustand, elektron: true, stuecke: [{ t: "e", art: "n" }, { t: "−", art: "hoch" }] } };
  const lad = ladungAbtrennen(s);
  if ("fehler" in lad) return { ok: false, fehler: lad.fehler };
  const rumpf = lad.rumpf.replace(/\s+/g, "");
  if (!rumpf) return { ok: false, fehler: "Leere Formel." };
  const teile = rumpf.split("·");
  const atome: Record<string, number> = {};
  const stuecke: FormelStueck[] = [];
  for (let k = 0; k < teile.length; k++) {
    const teil = teile[k];
    if (!teil) return { ok: false, fehler: "Vor oder nach dem Punkt fehlt etwas (z. B. CuSO4·5H2O)." };
    if (k > 0) stuecke.push({ t: "·", art: "n" });
    const l: Leser = { s: teil, i: 0, stuecke };
    const mult = ziffernLesen(l);
    if (mult && k === 0) return { ok: false, fehler: "Zahl vor der Formel: Koeffizienten setzt die Übung selbst – bitte nur die Formel (z. B. H2O statt 2H2O)." };
    if (mult) stuecke.push({ t: mult, art: "n" });
    const n = mult ? Number(mult) : 1;
    if (n < 1 || n > MAX_ANZAHL) return { ok: false, fehler: "Zahl vor dem Kristallwasser ist zu groß oder 0." };
    const g = gruppeLesen(l, null);
    if (typeof g === "string") return { ok: false, fehler: g };
    dazu(atome, g, n);
  }
  if (lad.ladung !== 0) stuecke.push({ t: ladungText(lad.ladung), art: "hoch" });
  return { ok: true, formel: { roh: s, atome, ladung: lad.ladung, zustand, elektron: false, stuecke } };
}

/** Ladung zum Hochstellen: 2+ → „2+“, −1 → „−“ (mit echtem Minuszeichen) */
export function ladungText(ladung: number): string {
  if (!ladung) return "";
  const n = Math.abs(ladung);
  return `${n > 1 ? n : ""}${ladung > 0 ? "+" : "−"}`;
}

const HOCH_ZEICHEN: Record<string, string> = { "+": "⁺", "−": "⁻", "-": "⁻" };
/** Formel als Text mit Unicode-Tief-/Hochzahlen (Fe₂O₃, SO₄²⁻), optional mit Zustand „(aq)“ */
export function formelUnicode(f: Formel, mitZustand = false): string {
  const t = f.stuecke
    .map((s) => (s.art === "tief" ? [...s.t].map((c) => TIEF[Number(c)]).join("") : s.art === "hoch" ? [...s.t].map((c) => (/\d/.test(c) ? HOCH[Number(c)] : HOCH_ZEICHEN[c] ?? c)).join("") : s.t))
    .join("");
  return mitZustand && f.zustand ? `${t} (${f.zustand})` : t;
}

/** Formel-Text (Eingabe) als Unicode – unlesbare Eingaben bleiben, wie sie sind */
export function formelTextUnicode(eingabe: string, mitZustand = false): string {
  const g = formelLesen(eingabe);
  return g.ok ? formelUnicode(g.formel, mitZustand) : eingabe;
}

/** Summenformel in Hill-Reihenfolge (C, H, dann alphabetisch; ohne C alles alphabetisch) als einfacher Text: C2H6O */
export function hillFormel(atome: Record<string, number>): string {
  const els = Object.keys(atome).filter((e) => atome[e] > 0);
  const mitC = els.includes("C");
  const sortiert = els.sort((a, b) => {
    if (mitC) {
      const rang = (e: string) => (e === "C" ? 0 : e === "H" ? 1 : 2);
      if (rang(a) !== rang(b)) return rang(a) - rang(b);
    }
    return a.localeCompare(b, "en");
  });
  return sortiert.map((e) => `${e}${atome[e] > 1 ? atome[e] : ""}`).join("");
}

/** Haben zwei Atom-Zählungen dieselben Elemente in derselben Anzahl? */
export function gleicheAtome(a: Record<string, number>, b: Record<string, number>): boolean {
  const els = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const e of els) if ((a[e] ?? 0) !== (b[e] ?? 0)) return false;
  return true;
}
