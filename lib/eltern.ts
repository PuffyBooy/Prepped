import "server-only";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Etappe 4: Eltern-Zustimmung unter 14 (Schalter „eltern_zustimmung“).
 * kiSperrGrund(): null = die Person darf KI-Funktionen (Tutor, Upload) nutzen, sonst ein freundlicher Text.
 * (Platzhalter – wird mit der Eltern-Zustimmung ausgebaut.)
 */
export async function kiSperrGrund(ich: AktuellerNutzer): Promise<string | null> {
  void ich;
  return null;
}
