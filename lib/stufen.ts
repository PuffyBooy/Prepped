/**
 * Stufen am Gymnasium (AHS): 1. bis 8. Klasse. Die Stufe einer Klasse ist die Zahl im Namen (3b → 3).
 * Auch im Browser verwendbar (Auswahllisten).
 */
export const MAX_STUFE = 8;
export const STUFEN = Array.from({ length: MAX_STUFE }, (_, i) => i + 1);
export const stufeName = (n: number) => `${n}. Klasse`;
export const gueltigeStufe = (v: number | null | undefined) => (v === null || v === undefined ? null : Number.isInteger(v) && v >= 1 && v <= MAX_STUFE ? v : undefined);
