/**
 * Wann ist ein PDF zu groß für eine KI-Anfrage? (lib/pdf-auszug.ts bereitet es dann auf) – ohne Abhängigkeiten,
 * damit lib/ki-bau.ts und die Materialliste es verwenden können.
 */

/** Bis zu dieser Größe geht ein PDF direkt an die KI */
export const PDF_DIREKT_MB = 20;
/** Bis zu so vielen Seiten direkt */
export const PDF_DIREKT_SEITEN = 100;
export type AuszugStatus = "" | "wartet" | "laeuft" | "fertig" | "fehler";
const VERALTET_MS = 3 * 60 * 60_000;

export function auszugStand(m: { auszugStatus: string; auszugAm: Date | null; auszugFehler: string | null }): { status: AuszugStatus; fehler: string | null } {
  const s = m.auszugStatus as AuszugStatus;
  if ((s === "wartet" || s === "laeuft") && (!m.auszugAm || Date.now() - m.auszugAm.getTime() > VERALTET_MS)) return { status: "fehler", fehler: "Abgebrochen (vielleicht wurde der Server neu gestartet)." };
  return { status: s, fehler: s === "fehler" ? m.auszugFehler || "Unbekannter Fehler." : null };
}

/** Braucht dieses PDF einen Auszug? (zu groß oder zu viele Seiten) */
export function brauchtAuszug(groesse: number, seiten: number | null) {
  return groesse > PDF_DIREKT_MB * 1024 * 1024 || (seiten ?? 0) > PDF_DIREKT_SEITEN;
}

