/**
 * Reaktionsgleichungen ausgleichen und prüfen (Schalter reaktionsgleichung): Prepped rechnet selbst, ohne KI.
 * Je Element (und für die Ladung) eine Gleichung, je Stoff eine Unbekannte; links +, rechts −. Der Nullraum der Matrix
 * (exakt mit Brüchen aus BigInt, Gauß-Elimination) sagt:
 *   - Dimension 0 → unlösbar, Dimension > 1 → mehrdeutig (mehrere unabhängige Reaktionen),
 *   - Dimension 1 → die kleinsten ganzen Zahlen; alle müssen positiv sein.
 * Dazu die Bilanz (Atome links/rechts je Element, Ladung) für die Übung und der Tipp „nächstes unausgeglichenes Element“.
 * Einheitentest: tests/einheit/chemie.ts.
 */
import { formelLesen, type Formel } from "./formel";

/* ------------------------------ Brüche ------------------------------ */

type Bruch = { z: bigint; n: bigint };
// ohne BigInt-Literale (Ziel der Übersetzung ist älter als ES2020)
const N0 = BigInt(0);
const N1 = BigInt(1);
const babs = (a: bigint) => (a < N0 ? -a : a);
function ggT(a: bigint, b: bigint): bigint {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
function bruch(z: bigint, n: bigint = N1): Bruch {
  if (n === N0) throw new Error("Division durch 0");
  if (n < N0) [z, n] = [-z, -n];
  const g = ggT(z, n) || N1;
  return { z: z / g, n: n / g };
}
const minus = (a: Bruch, b: Bruch) => bruch(a.z * b.n - b.z * a.n, a.n * b.n);
const mal = (a: Bruch, b: Bruch) => bruch(a.z * b.z, a.n * b.n);
const durch = (a: Bruch, b: Bruch) => bruch(a.z * b.n, a.n * b.z);
const null_ = (a: Bruch) => a.z === N0;

/** Nullraum (Basis) einer rationalen Matrix mit Gauß-Jordan */
function nullraum(m: Bruch[][], spalten: number): Bruch[][] {
  const a = m.map((z) => z.slice());
  const pivotSpalten: number[] = [];
  let zeile = 0;
  for (let s = 0; s < spalten && zeile < a.length; s++) {
    let p = -1;
    for (let r = zeile; r < a.length; r++) if (!null_(a[r][s])) {
      p = r;
      break;
    }
    if (p < 0) continue;
    [a[zeile], a[p]] = [a[p], a[zeile]];
    const piv = a[zeile][s];
    a[zeile] = a[zeile].map((x) => durch(x, piv));
    for (let r = 0; r < a.length; r++) {
      if (r === zeile || null_(a[r][s])) continue;
      const f = a[r][s];
      a[r] = a[r].map((x, k) => minus(x, mal(f, a[zeile][k])));
    }
    pivotSpalten.push(s);
    zeile++;
  }
  const frei = [...Array(spalten).keys()].filter((s) => !pivotSpalten.includes(s));
  return frei.map((f) => {
    const v: Bruch[] = Array.from({ length: spalten }, () => bruch(N0));
    v[f] = bruch(N1);
    pivotSpalten.forEach((s, r) => {
      v[s] = bruch(-a[r][f].z, a[r][f].n);
    });
    return v;
  });
}

/* ------------------------------ Ausgleichen ------------------------------ */

export type AusgleichErgebnis =
  | { status: "ok"; koeffizienten: number[] }
  | { status: "fehler"; fehler: string; stelle: "links" | "rechts"; index: number }
  | { status: "unloesbar"; grund: string }
  | { status: "mehrdeutig"; grund: string };

export type Gleichung = { links: Formel[]; rechts: Formel[] };

/** Formeln lesen; der erste Fehler kommt mit Stelle zurück */
export function gleichungLesen(links: string[], rechts: string[]): { ok: true; gleichung: Gleichung } | { ok: false; fehler: string; stelle: "links" | "rechts"; index: number } {
  const lesen = (liste: string[], stelle: "links" | "rechts") => {
    const aus: Formel[] = [];
    for (let i = 0; i < liste.length; i++) {
      const g = formelLesen(liste[i]);
      if (!g.ok) return { fehler: `${stelle === "links" ? "Links" : "Rechts"}, Stoff ${i + 1} („${liste[i]}“): ${g.fehler}`, stelle, index: i };
      aus.push(g.formel);
    }
    return aus;
  };
  const l = lesen(links, "links");
  if (!Array.isArray(l)) return { ok: false, ...l };
  const r = lesen(rechts, "rechts");
  if (!Array.isArray(r)) return { ok: false, ...r };
  return { ok: true, gleichung: { links: l, rechts: r } };
}

/** Elemente in der Reihenfolge, in der sie zuerst vorkommen (links, dann rechts) */
export function gleichungElemente(g: Gleichung): string[] {
  const els: string[] = [];
  for (const f of [...g.links, ...g.rechts]) for (const e of Object.keys(f.atome)) if (!els.includes(e)) els.push(e);
  return els;
}

export function hatLadung(g: Gleichung): boolean {
  return [...g.links, ...g.rechts].some((f) => f.ladung !== 0);
}

export const MAX_KOEFFIZIENT = 99;

/** Kleinste ganzzahlige positive Koeffizienten – oder warum es nicht geht */
export function ausgleichen(g: Gleichung): AusgleichErgebnis {
  const stoffe = [...g.links, ...g.rechts];
  const nl = g.links.length;
  if (!g.links.length || !g.rechts.length) return { status: "unloesbar", grund: "Links und rechts muss mindestens je ein Stoff stehen." };
  const els = gleichungElemente(g);
  for (const e of els) {
    const l = g.links.some((f) => (f.atome[e] ?? 0) > 0);
    const r = g.rechts.some((f) => (f.atome[e] ?? 0) > 0);
    if (l !== r) return { status: "unloesbar", grund: `${e} kommt nur ${l ? "links" : "rechts"} vor.` };
  }
  const zeilen: Bruch[][] = els.map((e) => stoffe.map((f, j) => bruch(BigInt((f.atome[e] ?? 0) * (j < nl ? 1 : -1)))));
  if (hatLadung(g)) zeilen.push(stoffe.map((f, j) => bruch(BigInt(f.ladung * (j < nl ? 1 : -1)))));
  const basis = nullraum(zeilen, stoffe.length);
  if (basis.length === 0) return { status: "unloesbar", grund: "Diese Gleichung lässt sich nicht ausgleichen (keine passenden Zahlen) – stimmen die Formeln?" };
  if (basis.length > 1) return { status: "mehrdeutig", grund: "Diese Gleichung lässt sich auf mehrere Arten ausgleichen (eigentlich mehrere Reaktionen) – bitte eindeutiger machen." };
  const v = basis[0];
  let kgv = N1;
  for (const x of v) kgv = (kgv * x.n) / ggT(kgv, x.n);
  let ganz = v.map((x) => (x.z * kgv) / x.n);
  const g0 = ganz.reduce((a, b) => ggT(a, b), N0) || N1;
  ganz = ganz.map((x) => x / g0);
  if (ganz.every((x) => x <= N0)) ganz = ganz.map((x) => -x);
  if (ganz.some((x) => x === N0)) {
    const j = ganz.findIndex((x) => x === N0);
    return { status: "unloesbar", grund: `${j < nl ? "Links" : "Rechts"} Stoff ${(j < nl ? j : j - nl) + 1} nimmt an der Reaktion gar nicht teil.` };
  }
  if (ganz.some((x) => x < N0)) return { status: "unloesbar", grund: "Ausgleichen geht nur, wenn ein Stoff auf die andere Seite wandert – stimmen links und rechts?" };
  if (ganz.some((x) => x > BigInt(MAX_KOEFFIZIENT))) return { status: "unloesbar", grund: `Die Zahlen werden größer als ${MAX_KOEFFIZIENT} – für die Übung zu groß.` };
  return { status: "ok", koeffizienten: ganz.map((x) => Number(x)) };
}

/** Bequem: Formeltexte → Ergebnis */
export function gleichungAusgleichen(links: string[], rechts: string[]): AusgleichErgebnis {
  const g = gleichungLesen(links, rechts);
  if (!g.ok) return { status: "fehler", fehler: g.fehler, stelle: g.stelle, index: g.index };
  return ausgleichen(g.gleichung);
}

/* ------------------------------ Bilanz für die Übung ------------------------------ */

export type BilanzZeile = { element: string; links: number; rechts: number; ok: boolean };
export type Bilanz = { zeilen: BilanzZeile[]; ladung: { links: number; rechts: number; ok: boolean } | null; ausgeglichen: boolean; kleinste: boolean };

/** Atome links/rechts je Element und die Ladung für die gewählten Koeffizienten (links zuerst, dann rechts) */
export function bilanz(g: Gleichung, k: number[]): Bilanz {
  const nl = g.links.length;
  const zeilen = gleichungElemente(g).map((e) => {
    const links = g.links.reduce((s, f, i) => s + (f.atome[e] ?? 0) * k[i], 0);
    const rechts = g.rechts.reduce((s, f, i) => s + (f.atome[e] ?? 0) * k[nl + i], 0);
    return { element: e, links, rechts, ok: links === rechts };
  });
  let ladung: Bilanz["ladung"] = null;
  if (hatLadung(g)) {
    const links = g.links.reduce((s, f, i) => s + f.ladung * k[i], 0);
    const rechts = g.rechts.reduce((s, f, i) => s + f.ladung * k[nl + i], 0);
    ladung = { links, rechts, ok: links === rechts };
  }
  const ausgeglichen = zeilen.every((z) => z.ok) && (!ladung || ladung.ok);
  const t = k.reduce((a, b) => Number(ggT(BigInt(a), BigInt(b))), 0);
  return { zeilen, ladung, ausgeglichen, kleinste: t === 1 };
}

/** Größter gemeinsamer Teiler der Koeffizienten (zum Kürzen-Hinweis) */
export function koeffizientenTeiler(k: number[]): number {
  return k.reduce((a, b) => Number(ggT(BigInt(a), BigInt(b))), 0);
}

/**
 * Tipp: welches Element als Nächstes? Wie im Unterricht: zuerst Elemente, die links und rechts nur in je einem Stoff
 * vorkommen (ohne H und O), dann die übrigen, H und O zuletzt; dann die Ladung.
 */
export function naechsterTipp(g: Gleichung, k: number[]): { element: string } | { ladung: true } | null {
  const b = bilanz(g, k);
  const offen = b.zeilen.filter((z) => !z.ok).map((z) => z.element);
  if (offen.length) {
    const nurEinmal = (e: string) => g.links.filter((f) => f.atome[e]).length === 1 && g.rechts.filter((f) => f.atome[e]).length === 1;
    const rang = (e: string) => (e === "O" ? 3 : e === "H" ? 2 : nurEinmal(e) ? 0 : 1);
    const els = gleichungElemente(g);
    const sortiert = [...offen].sort((a, c) => rang(a) - rang(c) || els.indexOf(a) - els.indexOf(c));
    return { element: sortiert[0] };
  }
  if (b.ladung && !b.ladung.ok) return { ladung: true };
  return null;
}
