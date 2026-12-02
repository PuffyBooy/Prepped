import "server-only";
import { startphaseStand } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";

/**
 * Bausteine für die öffentlichen Seiten (Etappe 6: Startseite, Preise, FAQ …).
 * Das Datum der Startphase kommt IMMER aus der Einstellung im Admin (Pläne → Startphase), nie fest aus dem Code.
 */

const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** „2027-08-31“ → „31. August 2027“ */
export function datumLang(iso: string) {
  const [j, m, t] = iso.slice(0, 10).split("-").map(Number);
  return `${t}. ${MONATE[m - 1]} ${j}`;
}

export type OeffentlicheStartphase = { bis: string; gruenderMonate: number };

/** Läuft die Startphase gerade? Dann Datum (lang) und Gründer-Monate, sonst null (alle Startphase-Hinweise ausblenden). */
export async function startphaseOeffentlich(): Promise<OeffentlicheStartphase | null> {
  const s = await startphaseStand();
  return s.aktiv ? { bis: datumLang(s.bis), gruenderMonate: s.gruenderMonate } : null;
}

/** Ist die Demo ohne Login eingeschaltet? (Feature-Schalter „demo“, Admin → System → Funktionen) */
export function demoAn() {
  return schalterAn("demo", null);
}
