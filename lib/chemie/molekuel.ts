/**
 * Moleküle für den Baustein „molekuel“ (Schalter molekuel): aus einer kleinen Beschreibung (Atome mit Element,
 * optional Ladung und 3D-Koordinaten in Å; Bindungen einfach/doppelt/dreifach, Atome ab 1 gezählt) wird ein Molekül
 *   - fehlender Wasserstoff wird ergänzt (übliche Bindigkeit, mit Ladung: N⁺ 4, O⁻ 1 …),
 *   - freie Elektronenpaare (für Valenzstrichformel und VSEPR-Winkel),
 *   - 3D-Anordnung ohne Koordinaten: Abstände aus Kovalenzradien, Winkel nach VSEPR (180°, 120°, 109,5°, mit freien
 *     Paaren 107°/104,5°), Doppelbindungen eben; ausprobiert mit Gradientenabstieg von mehreren Startpunkten
 *     (fester Zufall – gleiches Molekül, gleiches Bild),
 *   - 2D-Anordnung für die Strukturformel (Valenzstrich mit allen Atomen oder Skelett nur mit den schweren Atomen),
 *   - funktionelle Gruppen (Hydroxy, Carboxy, Carbonyl, Amino, Ester, Ether, Amid, Halogen) mit ihren Atomen,
 *   - Summenformel aus den Atomen, verglichen mit der angegebenen.
 * Dazu die eingebauten Vorlagen (Wasser … Glucose, Benzol, Glycin). Reine Logik, Einheitentest tests/einheit/chemie.ts.
 */
import { bindigkeit, istElement, kovalenzRadius, valenzElektronen } from "./elemente";
import { formelLesen, gleicheAtome } from "./formel";

export type MolAtomEingabe = { el: string; ladung?: number; x?: number; y?: number; z?: number };
/** a, b: Atom-Nummern ab 1 */
export type MolBindungEingabe = { a: number; b: number; ordnung: number };
export type MolEingabe = { atome: MolAtomEingabe[]; bindungen: MolBindungEingabe[]; wasserstoff: boolean; formel: string };

export type V3 = [number, number, number];
export type MolAtom = { el: string; ladung: number; p3: V3; freiePaare: number; ergaenzt: boolean };
/** a, b: Index ab 0 */
export type MolBindung = { a: number; b: number; ordnung: 1 | 2 | 3 };

export const GRUPPEN_ARTEN = ["hydroxy", "carboxy", "carbonyl", "amino", "ester", "ether", "amid", "halogen"] as const;
export type GruppenArt = (typeof GRUPPEN_ARTEN)[number];
export type Gruppe = { art: GruppenArt; atome: number[]; zusatz?: "aldehyd" | "keton" };

export type Molekuel = {
  atome: MolAtom[];
  bindungen: MolBindung[];
  formel: Record<string, number>;
  ladung: number;
  /** passt die angegebene Summenformel zu den Atomen? null = keine angegeben bzw. nicht lesbar */
  formelPasst: boolean | null;
  gruppen: Gruppe[];
};

export type MolErgebnis = { ok: true; molekuel: Molekuel; warnungen: string[] } | { ok: false; fehler: string };

export const MAX_ATOME = 60;

/* ------------------------------ Vorlagen ------------------------------ */

export type MolVorlage = MolEingabe & { id: string; name: string; nameEn: string; strich: "valenz" | "skelett" };

const ein = (el: string, ladung?: number): MolAtomEingabe => (ladung ? { el, ladung } : { el });
const b = (a: number, c: number, ordnung = 1): MolBindungEingabe => ({ a, b: c, ordnung });

/** Häufige Moleküle; Wasserstoff ergänzt die App selbst */
export const MOL_VORLAGEN: MolVorlage[] = [
  { id: "wasser", name: "Wasser", nameEn: "Water", formel: "H2O", strich: "valenz", wasserstoff: true, atome: [ein("O")], bindungen: [] },
  { id: "kohlendioxid", name: "Kohlenstoffdioxid", nameEn: "Carbon dioxide", formel: "CO2", strich: "valenz", wasserstoff: true, atome: [ein("O"), ein("C"), ein("O")], bindungen: [b(1, 2, 2), b(2, 3, 2)] },
  { id: "methan", name: "Methan", nameEn: "Methane", formel: "CH4", strich: "valenz", wasserstoff: true, atome: [ein("C")], bindungen: [] },
  { id: "ammoniak", name: "Ammoniak", nameEn: "Ammonia", formel: "NH3", strich: "valenz", wasserstoff: true, atome: [ein("N")], bindungen: [] },
  { id: "ammonium", name: "Ammonium-Ion", nameEn: "Ammonium ion", formel: "NH4+", strich: "valenz", wasserstoff: true, atome: [ein("N", 1)], bindungen: [] },
  { id: "sauerstoff", name: "Sauerstoff", nameEn: "Oxygen", formel: "O2", strich: "valenz", wasserstoff: true, atome: [ein("O"), ein("O")], bindungen: [b(1, 2, 2)] },
  { id: "stickstoff", name: "Stickstoff", nameEn: "Nitrogen", formel: "N2", strich: "valenz", wasserstoff: true, atome: [ein("N"), ein("N")], bindungen: [b(1, 2, 3)] },
  { id: "chlorwasserstoff", name: "Chlorwasserstoff", nameEn: "Hydrogen chloride", formel: "HCl", strich: "valenz", wasserstoff: true, atome: [ein("Cl")], bindungen: [] },
  { id: "ethen", name: "Ethen", nameEn: "Ethene", formel: "C2H4", strich: "valenz", wasserstoff: true, atome: [ein("C"), ein("C")], bindungen: [b(1, 2, 2)] },
  { id: "ethin", name: "Ethin", nameEn: "Ethyne", formel: "C2H2", strich: "valenz", wasserstoff: true, atome: [ein("C"), ein("C")], bindungen: [b(1, 2, 3)] },
  { id: "methanol", name: "Methanol", nameEn: "Methanol", formel: "CH3OH", strich: "valenz", wasserstoff: true, atome: [ein("C"), ein("O")], bindungen: [b(1, 2)] },
  { id: "ethanol", name: "Ethanol", nameEn: "Ethanol", formel: "C2H5OH", strich: "valenz", wasserstoff: true, atome: [ein("C"), ein("C"), ein("O")], bindungen: [b(1, 2), b(2, 3)] },
  { id: "aceton", name: "Aceton (Propanon)", nameEn: "Acetone (propanone)", formel: "C3H6O", strich: "skelett", wasserstoff: true, atome: [ein("C"), ein("C"), ein("C"), ein("O")], bindungen: [b(1, 2), b(2, 3), b(2, 4, 2)] },
  { id: "essigsaeure", name: "Essigsäure (Ethansäure)", nameEn: "Acetic acid (ethanoic acid)", formel: "CH3COOH", strich: "valenz", wasserstoff: true, atome: [ein("C"), ein("C"), ein("O"), ein("O")], bindungen: [b(1, 2), b(2, 3, 2), b(2, 4)] },
  {
    id: "glucose",
    name: "Glucose (β-D-Glucopyranose, Ring)",
    nameEn: "Glucose (β-D-glucopyranose, ring)",
    formel: "C6H12O6",
    strich: "skelett",
    wasserstoff: true,
    // 1–5 = C1–C5, 6 = O im Ring, 7 = C6, 8–12 = OH an C1, C2, C3, C4, C6
    atome: [ein("C"), ein("C"), ein("C"), ein("C"), ein("C"), ein("O"), ein("C"), ein("O"), ein("O"), ein("O"), ein("O"), ein("O")],
    bindungen: [b(1, 2), b(2, 3), b(3, 4), b(4, 5), b(5, 6), b(6, 1), b(5, 7), b(1, 8), b(2, 9), b(3, 10), b(4, 11), b(7, 12)],
  },
  {
    id: "benzol",
    name: "Benzol",
    nameEn: "Benzene",
    formel: "C6H6",
    strich: "skelett",
    wasserstoff: true,
    atome: [ein("C"), ein("C"), ein("C"), ein("C"), ein("C"), ein("C")],
    bindungen: [b(1, 2, 2), b(2, 3), b(3, 4, 2), b(4, 5), b(5, 6, 2), b(6, 1)],
  },
  { id: "glycin", name: "Glycin (Aminoessigsäure)", nameEn: "Glycine", formel: "C2H5NO2", strich: "valenz", wasserstoff: true, atome: [ein("N"), ein("C"), ein("C"), ein("O"), ein("O")], bindungen: [b(1, 2), b(2, 3), b(3, 4, 2), b(3, 5)] },
  { id: "harnstoff", name: "Harnstoff", nameEn: "Urea", formel: "CO(NH2)2", strich: "valenz", wasserstoff: true, atome: [ein("N"), ein("C"), ein("N"), ein("O")], bindungen: [b(1, 2), b(2, 3), b(2, 4, 2)] },
];

export function molVorlage(id: string): MolVorlage | null {
  return MOL_VORLAGEN.find((v) => v.id === id) ?? null;
}

/* ------------------------------ Zufall (fest) ------------------------------ */

function zufall(saat: number) {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ------------------------------ Bauen ------------------------------ */

const zahlOk = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** ohneLayout: nur prüfen (Summenformel, Gruppen) – schnell genug für jede Änderung im Baukasten */
export function molekuelBauen(e: MolEingabe, { ohneLayout = false }: { ohneLayout?: boolean } = {}): MolErgebnis {
  const warnungen: string[] = [];
  const roh = e.atome ?? [];
  if (!roh.length) return { ok: false, fehler: "Keine Atome." };
  if (roh.length > MAX_ATOME) return { ok: false, fehler: `Höchstens ${MAX_ATOME} Atome.` };
  const atome: MolAtom[] = [];
  const hatKoord: boolean[] = [];
  for (let i = 0; i < roh.length; i++) {
    const el = String(roh[i].el ?? "").trim();
    const sym = el.charAt(0).toUpperCase() + el.slice(1).toLowerCase();
    if (!istElement(sym)) return { ok: false, fehler: `Atom ${i + 1}: unbekanntes Element „${el}“.` };
    const ladung = zahlOk(roh[i].ladung) ? Math.max(-4, Math.min(4, Math.round(roh[i].ladung!))) : 0;
    const k = zahlOk(roh[i].x) && zahlOk(roh[i].y) && zahlOk(roh[i].z);
    atome.push({ el: sym, ladung, p3: k ? [roh[i].x!, roh[i].y!, roh[i].z!] : [0, 0, 0], freiePaare: 0, ergaenzt: false });
    hatKoord.push(k);
  }
  const bindungen: MolBindung[] = [];
  for (const [n, x] of (e.bindungen ?? []).entries()) {
    const a = Math.round(Number(x.a)) - 1;
    const c = Math.round(Number(x.b)) - 1;
    if (!(a >= 0 && a < atome.length && c >= 0 && c < atome.length)) return { ok: false, fehler: `Bindung ${n + 1}: Atom ${a < 0 || a >= atome.length ? a + 1 : c + 1} gibt es nicht.` };
    if (a === c) return { ok: false, fehler: `Bindung ${n + 1}: ein Atom kann nicht mit sich selbst verbunden sein.` };
    if (bindungen.some((y) => (y.a === a && y.b === c) || (y.a === c && y.b === a))) return { ok: false, fehler: `Bindung ${n + 1}: Atom ${a + 1} und ${c + 1} sind schon verbunden.` };
    const ordnung = Math.max(1, Math.min(3, Math.round(Number(x.ordnung) || 1))) as 1 | 2 | 3;
    bindungen.push({ a, b: c, ordnung });
  }
  const summe = (i: number) => bindungen.reduce((s, y) => s + (y.a === i || y.b === i ? y.ordnung : 0), 0);
  const schwer = atome.length;
  for (let i = 0; i < schwer; i++) {
    const soll = bindigkeit(atome[i].el, atome[i].ladung);
    const hat = summe(i);
    if (soll !== null && hat > soll) warnungen.push(`Atom ${i + 1} (${atome[i].el}) hat ${hat} Bindungen – üblich sind ${soll}.`);
    if (e.wasserstoff && soll !== null && hat < soll && atome[i].el !== "H") {
      for (let k = 0; k < soll - hat; k++) {
        if (atome.length >= MAX_ATOME) return { ok: false, fehler: `Mit Wasserstoff mehr als ${MAX_ATOME} Atome.` };
        atome.push({ el: "H", ladung: 0, p3: [0, 0, 0], freiePaare: 0, ergaenzt: true });
        hatKoord.push(false);
        bindungen.push({ a: i, b: atome.length - 1, ordnung: 1 });
      }
    }
  }
  for (let i = 0; i < atome.length; i++) {
    const ve = valenzElektronen(atome[i].el);
    atome[i].freiePaare = ve === null || atome[i].el === "H" ? 0 : Math.max(0, Math.floor((ve - summe(i) - atome[i].ladung) / 2));
    if (ve !== null && atome[i].el !== "H" && ve >= 4 && 2 * atome[i].freiePaare + summe(i) > 8 && summe(i) <= 4) atome[i].freiePaare = Math.max(0, Math.floor((8 - summe(i)) / 2));
  }
  const formel: Record<string, number> = {};
  for (const a of atome) formel[a.el] = (formel[a.el] ?? 0) + 1;
  const ladung = atome.reduce((s, a) => s + a.ladung, 0);
  let formelPasst: boolean | null = null;
  if (e.formel?.trim()) {
    const f = formelLesen(e.formel);
    if (f.ok) formelPasst = gleicheAtome(f.formel.atome, formel) && (f.formel.ladung === 0 || f.formel.ladung === ladung);
    else warnungen.push(`Summenformel: ${f.fehler}`);
  }
  const m: Molekuel = { atome, bindungen, formel, ladung, formelPasst, gruppen: [] };
  if (!ohneLayout) layout3d(m, hatKoord);
  m.gruppen = gruppenFinden(m);
  return { ok: true, molekuel: m, warnungen };
}

/* ------------------------------ Geometrie ------------------------------ */

type Ziel = { i: number; j: number; d: number; w: number; art: "gleich" | "mindestens" | "eben"; d2?: number };

export function nachbarListe(m: Pick<Molekuel, "atome" | "bindungen">): { j: number; o: number }[][] {
  const nb: { j: number; o: number }[][] = m.atome.map(() => []);
  for (const x of m.bindungen) {
    nb[x.a].push({ j: x.b, o: x.ordnung });
    nb[x.b].push({ j: x.a, o: x.ordnung });
  }
  return nb;
}

/** VSEPR-Winkel am Atom (Grad) – null = keine Vorgabe (mehr als 4 Bereiche) */
function vseprWinkel(grad: number, freie: number): number | null {
  const dom = grad + freie;
  if (dom <= 2) return 180;
  if (dom === 3) return freie ? 117 : 120;
  if (dom === 4) return freie === 0 ? 109.47 : freie === 1 ? 107 : 104.5;
  return null;
}
const rad = (g: number) => (g * Math.PI) / 180;
const gegenueber = (a: number, c: number, winkel: number) => Math.sqrt(a * a + c * c - 2 * a * c * Math.cos(rad(winkel)));

function bindungsLaenge(a: string, c: string, o: number) {
  return (kovalenzRadius(a) + kovalenzRadius(c)) * (o === 3 ? 0.78 : o === 2 ? 0.87 : 1);
}

/** Gradientenabstieg über Ziel-Abstände; fest = Atome, die sich nicht bewegen */
/**
 * Zentrum ohne freie Elektronenpaare (linear, trigonal-planar, tetraedrisch): die Einheitsvektoren zu den Nachbarn
 * heben sich auf. Das hält trigonale Atome streng eben (Abstände allein lassen sie leicht pyramidal werden).
 */
type Zentrum = { c: number; nachbarn: { j: number; l: number }[] };

function optimieren(pos: number[][], ziele: Ziel[], abstossen: (i: number, j: number) => number, fest: boolean[], schritte: number, dim: number, zentren: Zentrum[] = []): number {
  const n = pos.length;
  const paarZiel = new Set(ziele.filter((z) => z.art !== "eben").map((z) => z.i * 1000 + z.j));
  let energie = 0;
  const grad = pos.map(() => new Array(dim).fill(0));
  const tempoV = pos.map(() => new Array(dim).fill(0));
  // erst grob (große Schritte, löst Verhakungen), dann mit Schwung fein (flache Täler wie leicht pyramidale Atome)
  const grob = Math.round(schritte * 0.3);
  for (let s = 0; s < schritte; s++) {
    const tempo = s < grob ? 0.12 * (1 - s / grob) + 0.02 : 0.02;
    for (const g of grad) g.fill(0);
    energie = 0;
    const paar = (i: number, j: number, ziel: number, w: number, nurWennKleiner: boolean) => {
      let d2 = 0;
      for (let k = 0; k < dim; k++) d2 += (pos[i][k] - pos[j][k]) ** 2;
      const d = Math.sqrt(d2) || 1e-6;
      const diff = d - ziel;
      if (nurWennKleiner && diff >= 0) return;
      energie += w * diff * diff;
      const f = (2 * w * diff) / d;
      for (let k = 0; k < dim; k++) {
        const t = f * (pos[i][k] - pos[j][k]);
        grad[i][k] += t;
        grad[j][k] -= t;
      }
    };
    for (const z of ziele) {
      if (z.art === "eben") {
        let d2 = 0;
        for (let k = 0; k < dim; k++) d2 += (pos[z.i][k] - pos[z.j][k]) ** 2;
        const d = Math.sqrt(d2);
        paar(z.i, z.j, Math.abs(d - z.d) < Math.abs(d - z.d2!) ? z.d : z.d2!, z.w, false);
      } else paar(z.i, z.j, z.d, z.w, z.art === "mindestens");
    }
    for (const z of zentren) {
      const summe = new Array(dim).fill(0);
      for (const { j, l } of z.nachbarn) for (let k = 0; k < dim; k++) summe[k] += (pos[j][k] - pos[z.c][k]) / l;
      const w = 2;
      for (let k = 0; k < dim; k++) energie += w * summe[k] ** 2;
      for (const { j, l } of z.nachbarn)
        for (let k = 0; k < dim; k++) {
          grad[j][k] += (2 * w * summe[k]) / l;
          grad[z.c][k] -= (2 * w * summe[k]) / l;
        }
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        if (paarZiel.has(i * 1000 + j) || paarZiel.has(j * 1000 + i)) continue;
        paar(i, j, abstossen(i, j), 0.3, true);
      }
    for (let i = 0; i < n; i++) {
      if (fest[i]) continue;
      let l = 0;
      for (let k = 0; k < dim; k++) l += grad[i][k] ** 2;
      l = Math.sqrt(l);
      if (s < grob) {
        const faktor = l * tempo > 0.25 ? 0.25 / l : tempo;
        for (let k = 0; k < dim; k++) pos[i][k] -= grad[i][k] * faktor;
      } else {
        let v = 0;
        for (let k = 0; k < dim; k++) {
          tempoV[i][k] = 0.85 * tempoV[i][k] - tempo * grad[i][k];
          v += tempoV[i][k] ** 2;
        }
        const f = Math.sqrt(v) > 0.2 ? 0.2 / Math.sqrt(v) : 1;
        for (let k = 0; k < dim; k++) pos[i][k] += tempoV[i][k] * f;
      }
    }
  }
  return energie;
}

function layout3d(m: Molekuel, hatKoord: boolean[]) {
  const n = m.atome.length;
  if (hatKoord.every(Boolean)) return;
  const nb = nachbarListe(m);
  const ziele: Ziel[] = [];
  for (const x of m.bindungen) ziele.push({ i: x.a, j: x.b, d: bindungsLaenge(m.atome[x.a].el, m.atome[x.b].el, x.ordnung), w: 3, art: "gleich" });
  const laenge = (i: number, j: number) => {
    const x = m.bindungen.find((y) => (y.a === i && y.b === j) || (y.a === j && y.b === i))!;
    return bindungsLaenge(m.atome[i].el, m.atome[j].el, x.ordnung);
  };
  const domaenen = (c: number) => nb[c].length + m.atome[c].freiePaare;
  for (let c = 0; c < n; c++) {
    const w = vseprWinkel(nb[c].length, m.atome[c].freiePaare);
    if (w === null) continue;
    for (let p = 0; p < nb[c].length; p++)
      for (let q = p + 1; q < nb[c].length; q++) {
        const i = nb[c][p].j;
        const j = nb[c][q].j;
        ziele.push({ i, j, d: gegenueber(laenge(c, i), laenge(c, j), w), w: 1.5, art: "gleich" });
      }
  }
  // eben um Bindungen zwischen zwei trigonal-planaren Atomen außerhalb von Ringen (Ethen): Nachbarn cis oder trans;
  // in Ringen machen das schon die Winkel (Benzol: sechsmal 120° geht nur eben)
  for (const x of m.bindungen) {
    if (domaenen(x.a) !== 3 || domaenen(x.b) !== 3 || m.atome[x.a].freiePaare || m.atome[x.b].freiePaare || imRing(nb, x)) continue;
    const l2 = laenge(x.a, x.b);
    for (const p of nb[x.a]) {
      if (p.j === x.b) continue;
      for (const q of nb[x.b]) {
        if (q.j === x.a) continue;
        const l1 = laenge(x.a, p.j);
        const l3 = laenge(x.b, q.j);
        const ax = -l1 / 2;
        const ay = (l1 * Math.sqrt(3)) / 2;
        const dx = l2 + l3 / 2;
        const dy = (l3 * Math.sqrt(3)) / 2;
        const cis = Math.hypot(dx - ax, dy - ay);
        const trans = Math.hypot(dx - ax, -dy - ay);
        ziele.push({ i: p.j, j: q.j, d: cis, d2: trans, w: 2, art: "eben" });
      }
    }
  }
  const zentren: Zentrum[] = [];
  for (let c = 0; c < n; c++) if (nb[c].length >= 2 && nb[c].length <= 4 && !m.atome[c].freiePaare) zentren.push({ c, nachbarn: nb[c].map(({ j }) => ({ j, l: laenge(c, j) })) });
  const abstossen = (i: number, j: number) => {
    const h = (m.atome[i].el === "H" ? 1 : 0) + (m.atome[j].el === "H" ? 1 : 0);
    return h === 2 ? 1.9 : h === 1 ? 2.3 : 2.7;
  };
  const z = zufall(hash(m.atome.map((a) => a.el + a.ladung).join(",") + "|" + m.bindungen.map((x) => `${x.a}-${x.b}-${x.ordnung}`).join(",")));
  const groesse = 1.6 * Math.cbrt(n) + 0.5;
  const starts = n <= 30 ? 4 : 2;
  const schritte = n <= 30 ? 1600 : 1000;
  let beste: number[][] | null = null;
  let besteE = Infinity;
  for (let s = 0; s < starts; s++) {
    // jeder zweite Start fast flach: ebene Moleküle (Benzol) finden so leichter ihre Form
    const pos = startBaum(m, nb, hatKoord, z, s % 2 ? 0.15 : 1, groesse);
    const e = optimieren(pos, ziele, abstossen, hatKoord, schritte, 3, zentren);
    if (e < besteE) {
      besteE = e;
      beste = pos;
    }
    // gut genug: weitere Startpunkte sparen (Baukasten-Vorschau rechnet bei jeder Änderung neu)
    if (besteE < 1.5e-3 * n) break;
  }
  // ohne feste Atome: Mitte in den Ursprung
  const mitte = [0, 1, 2].map((k) => (hatKoord.some(Boolean) ? 0 : beste!.reduce((s, p) => s + p[k], 0) / n));
  beste!.forEach((p, i) => {
    m.atome[i].p3 = [runde(p[0] - mitte[0]), runde(p[1] - mitte[1]), runde(p[2] - mitte[2])];
  });
}
/** Liegt die Bindung in einem Ring? (a und b bleiben ohne sie verbunden) */
function imRing(nb: { j: number; o: number }[][], x: MolBindung): boolean {
  const gesehen = new Set([x.a]);
  const reihe = [x.a];
  while (reihe.length) {
    const i = reihe.pop()!;
    for (const { j } of nb[i]) {
      if (i === x.a && j === x.b) continue;
      if (j === x.b) return true;
      if (!gesehen.has(j)) {
        gesehen.add(j);
        reihe.push(j);
      }
    }
  }
  return false;
}

/**
 * Start-Anordnung entlang der Bindungen (Breitensuche): jedes Atom etwa eine Bindungslänge vom Vorgänger weg, in eine
 * zufällige Richtung vom Vor-Vorgänger weg. So verknoten sich Ringe nicht, wie bei ganz zufälligen Startpunkten.
 */
function startBaum(m: Molekuel, nb: { j: number; o: number }[][], hatKoord: boolean[], z: () => number, flach: number, groesse: number): number[][] {
  const n = m.atome.length;
  const pos: (number[] | null)[] = m.atome.map((a, i) => (hatKoord[i] ? [...a.p3] : null));
  const vorher = new Array<number>(n).fill(-1);
  const richtung = () => {
    const v = [z() - 0.5, z() - 0.5, (z() - 0.5) * flach];
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const reihe: number[] = [];
  for (let i = 0; i < n; i++) if (pos[i]) reihe.push(i);
  for (let wurzel = 0; wurzel < n; wurzel++) {
    if (!pos[wurzel]) {
      pos[wurzel] = [(z() - 0.5) * groesse, (z() - 0.5) * groesse, (z() - 0.5) * groesse * flach];
      reihe.push(wurzel);
    }
    while (reihe.length) {
      const i = reihe.shift()!;
      for (const { j } of nb[i]) {
        if (pos[j]) continue;
        const weg = vorher[i] >= 0 ? pos[i]!.map((x, k) => x - pos[vorher[i]]![k]) : [0, 0, 0];
        const wl = Math.hypot(...weg) || 1;
        const r = richtung().map((x, k) => x + (0.8 * weg[k]) / wl);
        const rl = Math.hypot(...r) || 1;
        const l = bindungsLaenge(m.atome[i].el, m.atome[j].el, 1);
        pos[j] = pos[i]!.map((x, k) => x + (r[k] / rl) * l);
        vorher[j] = i;
        reihe.push(j);
      }
    }
  }
  return pos as number[][];
}

const runde = (x: number) => Math.round(x * 1000) / 1000;

/* ------------------------------ 2D (Strukturformel) ------------------------------ */

/** Hauptachsen einer Punktwolke (für die Start-Anordnung in 2D): projiziert auf die zwei größten Richtungen */
function hauptebene(p: number[][]): number[][] {
  const n = p.length;
  const dim = p[0].length;
  const mitte = new Array(dim).fill(0);
  for (const q of p) for (let k = 0; k < dim; k++) mitte[k] += q[k] / n;
  const c = p.map((q) => q.map((x, k) => x - mitte[k]));
  const kov = Array.from({ length: dim }, (_, a) => Array.from({ length: dim }, (_, b2) => c.reduce((s, q) => s + q[a] * q[b2], 0)));
  // Potenz-Iteration für die zwei größten Eigenvektoren
  const vektoren: number[][] = [];
  for (let v = 0; v < 2; v++) {
    let x = Array.from({ length: dim }, (_, k) => (k === v ? 1 : 0.3 + 0.1 * k));
    for (let it = 0; it < 60; it++) {
      let y = kov.map((zeile) => zeile.reduce((s, w, k) => s + w * x[k], 0));
      for (const u of vektoren) {
        const d = y.reduce((s, w, k) => s + w * u[k], 0);
        y = y.map((w, k) => w - d * u[k]);
      }
      const l = Math.hypot(...y) || 1;
      x = y.map((w) => w / l);
    }
    vektoren.push(x);
  }
  return c.map((q) => vektoren.map((u) => q.reduce((s, w, k) => s + w * u[k], 0)));
}

export type Layout2d = { pos: Map<number, [number, number]>; atome: number[] };

/**
 * 2D-Anordnung für die Strukturformel. skelett = nur schwere Atome (Wasserstoff an Kohlenstoff weg, an anderen Atomen
 * steht er in der Beschriftung, z. B. OH). Bindungslänge 1; Winkel 120° (linear bei sp), ab 4 Nachbarn gleichmäßig.
 */
export function layout2d(m: Molekuel, skelett: boolean): Layout2d {
  const nb = nachbarListe(m);
  const atome = m.atome.map((_, i) => i).filter((i) => !skelett || m.atome[i].el !== "H" || nb[i].every((x) => m.atome[x.j].el === "H"));
  const drin = new Set(atome);
  const idx = new Map(atome.map((a, k) => [a, k]));
  const nbs = (i: number) => nb[i].filter((x) => drin.has(x.j));
  const ziele: Ziel[] = [];
  const bin = m.bindungen.filter((x) => drin.has(x.a) && drin.has(x.b));
  for (const x of bin) ziele.push({ i: idx.get(x.a)!, j: idx.get(x.b)!, d: 1, w: 3, art: "gleich" });
  for (const c of atome) {
    const n = nbs(c);
    if (n.length < 2) continue;
    const linear = nb[c].length + m.atome[c].freiePaare === 2 && nb[c].length === 2;
    const w = n.length === 2 ? (linear ? 180 : 120) : n.length === 3 ? 120 : 360 / n.length;
    for (let p = 0; p < n.length; p++)
      for (let q = p + 1; q < n.length; q++) ziele.push({ i: idx.get(n[p].j)!, j: idx.get(n[q].j)!, d: gegenueber(1, 1, w), w: 1.5, art: n.length >= 4 ? "mindestens" : "gleich" });
  }
  const start = atome.length === 1 ? [[0, 0]] : hauptebene(atome.map((i) => m.atome[i].p3));
  // auf Bindungslänge 1 bringen
  const mittel = bin.length ? bin.reduce((s, x) => s + Math.hypot(start[idx.get(x.a)!][0] - start[idx.get(x.b)!][0], start[idx.get(x.a)!][1] - start[idx.get(x.b)!][1]), 0) / bin.length : 1;
  const pos = start.map((p) => [p[0] / (mittel || 1), p[1] / (mittel || 1)]);
  if (atome.length > 1) optimieren(pos, ziele, () => 1.55, atome.map(() => false), 900, 2);
  // waagrecht ausrichten (längste Richtung nach rechts)
  const flach = atome.length > 2 ? hauptebene(pos) : pos;
  const aus = new Map<number, [number, number]>();
  atome.forEach((a, k) => aus.set(a, [flach[k][0], atome.length > 2 ? -flach[k][1] : flach[k][1]]));
  return { pos: aus, atome };
}

/** Richtungen (Winkel in Bogenmaß) für freie Elektronenpaare: in die größten Lücken zwischen den Bindungen */
export function freiePaarRichtungen(nachbarWinkel: number[], anzahl: number): number[] {
  const belegt = [...nachbarWinkel];
  const aus: number[] = [];
  if (!belegt.length) {
    for (let k = 0; k < anzahl; k++) aus.push((k * Math.PI) / 2 + Math.PI / 2);
    return aus;
  }
  for (let k = 0; k < anzahl; k++) {
    const s = belegt.map((w) => ((w % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).sort((a, c) => a - c);
    let besteLuecke = -1;
    let mitte = 0;
    for (let i = 0; i < s.length; i++) {
      const a = s[i];
      const c = i + 1 < s.length ? s[i + 1] : s[0] + 2 * Math.PI;
      if (c - a > besteLuecke) {
        besteLuecke = c - a;
        mitte = (a + c) / 2;
      }
    }
    // zwei Paare in dieselbe große Lücke (z. B. Wasser): leicht auseinander statt genau in die Mitte
    aus.push(mitte);
    belegt.push(mitte);
  }
  return aus;
}

/* ------------------------------ Funktionelle Gruppen ------------------------------ */

export function gruppenFinden(m: Molekuel): Gruppe[] {
  const nb = nachbarListe(m);
  const el = (i: number) => m.atome[i].el;
  const hs = (i: number) => nb[i].filter((x) => el(x.j) === "H").map((x) => x.j);
  const benutzt = new Set<number>();
  const gruppen: Gruppe[] = [];
  const neu = (art: GruppenArt, atome: number[], zusatz?: Gruppe["zusatz"]) => {
    atome.forEach((a) => benutzt.add(a));
    gruppen.push({ art, atome: [...new Set(atome)].sort((a, c) => a - c), ...(zusatz ? { zusatz } : {}) });
  };
  const doppelO = (c: number) => nb[c].find((x) => x.o === 2 && el(x.j) === "O" && nb[x.j].length === 1)?.j;
  // Carboxy, Ester, Amid (am C mit =O)
  for (let c = 0; c < m.atome.length; c++) {
    if (el(c) !== "C" || benutzt.has(c)) continue;
    const od = doppelO(c);
    if (od === undefined) continue;
    const einzelO = nb[c].filter((x) => x.o === 1 && el(x.j) === "O").map((x) => x.j);
    const saeure = einzelO.find((o) => (hs(o).length === 1 && nb[o].length === 2) || (m.atome[o].ladung === -1 && nb[o].length === 1));
    if (saeure !== undefined) {
      neu("carboxy", [c, od, saeure, ...hs(saeure)]);
      continue;
    }
    const ester = einzelO.find((o) => nb[o].length === 2 && nb[o].every((x) => el(x.j) === "C"));
    if (ester !== undefined) {
      neu("ester", [c, od, ester]);
      continue;
    }
    const n = nb[c].find((x) => x.o === 1 && el(x.j) === "N")?.j;
    if (n !== undefined) {
      neu("amid", [c, od, n, ...hs(n)]);
      continue;
    }
    const h = hs(c);
    const cs = nb[c].filter((x) => el(x.j) === "C").length;
    neu("carbonyl", [c, od, ...h], h.length ? "aldehyd" : cs >= 2 ? "keton" : undefined);
  }
  for (let o = 0; o < m.atome.length; o++) {
    if (el(o) !== "O" || benutzt.has(o)) continue;
    const h = hs(o);
    const rest = nb[o].filter((x) => el(x.j) !== "H");
    if (h.length === 1 && rest.length === 1 && el(rest[0].j) === "C" && rest[0].o === 1) neu("hydroxy", [o, ...h]);
    else if (!h.length && rest.length === 2 && rest.every((x) => el(x.j) === "C" && x.o === 1)) neu("ether", [o]);
  }
  for (let n = 0; n < m.atome.length; n++) {
    if (el(n) !== "N" || benutzt.has(n)) continue;
    if (nb[n].every((x) => x.o === 1) && nb[n].some((x) => el(x.j) === "C") && nb[n].every((x) => el(x.j) === "C" || el(x.j) === "H")) neu("amino", [n, ...hs(n)]);
  }
  for (let x = 0; x < m.atome.length; x++) {
    if (!["F", "Cl", "Br", "I"].includes(el(x)) || benutzt.has(x)) continue;
    if (nb[x].some((y) => el(y.j) === "C")) neu("halogen", [x]);
  }
  return gruppen;
}

/** Summenformel aus den Atomen als Text mit üblicher Reihenfolge (C, H, dann alphabetisch) */
export { hillFormel } from "./formel";
