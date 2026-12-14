/**
 * „Erklär's mir zurück“: Typen und Wörter zählen – ohne Server-Code, damit Browser (Wortzähler) und Server dasselbe zählen.
 * Der Rest steht in lib/erklaer-zurueck.ts.
 */

/** Nach so vielen Monaten werden eigener Text und Rückmeldung geleert (Abdeckung und Datum bleiben, lib/aufraeumen.ts) */
export const TEXT_MONATE = 6;
/** Mindestlänge der Erklärung in Wörtern */
export const MIN_WOERTER = 40;
/** Mindestlänge der Antwort auf die Nachfrage */
export const MIN_WOERTER_ANTWORT = 3;
/** Höchstlänge der Erklärung (Zeichen, ca. 1000 Wörter) */
export const MAX_ZEICHEN = 6000;
export const MAX_ZEICHEN_ANTWORT = 2000;

/** Wörter zählen: alles zwischen Leerzeichen, das einen Buchstaben oder eine Ziffer enthält */
export function woerterZaehlen(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export type ErklaerErgebnis = {
  sitzt: string[];
  luecken: { punkt: string; tipp: string }[];
  fehler: { aussage: string; richtig: string }[];
  /** Runde 1: die Nachfrage; Runde 2: eine kurze Anregung zum Abschluss */
  frage: string;
  runde: 1 | 2;
  /** Abdeckung nach Runde 1 (nur in Runde 2) */
  vorher: number | null;
};

export type VersuchAnsicht = {
  id: number;
  themaId: string;
  abdeckung: number;
  erstelltAm: string;
  /** null = Rückmeldung schon gelöscht (nach 6 Monaten), nur die Abdeckung ist geblieben */
  ergebnis: ErklaerErgebnis | null;
};
