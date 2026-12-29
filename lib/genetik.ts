/**
 * Genetik zum Üben (Schalter genetik, Seite /uebungen/genetik): reine Rechnungen ohne KI und ohne Zufall im Kern –
 * Kreuzungsquadrat (ein oder zwei Merkmale, vollständige oder unvollständige Dominanz) und Mutationen
 * (Transkription, Translation, Punkt- und Leserastermutationen). Läuft im Browser und am Server.
 *
 * Schulniveau Österreich (AHS/BHS Biologie): Mendel mit Erbsen, Standard-Code, Matrizenstrang (codogener Strang).
 */

export type Dominanz = "vollstaendig" | "unvollstaendig";

/** Merkmale (Mendel, Erbsen): Gen A = Blütenfarbe, Gen B = Samenform */
export const MERKMALE = [
  { gen: "A", name: "Blütenfarbe", dom: "violett", rez: "weiß", mix: "rosa" },
  { gen: "B", name: "Samenform", dom: "rund", rez: "runzelig", mix: "halbrund" },
] as const;
export type MerkmalPhaen = "dom" | "rez" | "mix";

/** Ein Genotyp pro Gen, z. B. ["Aa", "Bb"]; Großbuchstabe = dominantes Allel. Wird auf „Groß vor klein“ sortiert. */
export function genotypSortieren(g: string): string {
  const [x, y] = [g[0] ?? "", g[1] ?? ""];
  return x === x.toLowerCase() && y !== y.toLowerCase() ? y + x : x + y;
}

/** Gameten eines Elternteils (mit Doppelten, damit die Häufigkeiten stimmen): ["Aa","Bb"] → AB, Ab, aB, ab */
export function gameten(eltern: readonly string[]): string[] {
  let liste = [""];
  for (const gen of eltern) {
    const allele = [gen[0], gen[1]];
    liste = liste.flatMap((l) => allele.map((a) => l + a));
  }
  return liste;
}

export type Quadrat = {
  /** Gameten des Elternteils 1 (Spalten) und 2 (Zeilen) */
  spalten: string[];
  zeilen: string[];
  /** zellen[zeile][spalte] = Genotyp, z. B. "AaBb" */
  zellen: string[][];
};

export function kreuzungsquadrat(eltern1: readonly string[], eltern2: readonly string[]): Quadrat {
  const spalten = gameten(eltern1);
  const zeilen = gameten(eltern2);
  const zellen = zeilen.map((z) =>
    spalten.map((s) => {
      let g = "";
      for (let i = 0; i < eltern1.length; i++) g += genotypSortieren(s[i] + z[i]);
      return g;
    }),
  );
  return { spalten, zeilen, zellen };
}

/** Phänotyp je Gen eines Genotyps (z. B. "AaBb"): vollständig = Aa ist dominant, unvollständig = Aa ist Mischform */
export function phaenotyp(genotyp: string, dominanz: Dominanz): MerkmalPhaen[] {
  const aus: MerkmalPhaen[] = [];
  for (let i = 0; i < genotyp.length; i += 2) {
    const p = genotyp.slice(i, i + 2);
    const gross = [...p].filter((c) => c !== c.toLowerCase()).length;
    aus.push(gross === 2 ? "dom" : gross === 0 ? "rez" : dominanz === "vollstaendig" ? "dom" : "mix");
  }
  return aus;
}

/** Wörter für den Phänotyp, z. B. „violett, rund“ */
export function phaenotypText(p: readonly MerkmalPhaen[]): string {
  return p.map((x, i) => MERKMALE[i][x]).join(", ");
}

export type Haeufigkeit = { schluessel: string; text: string; anzahl: number };

/** Zählt Genotypen und Phänotypen im Quadrat; Phänotypen nach Häufigkeit, Genotypen alphabetisch (AA, Aa, aa → 1 : 2 : 1) */
export function auswerten(q: Quadrat, dominanz: Dominanz) {
  const gesamt = q.zeilen.length * q.spalten.length;
  const geno = new Map<string, number>();
  const pheno = new Map<string, { text: string; anzahl: number }>();
  for (const zeile of q.zellen)
    for (const g of zeile) {
      geno.set(g, (geno.get(g) ?? 0) + 1);
      const p = phaenotyp(g, dominanz);
      const k = p.join("-");
      pheno.set(k, { text: phaenotypText(p), anzahl: (pheno.get(k)?.anzahl ?? 0) + 1 });
    }
  const sortiert = (m: Map<string, number>): Haeufigkeit[] =>
    [...m.entries()].map(([schluessel, anzahl]) => ({ schluessel, text: schluessel, anzahl })).sort((a, b) => (a.schluessel < b.schluessel ? -1 : 1));
  const phaenotypen: Haeufigkeit[] = [...pheno.entries()]
    .map(([schluessel, v]) => ({ schluessel, text: v.text, anzahl: v.anzahl }))
    .sort((a, b) => b.anzahl - a.anzahl || (a.schluessel < b.schluessel ? -1 : 1));
  return { gesamt, genotypen: sortiert(geno), phaenotypen };
}

/** Verhältnis wie „9 : 3 : 3 : 1“ aus den Zahlen (gekürzt) */
export function verhaeltnis(zahlen: readonly number[]): string {
  const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
  const g = zahlen.reduce((a, b) => ggt(a, b), 0) || 1;
  return zahlen.map((z) => z / g).join(" : ");
}

// ---------------------------------------------------------------- Kreuzungs-Aufgaben

/** Kleiner Zufallsgenerator (mulberry32): gleiche Nummer → gleiche Aufgabe */
export function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type KreuzAufgabe = {
  eltern1: string[];
  eltern2: string[];
  dominanz: Dominanz;
  /** Frage nach: Anteil dieses Phänotyps (je Gen dom/rez/mix) unter den Nachkommen */
  gesucht: MerkmalPhaen[];
  /** richtige Antwort in Prozent (Zahl, evtl. mit Kommastelle) */
  prozent: number;
  zaehler: number;
  nenner: number;
};

const GENOTYPEN = ["AA", "Aa", "aa"];

/** Aufgabe Nr. n: 1 oder 2 Merkmale, die Eltern zufällig – es gibt nie die Frage nach einem Phänotyp, der gar nicht vorkommt */
export function kreuzAufgabe(nr: number, merkmale: 1 | 2 = 1, dominanz: Dominanz = "vollstaendig"): KreuzAufgabe {
  const z = zufall(nr * 7919 + merkmale * 31 + (dominanz === "vollstaendig" ? 1 : 2));
  const wahl = (liste: string[]) => liste[Math.floor(z() * liste.length)];
  for (let versuch = 0; versuch < 50; versuch++) {
    const pro = (gen: number) => {
      const b = gen === 0 ? "A" : "B";
      return wahl(GENOTYPEN).replace(/A/g, b).replace(/a/g, b.toLowerCase());
    };
    const eltern1 = Array.from({ length: merkmale }, (_, i) => pro(i));
    const eltern2 = Array.from({ length: merkmale }, (_, i) => pro(i));
    const q = kreuzungsquadrat(eltern1, eltern2);
    const a = auswerten(q, dominanz);
    if (a.phaenotypen.length < 2) continue; // mindestens zwei Möglichkeiten, sonst ist die Frage zu leicht
    const ziel = a.phaenotypen[Math.floor(z() * a.phaenotypen.length)];
    const gesucht = ziel.schluessel.split("-") as MerkmalPhaen[];
    return { eltern1, eltern2, dominanz, gesucht, prozent: (ziel.anzahl / a.gesamt) * 100, zaehler: ziel.anzahl, nenner: a.gesamt };
  }
  return { eltern1: ["Aa"], eltern2: ["Aa"], dominanz, gesucht: ["rez"], prozent: 25, zaehler: 1, nenner: 4 };
}

// ---------------------------------------------------------------- Mutationen

export const BASEN = ["A", "T", "G", "C"] as const;
export type Base = (typeof BASEN)[number];

/** Standard-Code (mRNA, Dreiergruppen) – „*“ = Stopp */
const CODE: Record<string, string> = {};
{
  const basen = "UCAG";
  const as = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
  let i = 0;
  for (const a of basen) for (const b of basen) for (const c of basen) CODE[a + b + c] = as[i++];
}

/** Dreibuchstabencodes und Namen der Aminosäuren (Einbuchstabencode → Anzeige) */
export const AMINOSAEURE: Record<string, { kurz: string; name: string }> = {
  A: { kurz: "Ala", name: "Alanin" }, R: { kurz: "Arg", name: "Arginin" }, N: { kurz: "Asn", name: "Asparagin" },
  D: { kurz: "Asp", name: "Asparaginsäure" }, C: { kurz: "Cys", name: "Cystein" }, Q: { kurz: "Gln", name: "Glutamin" },
  E: { kurz: "Glu", name: "Glutaminsäure" }, G: { kurz: "Gly", name: "Glycin" }, H: { kurz: "His", name: "Histidin" },
  I: { kurz: "Ile", name: "Isoleucin" }, L: { kurz: "Leu", name: "Leucin" }, K: { kurz: "Lys", name: "Lysin" },
  M: { kurz: "Met", name: "Methionin" }, F: { kurz: "Phe", name: "Phenylalanin" }, P: { kurz: "Pro", name: "Prolin" },
  S: { kurz: "Ser", name: "Serin" }, T: { kurz: "Thr", name: "Threonin" }, W: { kurz: "Trp", name: "Tryptophan" },
  Y: { kurz: "Tyr", name: "Tyrosin" }, V: { kurz: "Val", name: "Valin" }, "*": { kurz: "Stopp", name: "Stopp-Signal" },
};

const GEGENSTUECK: Record<string, string> = { A: "U", T: "A", G: "C", C: "G" };

/** Matrizenstrang (codogener Strang, 3'→5') → mRNA (5'→3'): jede Base ersetzen durch das Gegenstück */
export function transkribieren(matrize: string): string {
  return [...matrize.toUpperCase()].map((b) => GEGENSTUECK[b] ?? "?").join("");
}

/** mRNA in Dreiergruppen; eine unvollständige Gruppe am Ende bleibt übrig (und wird nicht übersetzt) */
export function codons(mrna: string): string[] {
  const aus: string[] = [];
  for (let i = 0; i + 3 <= mrna.length; i += 3) aus.push(mrna.slice(i, i + 3));
  return aus;
}

/** Übersetzt bis zum ersten Stopp (Stopp ist das letzte Zeichen „*“); Ergebnis als Einbuchstabencodes */
export function uebersetzen(mrna: string): string {
  let kette = "";
  for (const c of codons(mrna)) {
    const a = CODE[c] ?? "?";
    kette += a;
    if (a === "*") break;
  }
  return kette;
}

export function aminosaeureName(einbuchstabe: string) {
  return AMINOSAEURE[einbuchstabe] ?? { kurz: "?", name: "unbekannt" };
}

export type MutationArt = "ersatz" | "einfuegen" | "loeschen";
export type MutationErgebnis =
  | "gleich" // gar nichts geändert (z. B. gleiche Base gewählt)
  | "stumm" // andere Base, gleiche Aminosäure
  | "missense" // andere Aminosäure
  | "nonsense" // vorzeitiges Stopp
  | "stoppverlust" // Stopp wird zur Aminosäure, Kette länger
  | "raster" // Leserasterverschiebung
  | "dazu" // 3 Basen eingefügt/gelöscht: Aminosäure dazu oder weg, Rest bleibt
  | "weg";

export type MutationAuswertung = {
  matrize: string;
  mrna: string;
  kette: string;
  ergebnis: MutationErgebnis;
  /** Position (ab 0) der ersten Aminosäure, die anders ist – oder -1 */
  ersteAbweichung: number;
};

/** Eine Base ersetzen, davor einfügen oder löschen (pos ab 0). Ungültige Eingaben ändern nichts. */
export function mutieren(matrize: string, art: MutationArt, pos: number, base: string = "A"): string {
  if (pos < 0 || pos > matrize.length) return matrize;
  if (art === "ersatz") return pos < matrize.length && (BASEN as readonly string[]).includes(base) ? matrize.slice(0, pos) + base + matrize.slice(pos + 1) : matrize;
  if (art === "einfuegen") return (BASEN as readonly string[]).includes(base) ? matrize.slice(0, pos) + base + matrize.slice(pos) : matrize;
  return pos < matrize.length ? matrize.slice(0, pos) + matrize.slice(pos + 1) : matrize;
}

/** Vergleicht Original und mutierten Matrizenstrang (beide ab dem ersten Codon gelesen) und benennt die Mutation */
export function mutationAuswerten(original: string, mutiert: string): MutationAuswertung {
  const mrna = transkribieren(mutiert);
  const kette = uebersetzen(mrna);
  const alt = uebersetzen(transkribieren(original));
  let abw = -1;
  for (let i = 0; i < Math.max(alt.length, kette.length); i++) if (alt[i] !== kette[i]) { abw = i; break; }
  const diff = mutiert.length - original.length;
  let ergebnis: MutationErgebnis;
  if (mutiert === original) ergebnis = "gleich";
  else if (diff !== 0 && Math.abs(diff) % 3 !== 0) ergebnis = abw === -1 ? "stumm" : "raster";
  else if (diff !== 0) ergebnis = abw === -1 ? "stumm" : diff > 0 ? "dazu" : "weg";
  else if (abw === -1) ergebnis = "stumm";
  else if (kette[abw] === "*") ergebnis = "nonsense";
  else if (alt[abw] === "*") ergebnis = "stoppverlust";
  else ergebnis = "missense";
  return { matrize: mutiert, mrna, kette, ergebnis, ersteAbweichung: abw };
}

/** Beispiel-Gene zum Mutieren (erfunden, kurz; beginnen mit TAC = Start-Codon AUG) */
export const BEISPIEL_GENE = [
  { id: "g1", name: "Gen 1", matrize: "TACGTGCTTAAACCGATT" },
  { id: "g2", name: "Gen 2", matrize: "TACTTTGGGACACTCATC" },
  { id: "g3", name: "Gen 3", matrize: "TACCCTAAGGTACGAACT" },
] as const;
