/**
 * Etappe 14: Notenrechner „Was brauche ich für den Zweier?“ – die Rechnung, ohne Server-Code (läuft im Browser beim Tippen
 * und am Server für die Tests gleich).
 *
 * Gerechnet wird ein gewichteter Schnitt: jede Note zählt mit dem Gewicht ihrer Art (Standard: Schularbeit ×2, Test,
 * Mitarbeit, Hausübung ×1). Gesucht ist die schlechteste Note bei der NÄCHSTEN Schularbeit, mit der der Schnitt noch unter
 * „Zielnote + 0,5“ bleibt (2,49 → Zweier, 2,5 → nicht mehr sicher).
 * Das ist nur eine Schätzung: In Österreich legt die Lehrkraft die Note gesamthaft fest (LBVO), es gibt keinen fixen Schnitt.
 */
import { ab, komma, NOTE_NAME, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";

export const ARTEN = {
  sa: { name: "Schularbeit", kurz: "SA", gewicht: 2 },
  test: { name: "Test", kurz: "Test", gewicht: 1 },
  mitarbeit: { name: "Mitarbeit", kurz: "MA", gewicht: 1 },
  hue: { name: "Hausübung", kurz: "HÜ", gewicht: 1 },
} as const;
export type NotenArt = keyof typeof ARTEN;
export const ARTEN_LISTE = Object.keys(ARTEN) as NotenArt[];
export const istNotenArt = (x: unknown): x is NotenArt => typeof x === "string" && Object.hasOwn(ARTEN, x);

export type NotenEintrag = { art: NotenArt; note: number; titel?: string };
export type Gewichte = Record<NotenArt, number>;

export const STANDARD_GEWICHTE: Gewichte = { sa: ARTEN.sa.gewicht, test: ARTEN.test.gewicht, mitarbeit: ARTEN.mitarbeit.gewicht, hue: ARTEN.hue.gewicht };
export const GEWICHT_STUFEN = [0, 0.5, 1, 2, 3] as const;

/** Eingaben bereinigen (Browser oder Datenbank): höchstens 40 Einträge, Noten 1–5, Gewichte 0–3 */
export function eintraegeLesen(wert: unknown): NotenEintrag[] {
  if (!Array.isArray(wert)) return [];
  const aus: NotenEintrag[] = [];
  for (const e of wert) {
    if (!e || typeof e !== "object") continue;
    const { art, note, titel } = e as { art?: unknown; note?: unknown; titel?: unknown };
    const n = Number(note);
    if (istNotenArt(art) && Number.isInteger(n) && n >= 1 && n <= 5) aus.push({ art, note: n, titel: typeof titel === "string" ? titel.slice(0, 40) : "" });
  }
  return aus.slice(0, 40);
}

export function gewichteLesen(wert: unknown): Gewichte {
  const g = { ...STANDARD_GEWICHTE };
  if (wert && typeof wert === "object") {
    for (const a of ARTEN_LISTE) {
      const x = Number((wert as Record<string, unknown>)[a]);
      if ((GEWICHT_STUFEN as readonly number[]).includes(x)) g[a] = x;
    }
  }
  return g;
}

/** Gewichteter Schnitt (null, wenn nichts zählt) */
export function schnitt(eintraege: NotenEintrag[], g: Gewichte = STANDARD_GEWICHTE): number | null {
  let summe = 0;
  let gewicht = 0;
  for (const e of eintraege) {
    summe += e.note * g[e.art];
    gewicht += g[e.art];
  }
  return gewicht > 0 ? summe / gewicht : null;
}

/** Note, die ein Schnitt ergibt (2,49 → 2; 2,5 → 3) */
export const noteAusSchnitt = (s: number) => Math.min(5, Math.max(1, Math.round(s - 1e-9)));

export type Rechnung = {
  /** Schnitt bisher (null = noch nichts eingetragen) */
  schnitt: number | null;
  /** schlechteste Note bei der nächsten Schularbeit, die für das Ziel noch reicht; 0 = nicht mehr erreichbar */
  noetig: number;
  /** Schnitt danach mit genau dieser Note (bzw. mit einem Einser, wenn nicht mehr erreichbar) */
  schnittDanach: number;
  /** schon sicher, auch mit einem Fünfer */
  sicher: boolean;
  /** der Satz, um den es geht */
  satz: string;
  /** zweiter Satz: Punkte nach dem Notenschlüssel bzw. ein Tipp */
  zusatz: string;
};

/**
 * Was braucht man bei der nächsten Schularbeit für die Zielnote?
 * punkteMax/schluessel übersetzen die Note in Punkte („bei 48 Punkten ab 31“).
 */
export function rechnen(eintraege: NotenEintrag[], ziel: number, g: Gewichte = STANDARD_GEWICHTE, opt: { punkteMax?: number; schluessel?: readonly number[] } = {}): Rechnung {
  const jetzt = schnitt(eintraege, g);
  const mit = (x: number) => schnitt([...eintraege, { art: "sa", note: x }], { ...g, sa: g.sa || 1 })!;
  const grenze = ziel + 0.5 - 1e-9;
  let noetig = 0;
  for (let x = 5; x >= 1; x--) {
    if (mit(x) < grenze) {
      noetig = x;
      break;
    }
  }
  const zielName = NOTE_NAME[ziel];
  const schluessel = opt.schluessel ?? STANDARD_SCHLUESSEL;
  if (noetig === 0) {
    const s1 = mit(1);
    return {
      schnitt: jetzt,
      noetig,
      schnittDanach: s1,
      sicher: false,
      satz: `Der ${zielName} ist mit der nächsten Schularbeit allein nicht mehr erreichbar: Selbst mit einem Einser käme dein Schnitt auf ${komma(s1)}.`,
      zusatz: "Red mit deiner Lehrkraft – eine Mitarbeitsprüfung, ein Referat oder die nächsten Tests können noch viel bewegen.",
    };
  }
  if (noetig === 5) {
    const s5 = mit(5);
    return {
      schnitt: jetzt,
      noetig,
      schnittDanach: s5,
      sicher: true,
      satz: `Den ${zielName} hast du rechnerisch sicher: Selbst mit einem Fünfer bei der nächsten Schularbeit bliebe dein Schnitt bei ${komma(s5)}.`,
      zusatz: "Trotzdem dranbleiben – positiv ist die Schularbeit ab einem Vierer.",
    };
  }
  const max = opt.punkteMax && opt.punkteMax > 0 ? Math.round(opt.punkteMax) : 0;
  const prozent = schluessel[noetig - 1];
  return {
    schnitt: jetzt,
    noetig,
    schnittDanach: mit(noetig),
    sicher: false,
    satz: `Für den ${zielName} brauchst du bei der nächsten Schularbeit mindestens einen ${NOTE_NAME[noetig]}.`,
    zusatz: `Nach dem Notenschlüssel heißt das: mindestens ${prozent} % der Punkte${max ? ` (bei ${max} Punkten ab ${ab(noetig, max, schluessel)})` : ""}.`,
  };
}

/** Wie stünde es mit dieser Note bei der nächsten Schularbeit? (z. B. mit der Note der Probeschularbeit) */
export function schnittMitSchularbeit(eintraege: NotenEintrag[], note: number, g: Gewichte = STANDARD_GEWICHTE) {
  return schnitt([...eintraege, { art: "sa", note }], { ...g, sa: g.sa || 1 })!;
}
