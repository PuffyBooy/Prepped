import { auswerten, einsetzen, zahlText, zufallsWerte, type Variable, type Werte } from "./rechnen";

/**
 * Etappe 12 (Schalter mathe_interaktiv): Rechen-Hilfen für die Mathe-Bausteine (Rechenweg, Variante, Graph, Waage).
 * Keine fremde Bibliothek: Terme werden mit dem Formel-Rechner aus lib/rechnen.ts an vielen Stellen verglichen,
 * lineare Gleichungen (Waage) rechnen exakt mit Brüchen. Läuft im Browser und am Server.
 */

/* ------------------------------ Terme vergleichen ------------------------------ */

const FUNKTIONSNAMEN = new Set(["sqrt", "abs", "round", "sin", "cos", "tan", "ln", "log", "exp", "pi"]);

/** Schreibweisen vereinheitlichen: x² → x^2, 2xy → 2x*y, Minus/Mal-Zeichen, Leerzeichen */
export function termVorbereiten(t: string): string {
  // erst die Hochzahlen (NFKC machte aus „x²“ sonst „x2“)
  return t
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .normalize("NFKC")
    .replace(/[−–]/g, "-")
    .replace(/[·×⋅]/g, "*")
    .replace(/÷/g, "/")
    .replace(/[a-z]+/gi, (w) => (FUNKTIONSNAMEN.has(w.toLowerCase()) ? w.toLowerCase() : w.toLowerCase().split("").join("*")))
    .trim();
}

function variablenIn(t: string): string[] {
  const aus = new Set<string>();
  for (const m of t.matchAll(/[a-z]+/g)) if (!FUNKTIONSNAMEN.has(m[0])) for (const c of m[0]) aus.add(c);
  return [...aus];
}

const STELLEN = [-2.71, -1.37, -0.43, 0.61, 1.73, 2.39, 3.11];

/** Zwei Terme gleichwertig? Rechnet beide an mehreren Stellen aus (2x+3 = 3+2x, 1/2 = 0,5, 2(x+1) = 2x+2). */
function termGleich(a: string, b: string): boolean {
  const ta = termVorbereiten(a);
  const tb = termVorbereiten(b);
  if (!ta || !tb) return false;
  const namen = [...new Set([...variablenIn(ta), ...variablenIn(tb)])];
  let gut = 0;
  for (let i = 0; i < STELLEN.length; i++) {
    const werte: Werte = {};
    namen.forEach((n, j) => (werte[n] = STELLEN[(i + j * 3) % STELLEN.length] + j * 0.17));
    let va: number;
    let vb: number;
    try {
      va = auswerten(ta, werte);
    } catch {
      va = Number.NaN;
    }
    try {
      vb = auswerten(tb, werte);
    } catch {
      vb = Number.NaN;
    }
    if (Number.isNaN(va) !== Number.isNaN(vb)) return false;
    if (Number.isNaN(va)) continue;
    if (Math.abs(va - vb) > 1e-9 * Math.max(1, Math.abs(va), Math.abs(vb))) return false;
    gut++;
  }
  return gut >= 3;
}

/**
 * Stimmt eine getippte Antwort mit dem erwarteten Zwischenergebnis überein? Terme und Zahlen werden normalisiert
 * verglichen; Gleichungen seitenweise (auch vertauscht). „3“ passt zu „x = 3“, „x = 3“ zu „3“.
 */
export function antwortGleich(eingabe: string, erwartet: string): boolean {
  const e = eingabe.split("=").map((s) => s.trim());
  const r = erwartet.split("=").map((s) => s.trim());
  if (e.some((s) => !s) || r.some((s) => !s) || e.length > 2 || r.length > 2) return false;
  if (e.length === 2 && r.length === 2) return (termGleich(e[0], r[0]) && termGleich(e[1], r[1])) || (termGleich(e[0], r[1]) && termGleich(e[1], r[0]));
  const einzeln = (s: string) => /^[a-z]$/i.test(termVorbereiten(s));
  if (e.length === 1 && r.length === 2) return (einzeln(r[0]) && termGleich(e[0], r[1])) || (einzeln(r[1]) && termGleich(e[0], r[0]));
  if (e.length === 2 && r.length === 1) return (einzeln(e[0]) && termGleich(e[1], r[0])) || (einzeln(e[1]) && termGleich(e[0], r[0]));
  return termGleich(e[0], r[0]);
}

/* ------------------------------ Brüche (exakt) ------------------------------ */

export type Bruch = { z: number; n: number };

function ggt(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function bruch(z: number, n = 1): Bruch {
  if (n === 0) throw new Error("Division durch 0");
  if (!Number.isSafeInteger(z) || !Number.isSafeInteger(n) || Math.abs(z) > 1e12 || Math.abs(n) > 1e12) throw new Error("Zahlen zu groß");
  const g = ggt(z, n);
  const s = n < 0 ? -1 : 1;
  return { z: (s * z) / g || 0, n: (s * n) / g };
}

/** Dezimalzahl als Bruch (höchstens 6 Nachkommastellen): 0,25 → 1/4 */
export function bruchAusZahl(x: number): Bruch {
  for (let k = 0; k <= 6; k++) {
    const f = 10 ** k;
    const z = Math.round(x * f);
    if (Math.abs(z / f - x) < 1e-9) return bruch(z, f);
  }
  throw new Error("Zahl nicht exakt darstellbar");
}

export const plus = (a: Bruch, b: Bruch) => bruch(a.z * b.n + b.z * a.n, a.n * b.n);
export const minus = (a: Bruch, b: Bruch) => bruch(a.z * b.n - b.z * a.n, a.n * b.n);
export const mal = (a: Bruch, b: Bruch) => bruch(a.z * b.z, a.n * b.n);
export const durch = (a: Bruch, b: Bruch) => bruch(a.z * b.n, a.n * b.z);
export const istNull = (a: Bruch) => a.z === 0;
export const gleich = (a: Bruch, b: Bruch) => a.z === b.z && a.n === b.n;

/** „3“, „−3/4“ (echtes Minuszeichen) */
export function bruchText(a: Bruch): string {
  const s = a.z < 0 ? "−" : "";
  return a.n === 1 ? `${s}${Math.abs(a.z)}` : `${s}${Math.abs(a.z)}/${a.n}`;
}

/* ------------------------------ Lineare Terme a·x + b ------------------------------ */

export type Linear = { x: Bruch; c: Bruch };

const lin = (x: Bruch, c: Bruch): Linear => ({ x, c });
const NULL = bruch(0);

/**
 * Liest einen linearen Term in x: Zahlen (auch 0,5 und Brüche 3/4), x, + − · ÷, Klammern, „2x“ und „2(x+1)“.
 * Liefert null, wenn der Term nicht linear oder nicht lesbar ist (z. B. x², x·x, ÷x).
 */
export function linearLesen(text: string): Linear | null {
  const s = text.normalize("NFKC").replace(/[−–]/g, "-").replace(/[·×⋅*]/g, "*").replace(/[÷:]/g, "/").replace(/,/g, ".").replace(/\s+/g, "").toLowerCase();
  if (!s || s.length > 120 || !/^[0-9.x+\-*/()]+$/.test(s)) return null;
  let i = 0;
  const sieh = () => s[i];
  try {
    const summe = (): Linear => {
      let v = produkt();
      while (sieh() === "+" || sieh() === "-") {
        const op = s[i++];
        const r = produkt();
        v = op === "+" ? lin(plus(v.x, r.x), plus(v.c, r.c)) : lin(minus(v.x, r.x), minus(v.c, r.c));
      }
      return v;
    };
    const produkt = (): Linear => {
      let v = vorzeichen();
      for (;;) {
        const c = sieh();
        if (c === "*" || c === "/") {
          i++;
          const r = vorzeichen();
          if (c === "*") v = linMal(v, r);
          else {
            if (!istNull(r.x) || istNull(r.c)) throw new Error("nicht linear");
            v = lin(durch(v.x, r.c), durch(v.c, r.c));
          }
        } else if (c === "x" || c === "(" || (c !== undefined && /[0-9.]/.test(c))) v = linMal(v, grund());
        else return v;
      }
    };
    const vorzeichen = (): Linear => {
      if (sieh() === "-") {
        i++;
        const v = vorzeichen();
        return lin(minus(NULL, v.x), minus(NULL, v.c));
      }
      if (sieh() === "+") {
        i++;
        return vorzeichen();
      }
      return grund();
    };
    const grund = (): Linear => {
      const c = sieh();
      if (c === "x") {
        i++;
        return lin(bruch(1), NULL);
      }
      if (c === "(") {
        i++;
        const v = summe();
        if (sieh() !== ")") throw new Error("Klammer fehlt");
        i++;
        return v;
      }
      const m = /^[0-9]*\.?[0-9]+|^[0-9]+\.?/.exec(s.slice(i));
      if (!m) throw new Error("unerwartet");
      i += m[0].length;
      return lin(NULL, bruchAusZahl(Number(m[0])));
    };
    const v = summe();
    return i === s.length ? v : null;
  } catch {
    return null;
  }
}

function linMal(a: Linear, b: Linear): Linear {
  if (!istNull(a.x) && !istNull(b.x)) throw new Error("nicht linear");
  return lin(plus(mal(a.x, b.c), mal(a.c, b.x)), mal(a.c, b.c));
}

/** „3x + 4“, „−x“, „2/3·x − 1“, „0“ */
export function linearText(l: Linear): string {
  const teile: string[] = [];
  if (!istNull(l.x)) {
    const k = l.x;
    const betrag = bruch(Math.abs(k.z), k.n);
    const zahl = gleich(betrag, bruch(1)) ? "" : betrag.n === 1 ? String(betrag.z) : `${bruchText(betrag)}·`;
    teile.push(`${k.z < 0 ? "−" : ""}${zahl}x`);
  }
  if (!istNull(l.c) || !teile.length) {
    if (teile.length) teile.push(`${l.c.z < 0 ? "−" : "+"} ${bruchText(bruch(Math.abs(l.c.z), l.c.n))}`);
    else teile.push(bruchText(l.c));
  }
  return teile.join(" ");
}

/* ------------------------------ Gleichungs-Waage ------------------------------ */

export type Gleichung = { l: Linear; r: Linear };
export type Rechenart = "+" | "-" | "*" | "/";
export type Seite = "beide" | "links" | "rechts";
export const RECHENART_ZEICHEN: Record<Rechenart, string> = { "+": "+", "-": "−", "*": "·", "/": "÷" };
const RECHENART_WORT: Record<Rechenart, string> = { "+": "addiert", "-": "subtrahiert", "*": "multipliziert", "/": "dividiert" };

export function gleichungLesen(links: string, rechts: string): Gleichung | null {
  const l = linearLesen(links);
  const r = linearLesen(rechts);
  return l && r ? { l, r } : null;
}

export function gleichungText(g: Gleichung) {
  return `${linearText(g.l)} = ${linearText(g.r)}`;
}

/** Genau eine Lösung? (sonst taugt die Gleichung nicht für die Waage) */
export function eindeutigLoesbar(g: Gleichung): boolean {
  return !gleich(g.l.x, g.r.x);
}

/** Die Lösung (für die Kontrolle und den Text ohne Schalter) */
export function loesung(g: Gleichung): Bruch | null {
  const k = minus(g.l.x, g.r.x);
  return istNull(k) ? null : durch(minus(g.r.c, g.l.c), k);
}

function anwenden(t: Linear, art: Rechenart, w: Linear): Linear {
  switch (art) {
    case "+":
      return lin(plus(t.x, w.x), plus(t.c, w.c));
    case "-":
      return lin(minus(t.x, w.x), minus(t.c, w.c));
    case "*":
      return linMal(t, w);
    case "/":
      return lin(durch(t.x, w.c), durch(t.c, w.c));
  }
}

export type Umformung = { ok: true; g: Gleichung; text: string } | { ok: false; grund: string; g?: Gleichung; text: string };

/**
 * Eine Umformung auf die Waage anwenden. Erlaubt: auf BEIDEN Seiten dieselbe Zahl bzw. denselben x-Term addieren/
 * subtrahieren, mit einer Zahl ≠ 0 multiplizieren/dividieren. Alles andere wird nicht ausgeführt, sondern erklärt
 * (g = was dabei herauskäme, damit die Waage kippen kann).
 */
export function umformen(g: Gleichung, art: Rechenart, wertText: string, seite: Seite): Umformung {
  const w = linearLesen(wertText);
  const text = `${RECHENART_ZEICHEN[art]} ${wertText.trim()}`;
  if (!w) return { ok: false, grund: "Diese Zahl verstehe ich nicht. Erlaubt sind Zahlen wie 4, −2, 0,5, 3/4 oder ein x-Term wie 2x.", text };
  if ((art === "*" || art === "/") && !istNull(w.x))
    return { ok: false, grund: "Mit x multiplizieren oder durch x dividieren macht die Gleichung nicht einfacher – und x könnte 0 sein. Nimm eine Zahl.", text };
  if (art === "/" && istNull(w.c)) return { ok: false, grund: "Durch 0 kann man nicht dividieren.", text };
  if (art === "*" && istNull(w.c))
    return { ok: false, grund: "Mal 0 macht beide Seiten zu 0: Dann steht 0 = 0 da und das x ist verschwunden. Das ist keine erlaubte Umformung.", text };
  if (istNull(w.x) && istNull(w.c) && (art === "+" || art === "-")) return { ok: false, grund: `${art === "+" ? "Plus" : "Minus"} 0 ändert nichts. Probier eine andere Zahl.`, text };
  let neu: Gleichung;
  try {
    neu = { l: seite === "rechts" ? g.l : anwenden(g.l, art, w), r: seite === "links" ? g.r : anwenden(g.r, art, w) };
  } catch {
    return { ok: false, grund: "Diese Umformung ergibt keine lineare Gleichung mehr.", text };
  }
  if (seite !== "beide") {
    const wo = seite === "links" ? "links" : "rechts";
    const anders = seite === "links" ? "rechts" : "links";
    return {
      ok: false,
      g: neu,
      text: `${text} (nur ${wo})`,
      grund: `Du hast nur ${wo} ${RECHENART_WORT[art]}. Dann sind die beiden Seiten nicht mehr gleich schwer – die Waage kippt, und die neue Gleichung hat eine andere Lösung. Was du ${wo} machst, musst du auch ${anders} machen.`,
    };
  }
  return { ok: true, g: neu, text };
}

/** Fertig? „x = 2“ (oder „2 = x“); null, solange noch umzuformen ist */
export function waageFertig(g: Gleichung): string | null {
  const allein = (a: Linear, b: Linear) => gleich(a.x, bruch(1)) && istNull(a.c) && istNull(b.x);
  if (allein(g.l, g.r)) return `x = ${bruchText(g.r.c)}`;
  if (allein(g.r, g.l)) return `x = ${bruchText(g.l.c)}`;
  return null;
}

/** Was als Nächstes hilft (für den Tipp-Knopf) */
export function waageTipp(g: Gleichung): string {
  const { l, r } = g;
  if (!istNull(l.x) && !istNull(r.x)) return `Bring alle x auf eine Seite: Rechne auf beiden Seiten − ${linearText({ x: r.x, c: NULL })}.`;
  const [xs, zs] = istNull(l.x) ? [r, l] : [l, r];
  void zs;
  if (!istNull(xs.c)) return `Auf der Seite mit x steht noch ${bruchText(xs.c)}. Rechne auf beiden Seiten ${xs.c.z > 0 ? "−" : "+"} ${bruchText(bruch(Math.abs(xs.c.z), xs.c.n))}.`;
  if (!gleich(xs.x, bruch(1))) return `Vor dem x steht ${bruchText(xs.x)}. Dividiere beide Seiten durch ${bruchText(xs.x)}.`;
  return "Fertig: x steht allein.";
}

/* ------------------------------ Varianten (neue Zahlen) ------------------------------ */

/** {+a} bzw. {+=formel}: Zahl mit Vorzeichen und Abstand („+ 3“, „− 5“) – für Terme wie „x² {+=-(a+b)}x {+=a*b}“ */
export function vorlageEinsetzen(text: string, werte: Werte, stellen = 4): string {
  const mitVorzeichen = text.replace(/\{\+(=?)([^{}]{1,120})\}/g, (ganz, gleich: string, innen: string) => {
    try {
      const n = gleich ? auswerten(innen, werte) : /^[a-z]$/.test(innen.trim()) && innen.trim() in werte ? werte[innen.trim()] : Number.NaN;
      if (!Number.isFinite(n)) return ganz;
      return `${n < 0 ? "−" : "+"} ${zahlText(Math.abs(n), stellen)}`;
    } catch {
      return ganz;
    }
  });
  return einsetzen(mitVorzeichen, werte, stellen);
}

export type VarianteErgebnis = { name: string; formel: string };

/**
 * Werte einer Variante: zufall(versuch) liefert den Zufall (mit Startwert: gleich am Server und im Browser). Mit `ganzzahlig` wird
 * neu gewürfelt, bis alle Ergebnisse ganze Zahlen sind (höchstens 60 Versuche); Werte mit Rechenfehler (÷ 0) nie.
 */
export function varianteWerte(
  zufall: (versuch: number) => () => number,
  variablen: Variable[],
  ergebnisse: VarianteErgebnis[],
  ganzzahlig: boolean,
): { werte: Werte; loesungen: (number | null)[] } {
  let letzte: { werte: Werte; loesungen: (number | null)[] } | null = null;
  for (let v = 0; v < 60; v++) {
    const werte = zufallsWerte(variablen, zufall(v));
    const loesungen = ergebnisse.map((e) => {
      try {
        return auswerten(e.formel, werte);
      } catch {
        return null;
      }
    });
    letzte ??= { werte, loesungen };
    if (loesungen.some((x) => x === null)) continue;
    if (ganzzahlig && loesungen.some((x) => Math.abs(x! - Math.round(x!)) > 1e-9)) continue;
    return { werte, loesungen };
  }
  return letzte!;
}

/* ------------------------------ Graph: Kennwerte ------------------------------ */

export type GraphArt = "linear" | "quadratisch";
export type GraphWerte = { k: number; d: number; a: number; b: number; c: number };

export function graphWert(art: GraphArt, w: GraphWerte, x: number) {
  return art === "linear" ? w.k * x + w.d : w.a * x * x + w.b * x + w.c;
}

const z = (n: number) => zahlText(n, 3).replace("-", "−");

/** „f(x) = 0,5x² − 2x + 1“ */
export function graphTerm(art: GraphArt, w: GraphWerte): string {
  const glieder: [number, string][] = art === "linear" ? [[w.k, "x"], [w.d, ""]] : [[w.a, "x²"], [w.b, "x"], [w.c, ""]];
  let aus = "";
  for (const [k, v] of glieder) {
    if (Math.abs(k) < 1e-12) continue;
    const betrag = Math.abs(k);
    const zahl = v && Math.abs(betrag - 1) < 1e-12 ? "" : z(betrag);
    aus += aus ? ` ${k < 0 ? "−" : "+"} ${zahl}${v}` : `${k < 0 ? "−" : ""}${zahl}${v}`;
  }
  return `f(x) = ${aus || "0"}`;
}

/** Nullstellen (sortiert) und bei Parabeln der Scheitel */
export function graphKennwerte(art: GraphArt, w: GraphWerte): { nullstellen: number[] | "alle"; scheitel: [number, number] | null } {
  const rund = (n: number) => Math.round(n * 1e9) / 1e9;
  if (art === "linear" || Math.abs(w.a) < 1e-12) {
    const [k, d] = art === "linear" ? [w.k, w.d] : [w.b, w.c];
    if (Math.abs(k) < 1e-12) return { nullstellen: Math.abs(d) < 1e-12 ? "alle" : [], scheitel: null };
    return { nullstellen: [rund(-d / k)], scheitel: null };
  }
  const xs = -w.b / (2 * w.a);
  const scheitel: [number, number] = [rund(xs), rund(graphWert(art, w, xs))];
  const D = w.b * w.b - 4 * w.a * w.c;
  if (D < -1e-12) return { nullstellen: [], scheitel };
  if (Math.abs(D) <= 1e-12) return { nullstellen: [rund(xs)], scheitel };
  const r = Math.sqrt(D);
  return { nullstellen: [rund((-w.b - r) / (2 * w.a)), rund((-w.b + r) / (2 * w.a))].sort((p, q) => p - q), scheitel };
}

export function graphKennwerteText(art: GraphArt, w: GraphWerte): string {
  const { nullstellen, scheitel } = graphKennwerte(art, w);
  const nst = nullstellen === "alle" ? "jede Stelle ist Nullstelle" : nullstellen.length ? `Nullstelle${nullstellen.length > 1 ? "n" : ""} ${nullstellen.map(z).join(" und ")}` : "keine Nullstelle";
  const teile = [nst];
  if (art === "linear") teile.push(`Steigung k = ${z(w.k)}`, `schneidet die y-Achse bei ${z(w.d)}`);
  else if (scheitel) teile.push(`Scheitel S(${z(scheitel[0])} | ${z(scheitel[1])})`, `nach ${w.a > 0 ? "oben" : "unten"} offen`);
  else teile.push("a = 0: eine Gerade");
  return teile.join(" · ");
}
