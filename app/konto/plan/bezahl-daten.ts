import "server-only";
import type { AktuellerNutzer } from "@/lib/session";
import { bezahlStand } from "@/lib/zahlung-dienst";
import type { BezahlStand } from "@/lib/zahlung-vertrag";

/**
 * Bezahlen für Plus (Schalter „bezahlen“, lib/zahlung-dienst.ts): Stand für Konto → Mitgliedschaft.
 * null = aus (Schalter aus, Anbieter nicht eingerichtet, Demo oder ein Fehler) – dann bleibt die Seite genau wie ohne
 * Bezahlen („Preis folgt“, „Bald verfügbar“). Ein Fehler hier darf die Seite nie kaputt machen.
 */
export async function bezahlStandSicher(ich: AktuellerNutzer): Promise<BezahlStand | null> {
  if (ich.demo) return null;
  try {
    const s = await bezahlStand(ich);
    return s.an ? s : null;
  } catch {
    return null;
  }
}

/** Läuft ein Abo (dann statt „Plus holen“ den Stand des Abos zeigen)? */
export const aboLaeuft = (s: BezahlStand | null) => Boolean(s?.abo && s.abo.status !== "beendet");
