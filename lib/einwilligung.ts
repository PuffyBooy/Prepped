import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiEinwilligung } from "@/lib/db/schema";
import { EINWILLIGUNG_FASSUNG } from "@/lib/rechtliches";

/**
 * Einwilligung in den KI-Tutor. Gilt nur für die aktuelle Fassung der Datenschutzerklärung:
 * Ändert sich EINWILLIGUNG_FASSUNG (z. B. neuer KI-Anbieter), wird vor der nächsten Frage erneut gefragt.
 */
export async function kiEinwilligungLesen(userId: string): Promise<{ erteilt: boolean; am: Date | null }> {
  const z = await db.query.kiEinwilligung.findFirst({ where: eq(kiEinwilligung.userId, userId) });
  return { erteilt: z?.version === EINWILLIGUNG_FASSUNG, am: z?.erteiltAm ?? null };
}

export async function kiEinwilligungErteilen(userId: string) {
  await db
    .insert(kiEinwilligung)
    .values({ userId, version: EINWILLIGUNG_FASSUNG })
    .onConflictDoUpdate({ target: kiEinwilligung.userId, set: { version: EINWILLIGUNG_FASSUNG, erteiltAm: new Date() } });
}

export async function kiEinwilligungWiderrufen(userId: string) {
  await db.delete(kiEinwilligung).where(eq(kiEinwilligung.userId, userId));
}
