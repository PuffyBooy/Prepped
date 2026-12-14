/**
 * Physik-Bausteine (Paket C): reine Rechnung für die Lernseiten-Bausteine „bewegung“ (Schalter bewegung),
 * „kraefte“ (Schalter kraefte) und „welle“ (Schalter welle). Läuft im Browser (components/bloecke/Physik.tsx) und am
 * Server (Text ohne Schalter, KI-Seitenbau säubert damit die Werte). Keine frei eingegebenen Formeln, kein eval.
 *
 * Die festen Simulationen (Wurf, Pendel, Feder, freier Fall, schiefe Ebene als Graph) stehen in lib/simulationen.ts;
 * von dort kommen g, die deutschen Zahlen und die Achsen. Hier geht es um frei im Baukasten einstellbare Bausteine.
 */
import { G, simZahlLesen, zahlDe } from "./simulationen";

export { G, zahlDe };

/** Zahl in Grenzen (nicht endliche Werte → Vorgabe) */
export function begrenzt(n: number, min: number, max: number, vorgabe = min): number {
  if (!Number.isFinite(n)) return vorgabe;
  return Math.min(max, Math.max(min, n));
}

/** Zahl mit Einheit als Text („12,5 m/s“, „30°“); stellen = höchstens so viele Nachkommastellen, Nullen am Ende weg */
export function wertText(n: number, einheit = "", stellen = 2): string {
  // kaufmännisch runden, auch wenn die Gleitkommazahl knapp darunter liegt (98,1 · sin 30° = 49,04999… → 49,1)
  const f = 10 ** stellen;
  const gerundet = Number.isFinite(n) ? (Math.sign(n) * Math.round(Math.abs(n) * f * (1 + 1e-12))) / f : n;
  const roh = zahlDe(gerundet, stellen);
  const kurz = roh.includes(",") ? roh.replace(/,?0+$/, "") : roh;
  const z = kurz === "−0" ? "0" : kurz;
  if (!einheit) return z;
  return einheit === "°" ? `${z}°` : `${z} ${einheit}`;
}

/** Eingabe als Zahl (Komma oder Punkt, Einheit darf dabei sein) */
export const physikZahlLesen = simZahlLesen;

/* ================================================================== */
/* Bewegung: Abschnitte nacheinander, s-t-, v-t- und a-t-Diagramm       */
/* ================================================================== */

export const ABSCHNITT_ARTEN = ["gleichfoermig", "beschleunigt", "bremsen", "stillstand"] as const;
export type AbschnittArt = (typeof ABSCHNITT_ARTEN)[number];
export const ABSCHNITT_NAME: Record<AbschnittArt, string> = {
  gleichfoermig: "gleichförmig",
  beschleunigt: "beschleunigt",
  bremsen: "bremsen",
  stillstand: "Stillstand",
};
export const BEWEGUNG_GRAPHEN = ["sv", "s", "v", "sva", "va"] as const;
export type BewegungGraphen = (typeof BEWEGUNG_GRAPHEN)[number];
export const BEWEGUNG_GRAPHEN_NAME: Record<BewegungGraphen, string> = {
  sv: "s-t und v-t",
  s: "nur s-t",
  v: "nur v-t",
  sva: "s-t, v-t und a-t",
  va: "v-t und a-t",
};

/** Grenzen der Regler und Felder */
export const BEWEGUNG = {
  v0: { min: 0, max: 40, schritt: 0.5 },
  a: { min: -10, max: 10, schritt: 0.5 },
  dauer: { min: 0.5, max: 60 },
  abschnitte: 6,
} as const;

export type Abschnitt = { art: AbschnittArt; dauer: number; a: number };
/** Ein Stück mit konstanter Beschleunigung (ein Abschnitt kann in zwei Stücke zerfallen: bremsen bis zum Stillstand) */
export type BewegungStueck = { t0: number; t1: number; s0: number; v0: number; a: number; nr: number };
export type BewegungZustand = { t: number; s: number; v: number; a: number; nr: number };

/** Abschnitte auf die Grenzen bringen (höchstens 6, Dauer 0,5 … 60 s) */
export function abschnitteSauber(liste: Abschnitt[]): Abschnitt[] {
  return liste
    .filter((x) => x && (ABSCHNITT_ARTEN as readonly string[]).includes(x.art) && Number.isFinite(x.dauer) && x.dauer > 0)
    .slice(0, BEWEGUNG.abschnitte)
    .map((x) => ({ art: x.art, dauer: begrenzt(x.dauer, BEWEGUNG.dauer.min, BEWEGUNG.dauer.max), a: begrenzt(x.a, BEWEGUNG.a.min, BEWEGUNG.a.max, 0) }));
}

/**
 * Bewegung aus Startgeschwindigkeit und Abschnitten: gleichförmig (a = 0), beschleunigt (a darf negativ sein),
 * bremsen (−|a|), Stillstand (v = 0). Rückwärts fährt nichts: Wer auf v = 0 abbremst, bleibt bis zum Ende des
 * Abschnitts stehen.
 */
export function bewegungStuecke(v0: number, abschnitte: Abschnitt[]): BewegungStueck[] {
  const aus: BewegungStueck[] = [];
  let t = 0;
  let s = 0;
  let v = begrenzt(v0, BEWEGUNG.v0.min, BEWEGUNG.v0.max, 0);
  abschnitteSauber(abschnitte).forEach((x, nr) => {
    const ende = t + x.dauer;
    let a = x.art === "gleichfoermig" ? 0 : x.art === "bremsen" ? -Math.abs(x.a) : x.art === "stillstand" ? 0 : x.a;
    if (x.art === "stillstand") v = 0;
    if (a < 0 && v <= 1e-9) a = 0;
    if (a < 0) {
      const tStopp = v / -a;
      if (tStopp < x.dauer - 1e-9) {
        aus.push({ t0: t, t1: t + tStopp, s0: s, v0: v, a, nr });
        s += v * tStopp + (a / 2) * tStopp * tStopp;
        t += tStopp;
        v = 0;
        a = 0;
      }
    }
    const d = ende - t;
    aus.push({ t0: t, t1: ende, s0: s, v0: v, a, nr });
    s += v * d + (a / 2) * d * d;
    v = Math.max(0, v + a * d);
    t = ende;
  });
  return aus;
}

/** Ort, Geschwindigkeit und Beschleunigung zur Zeit t (vor 0 = Start, nach dem Ende = Endzustand) */
export function bewegungZustand(stuecke: BewegungStueck[], t: number): BewegungZustand {
  if (!stuecke.length) return { t: 0, s: 0, v: 0, a: 0, nr: 0 };
  const z = Math.min(Math.max(0, t), stuecke[stuecke.length - 1].t1);
  const st = stuecke.find((x) => z <= x.t1 + 1e-12) ?? stuecke[stuecke.length - 1];
  const d = z - st.t0;
  return { t: z, s: st.s0 + st.v0 * d + (st.a / 2) * d * d, v: Math.max(0, st.v0 + st.a * d), a: st.a, nr: st.nr };
}

export function bewegungDauer(stuecke: BewegungStueck[]): number {
  return stuecke.length ? stuecke[stuecke.length - 1].t1 : 0;
}

/** Kennwerte: Gesamtzeit, Gesamtweg, Endgeschwindigkeit, höchste Geschwindigkeit */
export function bewegungKennwerte(stuecke: BewegungStueck[]) {
  const dauer = bewegungDauer(stuecke);
  const ende = bewegungZustand(stuecke, dauer);
  let vMax = 0;
  for (const x of stuecke) vMax = Math.max(vMax, x.v0, Math.max(0, x.v0 + x.a * (x.t1 - x.t0)));
  return { dauer, weg: ende.s, vEnde: ende.v, vMax };
}

/** Punkte der drei Diagramme (für die Zeichnung): s-t gebogen, v-t gerade Stücke, a-t Stufen */
export function bewegungKurven(stuecke: BewegungStueck[]) {
  const s: [number, number][] = [];
  const v: [number, number][] = [];
  const a: [number, number][] = [];
  for (const x of stuecke) {
    const n = x.a === 0 ? 1 : 24;
    for (let i = 0; i <= n; i++) {
      const t = x.t0 + ((x.t1 - x.t0) * i) / n;
      const d = t - x.t0;
      s.push([t, x.s0 + x.v0 * d + (x.a / 2) * d * d]);
    }
    v.push([x.t0, x.v0], [x.t1, Math.max(0, x.v0 + x.a * (x.t1 - x.t0))]);
    a.push([x.t0, x.a], [x.t1, x.a]);
  }
  return { s, v, a };
}

/** Wo beginnt welcher Abschnitt (für die Beschriftung in den Diagrammen)? */
export function abschnittGrenzen(abschnitte: Abschnitt[]): { t0: number; t1: number; nr: number; art: AbschnittArt }[] {
  let t = 0;
  return abschnitteSauber(abschnitte).map((x, nr) => {
    const g = { t0: t, t1: t + x.dauer, nr, art: x.art };
    t += x.dauer;
    return g;
  });
}

/* ================================================================== */
/* Kräfte: Pfeile an einem Körper, Summe, Zerlegung, Gleichgewicht      */
/* ================================================================== */

export const KRAEFTE_VORLAGEN = ["frei", "ebene", "seil", "tisch"] as const;
export type KraefteVorlage = (typeof KRAEFTE_VORLAGEN)[number];
export const KRAEFTE_VORLAGE_NAME: Record<KraefteVorlage, string> = {
  frei: "freier Körper",
  ebene: "schiefe Ebene",
  seil: "an zwei Seilen (Seilzug)",
  tisch: "Körper auf dem Tisch",
};
export const KRAEFTE = {
  masse: { min: 0, max: 500 },
  winkel: { min: 0, max: 80 },
  reibung: { min: 0, max: 2 },
  betrag: { min: 0, max: 10_000 },
  pfeile: 6,
} as const;

/** Richtung in Grad: 0 = nach rechts, 90 = nach oben (gegen den Uhrzeigersinn) */
export type Pfeil = { name: string; betrag: number; richtung: number; fest: boolean };
export type KraftArt = "eigen" | "gewicht" | "normal" | "reibung";
export type Kraft = { name: string; betrag: number; richtung: number; x: number; y: number; art: KraftArt; fest: boolean; index: number | null };
export type KraefteEingabe = { vorlage: KraefteVorlage; masse: number; winkel: number; reibung: number; pfeile: Pfeil[] };
export type KraefteErgebnis = {
  kraefte: Kraft[];
  res: { x: number; y: number; betrag: number; richtung: number };
  gleichgewicht: boolean;
  /** schiefe Ebene / Tisch: Gewicht zerlegt (hangabtrieb > 0 = hangabwärts) und ob der Körper haftet */
  ebene: { winkel: number; hangabtrieb: number; normalanteil: number; haftet: boolean } | null;
  /** Grenze, ab der zwei Kräfte als „gleich“ gelten (für das Gleichgewicht) */
  toleranz: number;
};

const rad = (g: number) => (g * Math.PI) / 180;
/** Richtung auf −180 … 180 bringen */
export function richtungSauber(g: number): number {
  if (!Number.isFinite(g)) return 0;
  let r = ((g % 360) + 360) % 360;
  if (r > 180) r -= 360;
  return Math.abs(r) < 1e-9 ? 0 : r;
}
export function vektor(betrag: number, richtung: number) {
  return { x: betrag * Math.cos(rad(richtung)), y: betrag * Math.sin(rad(richtung)) };
}
export function richtungVon(x: number, y: number): number {
  return richtungSauber((Math.atan2(y, x) * 180) / Math.PI);
}
const klein = (n: number) => (Math.abs(n) < 1e-9 ? 0 : n);

export function pfeileSauber(liste: Pfeil[]): Pfeil[] {
  return liste
    .filter((p) => p && Number.isFinite(p.betrag))
    .slice(0, KRAEFTE.pfeile)
    .map((p, i) => ({ name: (p.name ?? "").trim().slice(0, 12) || `F${"₁₂₃₄₅₆"[i]}`, betrag: begrenzt(Math.abs(p.betrag), KRAEFTE.betrag.min, KRAEFTE.betrag.max, 0), richtung: richtungSauber(p.richtung), fest: Boolean(p.fest) }));
}

/** Gewichtskraft F_G = m·g (in N) */
export function gewicht(masse: number): number {
  return begrenzt(masse, KRAEFTE.masse.min, KRAEFTE.masse.max, 0) * G;
}

/**
 * Alle Kräfte am Körper und ihre Summe. Eigene Pfeile (ziehbar oder fest), dazu je nach Vorlage:
 *   frei / seil: Gewichtskraft, wenn eine Masse eingestellt ist
 *   ebene / tisch: Gewicht, Normalkraft der Unterlage (so groß, dass der Körper nicht einsinkt; 0, wenn er abhebt) und
 *   Reibung (Haftreibung bis μ·F_N gegen die Kraft entlang der Unterlage; reicht sie nicht, gleitet der Körper)
 * Der Tisch ist eine Ebene mit 0°. Die Ebene fällt nach rechts ab.
 */
export function kraefteRechnen(e: KraefteEingabe): KraefteErgebnis {
  const pfeile = pfeileSauber(e.pfeile);
  const kraefte: Kraft[] = pfeile.map((p, i) => ({ ...p, ...vektor(p.betrag, p.richtung), art: "eigen", index: i }));
  const fg = gewicht(e.masse);
  if (fg > 0) kraefte.unshift({ name: "F_G", betrag: fg, richtung: -90, x: 0, y: -fg, art: "gewicht", fest: true, index: null });
  let ebene: KraefteErgebnis["ebene"] = null;
  if (e.vorlage === "ebene" || e.vorlage === "tisch") {
    const winkel = e.vorlage === "tisch" ? 0 : begrenzt(e.winkel, KRAEFTE.winkel.min, KRAEFTE.winkel.max, 30);
    const mu = begrenzt(e.reibung, KRAEFTE.reibung.min, KRAEFTE.reibung.max, 0);
    // Einheitsvektoren: hangabwärts d, aus der Ebene heraus n
    const d = vektor(1, -winkel);
    const n = vektor(1, 90 - winkel);
    const sx = kraefte.reduce((a, k) => a + k.x, 0);
    const sy = kraefte.reduce((a, k) => a + k.y, 0);
    const senkrecht = sx * n.x + sy * n.y;
    const entlang = sx * d.x + sy * d.y;
    const fn = Math.max(0, -senkrecht);
    if (fn > 0) kraefte.push({ name: "F_N", betrag: fn, richtung: richtungSauber(90 - winkel), x: fn * n.x, y: fn * n.y, art: "normal", fest: true, index: null });
    const rMax = mu * fn;
    let haftet = Math.abs(entlang) < 1e-9;
    if (rMax > 0 && Math.abs(entlang) > 1e-9) {
      const r = Math.min(rMax, Math.abs(entlang));
      haftet = Math.abs(entlang) <= rMax + 1e-9;
      const vorz = entlang > 0 ? -1 : 1;
      kraefte.push({ name: "F_R", betrag: r, richtung: richtungSauber(vorz > 0 ? -winkel : 180 - winkel), x: vorz * r * d.x, y: vorz * r * d.y, art: "reibung", fest: true, index: null });
    }
    ebene = { winkel, hangabtrieb: fg * Math.sin(rad(winkel)), normalanteil: fg * Math.cos(rad(winkel)), haftet };
  }
  const x = klein(kraefte.reduce((a, k) => a + k.x, 0));
  const y = klein(kraefte.reduce((a, k) => a + k.y, 0));
  const betrag = Math.hypot(x, y);
  const groesste = Math.max(1, ...kraefte.map((k) => k.betrag));
  const toleranz = Math.max(0.2, groesste * 0.025);
  return { kraefte, res: { x, y, betrag, richtung: betrag > 1e-9 ? richtungVon(x, y) : 0 }, gleichgewicht: betrag <= toleranz, ebene, toleranz };
}

/** Komponenten einer Kraft: x/y – auf der schiefen Ebene entlang (hangabwärts +) und senkrecht (aus der Ebene +) */
export function zerlegen(k: { x: number; y: number }, winkel = 0): { a: number; b: number } {
  if (!winkel) return { a: klein(k.x), b: klein(k.y) };
  const d = vektor(1, -winkel);
  const n = vektor(1, 90 - winkel);
  return { a: klein(k.x * d.x + k.y * d.y), b: klein(k.x * n.x + k.y * n.y) };
}

/** schöne Schrittweite für den Maßstab (1, 2, 5, 10 … N) */
export function massstabSchritt(n: number): number {
  if (!(n > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 5, 10].map((f) => f * p).find((x) => x >= n) ?? n;
}

/* ================================================================== */
/* Schwingung und Welle: Sinus, zweite Welle, Überlagerung, stehende Welle */
/* ================================================================== */

export const WELLE_ARTEN = ["welle", "schwingung"] as const;
export type WelleArt = (typeof WELLE_ARTEN)[number];
export const WELLE = {
  A: { min: 0, max: 10, schritt: 0.5 },
  lambda: { min: 0.5, max: 10, schritt: 0.1 },
  f: { min: 0.1, max: 5, schritt: 0.1 },
  phase: { min: -180, max: 180, schritt: 5 },
  bereich: { min: 1, max: 20 },
} as const;

export type WelleWerte = { A: number; lambda: number; f: number; phase: number; A2: number; phase2: number };
export type WelleEinstellung = { art: WelleArt; bereich: number; zweite: boolean; stehend: boolean };

export function welleWerteSauber(w: WelleWerte): WelleWerte {
  return {
    A: begrenzt(w.A, WELLE.A.min, WELLE.A.max, 2),
    lambda: begrenzt(w.lambda, WELLE.lambda.min, WELLE.lambda.max, 2),
    f: begrenzt(w.f, WELLE.f.min, WELLE.f.max, 0.5),
    phase: begrenzt(w.phase, WELLE.phase.min, WELLE.phase.max, 0),
    A2: begrenzt(w.A2, WELLE.A.min, WELLE.A.max, 2),
    phase2: begrenzt(w.phase2, WELLE.phase.min, WELLE.phase.max, 0),
  };
}

/**
 * Auslenkung (in cm) an der Stelle x (m) zur Zeit t (s). Welle: y = A·sin(2π(x/λ − f·t) + φ), läuft nach rechts; die
 * zweite Welle läuft gleich mit – oder bei „stehend“ entgegen (nach links). Schwingung: y = A·sin(2π·f·t + φ), x wird
 * nicht gebraucht.
 */
export function welleAuslenkung(w: WelleWerte, e: WelleEinstellung, x: number, t: number) {
  const ph = rad(w.phase);
  const ph2 = rad(w.phase2);
  if (e.art === "schwingung") {
    const y1 = w.A * Math.sin(2 * Math.PI * w.f * t + ph);
    const y2 = e.zweite ? w.A2 * Math.sin(2 * Math.PI * w.f * t + ph2) : 0;
    return { y1, y2, summe: y1 + y2 };
  }
  const k = (2 * Math.PI) / w.lambda;
  const om = 2 * Math.PI * w.f;
  const y1 = w.A * Math.sin(k * x - om * t + ph);
  const y2 = e.zweite ? w.A2 * Math.sin(e.stehend ? k * x + om * t + ph2 : k * x - om * t + ph2) : 0;
  return { y1, y2, summe: y1 + y2 };
}

/** Phasenunterschied der zweiten Welle in Grad (0 … 180, 180 = gegenphasig) */
export function phasenDifferenz(w: WelleWerte): number {
  const d = Math.abs((((w.phase2 - w.phase) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/** Art der Überlagerung (gleiche Frequenz und Wellenlänge) */
export function ueberlagerung(w: WelleWerte): { art: "konstruktiv" | "destruktiv" | "ausloeschung" | "teilweise"; amplitude: number; differenz: number } {
  const differenz = phasenDifferenz(w);
  const amplitude = Math.sqrt(Math.max(0, w.A * w.A + w.A2 * w.A2 + 2 * w.A * w.A2 * Math.cos(rad(differenz))));
  if (differenz <= 10) return { art: "konstruktiv", amplitude, differenz };
  if (differenz >= 170) return { art: Math.abs(w.A - w.A2) < 1e-9 ? "ausloeschung" : "destruktiv", amplitude, differenz };
  return { art: "teilweise", amplitude, differenz };
}

/** Knoten der stehenden Welle (nur bei gleichen Amplituden ganz in Ruhe) zwischen 0 und bereich */
export function knoten(w: WelleWerte, bereich: number): number[] {
  const k = (2 * Math.PI) / w.lambda;
  const mitte = (rad(w.phase) + rad(w.phase2)) / 2;
  const aus: number[] = [];
  for (let n = -2; aus.length < 60; n++) {
    const x = (n * Math.PI - mitte) / k;
    if (x > bereich + 1e-9) break;
    if (x >= -1e-9) aus.push(Math.max(0, x));
  }
  return aus;
}

/** Kennwerte: Periode, Ausbreitungsgeschwindigkeit, Kreisfrequenz */
export function welleKennwerte(w: WelleWerte) {
  return { T: 1 / w.f, c: w.lambda * w.f, omega: 2 * Math.PI * w.f };
}
