/**
 * Schalter „wochenziel“: Wochenziel statt Tages-Serie – „3 von 5 Lerntagen · 1 Ausweichtag frei“.
 * Reine Regeln ohne Server-Code; welche Tage Lerntage sind, liest lib/dranbleiben-heute.ts (lerntageLesen).
 *
 * - Woche = Montag bis Sonntag (Wiener Zeit). Ziel: 3, 4 oder 5 Lerntage (Konto → Darstellung, Vorgabe 5).
 * - Ausweichtag (Joker): einer pro Woche. Er wird erst eingesetzt, wenn das Ziel sonst nicht mehr zu schaffen ist –
 *   dann zählt die Woche schon mit Ziel − 1 Lerntagen als geschafft. Vorher steht er „frei“.
 * - Kein Tages-Druck: ein Tag ohne Lernen bricht nichts ab, es zählt nur die Woche.
 */

export const WOCHEN_ZIELE = [3, 4, 5] as const;
export type WochenZiel = (typeof WOCHEN_ZIELE)[number];
export const WOCHEN_ZIEL_VORGABE: WochenZiel = 5;
export const istWochenZiel = (x: unknown): x is WochenZiel => WOCHEN_ZIELE.includes(Number(x) as WochenZiel);

const tagPlus = (datum: string, n: number) => new Date(Date.parse(`${datum}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Montag der Woche (JJJJ-MM-TT) */
export function montagVon(datum: string): string {
  const wt = new Date(`${datum}T00:00:00Z`).getUTCDay(); // 0 = Sonntag
  return tagPlus(datum, -((wt + 6) % 7));
}

export type WochenStand = {
  ziel: WochenZiel;
  /** Mo–So: gelernt? heute? schon vorbei? */
  tage: { datum: string; gelernt: boolean; heute: boolean; vorbei: boolean }[];
  /** Lerntage diese Woche (bis heute) */
  gelernt: number;
  /** Tage, an denen noch gelernt werden kann (heute, falls noch kein Lerntag, und die restlichen Tage der Woche) */
  offen: number;
  /** frei = noch nicht gebraucht; eingesetzt = das Ziel geht nur noch mit ihm */
  joker: "frei" | "eingesetzt";
  /** erreicht (auch mit Ausweichtag) */
  erreicht: boolean;
  /** auch mit Ausweichtag nicht mehr zu schaffen */
  knapp: boolean;
};

export function wochenStand(lerntage: Set<string>, heute: string, ziel: WochenZiel): WochenStand {
  const montag = montagVon(heute);
  const tage = Array.from({ length: 7 }, (_, i) => {
    const datum = tagPlus(montag, i);
    return { datum, gelernt: datum <= heute && lerntage.has(datum), heute: datum === heute, vorbei: datum < heute };
  });
  const gelernt = tage.filter((t) => t.gelernt).length;
  const offen = tage.filter((t) => t.datum > heute).length + (lerntage.has(heute) ? 0 : 1);
  const ohneJoker = gelernt + offen >= ziel;
  const joker = ohneJoker || gelernt >= ziel ? "frei" : "eingesetzt";
  const erreicht = gelernt >= ziel || (joker === "eingesetzt" && gelernt >= ziel - 1);
  const knapp = !erreicht && gelernt + offen + 1 < ziel;
  return { ziel, tage, gelernt, offen, joker: knapp ? "frei" : joker, erreicht, knapp };
}
