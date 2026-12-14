/**
 * Chemische Elemente für die Chemie-Bausteine (Schalter molekuel und reaktionsgleichung): Symbole (alle 118, damit der
 * Formel-Parser jedes echte Element kennt), deutsche Namen, CPK-Farben (wie Jmol), Kovalenzradien in Å und die übliche
 * Bindigkeit (für „Wasserstoff automatisch ergänzen“). Reine Daten, läuft im Browser und am Server.
 */

// prettier-ignore
export const SYMBOLE = [
  "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca",
  "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr", "Rb", "Sr", "Y", "Zr",
  "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd", "In", "Sn", "Sb", "Te", "I", "Xe", "Cs", "Ba", "La", "Ce", "Pr", "Nd",
  "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu", "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg",
  "Tl", "Pb", "Bi", "Po", "At", "Rn", "Fr", "Ra", "Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf", "Es", "Fm",
  "Md", "No", "Lr", "Rf", "Db", "Sg", "Bh", "Hs", "Mt", "Ds", "Rg", "Cn", "Nh", "Fl", "Mc", "Lv", "Ts", "Og",
] as const;

const SYMBOL_SET = new Set<string>(SYMBOLE);

export function istElement(s: string): boolean {
  return SYMBOL_SET.has(s);
}

/** Ordnungszahl (1 = H), 0 bei unbekannt */
export function ordnungszahl(s: string): number {
  return (SYMBOLE as readonly string[]).indexOf(s) + 1;
}

const NAMEN_DE: Record<string, string> = {
  H: "Wasserstoff", He: "Helium", Li: "Lithium", Be: "Beryllium", B: "Bor", C: "Kohlenstoff", N: "Stickstoff", O: "Sauerstoff",
  F: "Fluor", Ne: "Neon", Na: "Natrium", Mg: "Magnesium", Al: "Aluminium", Si: "Silicium", P: "Phosphor", S: "Schwefel",
  Cl: "Chlor", Ar: "Argon", K: "Kalium", Ca: "Calcium", Ti: "Titan", Cr: "Chrom", Mn: "Mangan", Fe: "Eisen", Co: "Cobalt",
  Ni: "Nickel", Cu: "Kupfer", Zn: "Zink", As: "Arsen", Se: "Selen", Br: "Brom", Kr: "Krypton", Ag: "Silber", Sn: "Zinn",
  I: "Iod", Xe: "Xenon", Ba: "Barium", Pt: "Platin", Au: "Gold", Hg: "Quecksilber", Pb: "Blei", U: "Uran",
};
const NAMEN_EN: Record<string, string> = {
  H: "hydrogen", He: "helium", Li: "lithium", Be: "beryllium", B: "boron", C: "carbon", N: "nitrogen", O: "oxygen", F: "fluorine",
  Ne: "neon", Na: "sodium", Mg: "magnesium", Al: "aluminium", Si: "silicon", P: "phosphorus", S: "sulfur", Cl: "chlorine",
  Ar: "argon", K: "potassium", Ca: "calcium", Ti: "titanium", Cr: "chromium", Mn: "manganese", Fe: "iron", Co: "cobalt",
  Ni: "nickel", Cu: "copper", Zn: "zinc", As: "arsenic", Se: "selenium", Br: "bromine", Kr: "krypton", Ag: "silver", Sn: "tin",
  I: "iodine", Xe: "xenon", Ba: "barium", Pt: "platinum", Au: "gold", Hg: "mercury", Pb: "lead", U: "uranium",
};

/** Name des Elements (ohne bekannten Namen: das Symbol) */
export function elementName(s: string, sprache: "de" | "en" = "de"): string {
  return (sprache === "en" ? NAMEN_EN[s] : NAMEN_DE[s]) || s;
}

/** CPK-Farben (Jmol), sonst Rosa wie üblich für „sonstige“ */
const CPK: Record<string, string> = {
  H: "#ffffff", He: "#d9ffff", Li: "#cc80ff", Be: "#c2ff00", B: "#ffb5b5", C: "#909090", N: "#3050f8", O: "#ff0d0d", F: "#90e050",
  Ne: "#b3e3f5", Na: "#ab5cf2", Mg: "#8aff00", Al: "#bfa6a6", Si: "#f0c8a0", P: "#ff8000", S: "#ffff30", Cl: "#1ff01f", Ar: "#80d1e3",
  K: "#8f40d4", Ca: "#3dff00", Ti: "#bfc2c7", Cr: "#8a99c7", Mn: "#9c7ac7", Fe: "#e06633", Co: "#f090a0", Ni: "#50d050",
  Cu: "#c88033", Zn: "#7d80b0", Br: "#a62929", Ag: "#c0c0c0", I: "#940094", Ba: "#00c900", Pt: "#d0d0e0", Au: "#ffd123",
  Hg: "#b8b8d0", Pb: "#575961", Se: "#ffa100", Sn: "#668080",
};
export function cpkFarbe(s: string): string {
  return CPK[s] ?? "#ff1493";
}

/** Kovalenzradien in Å (Einfachbindung); sonst 1,4 */
const RADIUS: Record<string, number> = {
  H: 0.31, B: 0.84, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Br: 1.2, I: 1.39, Se: 1.2,
  Li: 1.28, Na: 1.66, K: 2.03, Mg: 1.41, Ca: 1.76, Al: 1.21, Fe: 1.32, Cu: 1.32, Zn: 1.22, Ag: 1.45, Mn: 1.39, Cr: 1.39,
};
export function kovalenzRadius(s: string): number {
  return RADIUS[s] ?? 1.4;
}

/** Valenzelektronen der Hauptgruppen-Elemente (für freie Elektronenpaare); andere: null */
const VALENZ_E: Record<string, number> = {
  H: 1, Li: 1, Na: 1, K: 1, Be: 2, Mg: 2, Ca: 2, B: 3, Al: 3, C: 4, Si: 4, N: 5, P: 5, As: 5, O: 6, S: 6, Se: 6, F: 7, Cl: 7,
  Br: 7, I: 7, He: 2, Ne: 8, Ar: 8, Kr: 8, Xe: 8,
};
export function valenzElektronen(s: string): number | null {
  return VALENZ_E[s] ?? null;
}

/** Übliche Bindigkeit (Zahl der Bindungen ohne Ladung) – nur für Elemente, bei denen Wasserstoff ergänzt werden darf */
const BINDIGKEIT: Record<string, number> = { H: 1, B: 3, C: 4, Si: 4, N: 3, P: 3, As: 3, O: 2, S: 2, Se: 2, F: 1, Cl: 1, Br: 1, I: 1 };

/** Bindigkeit mit Ladung: N⁺ 4, O⁻ 1, C⁻ 3 …; null = unbekannt (kein Wasserstoff ergänzen) */
export function bindigkeit(s: string, ladung = 0): number | null {
  const b = BINDIGKEIT[s];
  if (b === undefined) return null;
  const ve = VALENZ_E[s] ?? 4;
  // Gruppe 15–17 (N, O, Halogene): eine positive Ladung erlaubt eine Bindung mehr, eine negative eine weniger
  const n = ve >= 5 ? b + ladung : b - Math.abs(ladung);
  return Math.max(0, n);
}
