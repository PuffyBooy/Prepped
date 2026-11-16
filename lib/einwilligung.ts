import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiEinwilligung } from "@/lib/db/schema";
import { DATENSCHUTZ_STAND } from "@/lib/rechtliches";

/**
 * Einwilligung in den KI-Tutor. Gilt nur für die aktuelle Fassung der Datenschutzerklärung:
 * Ändert sich DATENSCHUTZ_STAND (z. B. neuer KI-Anbieter), wird vor der nächsten Frage erneut gefragt.
 */
export async function kiEinwilligungLesen(userId: string): Promise<{ erteilt: boolean; am: Date | null }> {
  const z = await db.query.kiEinwilligung.findFirst({ where: eq(kiEinwilligung.userId, userId) });
  return { erteilt: z?.version === DATENSCHUTZ_STAND, am: z?.erteiltAm ?? null };
}

export async function kiEinwilligungErteilen(userId: string) {
  await db
    .insert(kiEinwilligung)
    .values({ userId, version: DATENSCHUTZ_STAND })
    .onConflictDoUpdate({ target: kiEinwilligung.userId, set: { version: DATENSCHUTZ_STAND, erteiltAm: new Date() } });
}

export async function kiEinwilligungWiderrufen(userId: string) {
  await db.delete(kiEinwilligung).where(eq(kiEinwilligung.userId, userId));
}
