import "server-only";
import { and, desc, eq, inArray, like, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { protokoll } from "@/lib/db/schema";
import { SCHALTER, SCHALTER_LISTE, type SchalterSchluessel } from "@/lib/schalter";

/** So steht „Notfall: abschalten“ im Protokoll – daran erkennt die Seite abgeschaltete fertige Funktionen */
export const NOTFALL_TEXT = "Notfall: abgeschaltet";

export type VerlaufEintrag = { id: number; zeit: Date; wer: string; text: string };

/**
 * Verlauf jedes Schalters aus dem Protokoll (Bereich „schalter“), neueste zuerst, höchstens `max` pro Schalter.
 * Neue Einträge haben den Schlüssel in ziel_id; ältere erkennt man am Anfang „Feature-Schalter „Name““.
 */
export async function schalterVerlauf(max = 10): Promise<Map<SchalterSchluessel, VerlaufEintrag[]>> {
  const zeilen = await db
    .select({ id: protokoll.id, zeit: protokoll.zeit, wer: protokoll.wer, text: protokoll.text, zielId: protokoll.zielId })
    .from(protokoll)
    .where(and(eq(protokoll.bereich, "schalter"), or(inArray(protokoll.zielId, SCHALTER_LISTE), like(protokoll.text, "Feature-Schalter „%"))))
    .orderBy(desc(protokoll.zeit), desc(protokoll.id))
    .limit(2000);
  const nachName = new Map<string, SchalterSchluessel>(SCHALTER_LISTE.map((k) => [`Feature-Schalter „${SCHALTER[k].name}“:`, k]));
  const verlauf = new Map<SchalterSchluessel, VerlaufEintrag[]>();
  for (const z of zeilen) {
    const k = SCHALTER_LISTE.find((s) => s === z.zielId) ?? nachName.get(z.text.slice(0, z.text.indexOf("“:") + 2));
    if (!k) continue;
    const liste = verlauf.get(k) ?? [];
    if (liste.length < max) liste.push({ id: z.id, zeit: z.zeit, wer: z.wer, text: z.text });
    verlauf.set(k, liste);
  }
  return verlauf;
}

/** Wurde der Schalter zuletzt über „Notfall: abschalten“ ausgeschaltet? */
export function zuletztNotfall(eintraege: VerlaufEintrag[] | undefined) {
  return Boolean(eintraege?.[0]?.text.includes(`: ${NOTFALL_TEXT} (`));
}
