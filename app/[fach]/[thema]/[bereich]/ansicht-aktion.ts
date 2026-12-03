"use server";
/**
 * Etappe 10: gewählte Ansicht einer Lernseite merken (components/ansichten/LernAnsichten.tsx, lib/ansichten-speicher.ts).
 * Nur mit Schalter lernseiten_ansichten; beim „Ansehen als“ wird nichts gespeichert.
 */
import { istAnsicht } from "@/lib/ansichten";
import { ansichtMerken } from "@/lib/ansichten-speicher";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { schalterAn } from "@/lib/schalter";
import { nutzerLesen } from "@/lib/session";

export async function ansichtMerkenAktion(seiteId: number, ansicht: string): Promise<{ ok: boolean }> {
  seiteId = pruefeZahl(seiteId, "seiteId");
  ansicht = pruefeText(ansicht, "ansicht", 20);
  const ich = await nutzerLesen();
  if (!ich || ich.ansichtVon || !istAnsicht(ansicht)) return { ok: false };
  if (!(await schalterAn("lernseiten_ansichten", ich))) return { ok: false };
  try {
    await ansichtMerken(ich.id, seiteId, ansicht);
    return { ok: true };
  } catch {
    // Seite gibt es nicht (mehr) – nichts zu merken
    return { ok: false };
  }
}
