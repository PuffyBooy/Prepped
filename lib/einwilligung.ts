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

/** Dieselbe Meldung wie bei Übungen/Probeschularbeit. Zustimmen: im Tutor oder über „Jetzt zustimmen“ daneben (components/KiZustimmen.tsx → /ki-hinweis) */
export const KI_EINWILLIGUNG_FEHLT = "Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.";

/** null = Einwilligung da, sonst die Meldung KI_EINWILLIGUNG_FEHLT */
export async function kiEinwilligungGrund(userId: string): Promise<string | null> {
  return (await kiEinwilligungLesen(userId)).erteilt ? null : KI_EINWILLIGUNG_FEHLT;
}

/**
 * Für Funktionen, die Lehrkräfte UND Schüler:innen nutzen (Gruppen-Upload, Baukasten, Stoff-Bau): Schüler:innen
 * (Rolle „mitglied“) brauchen die KI-Einwilligung, weil ihre Eingaben und Dateien an den KI-Anbieter gehen. Bei
 * Lehrkräften und Admins ist die Rechtsgrundlage der Unterricht bzw. Vertrag – dort null.
 */
export async function schuelerKiEinwilligungGrund(ich: { id: string; rolle: string }): Promise<string | null> {
  return ich.rolle === "mitglied" ? kiEinwilligungGrund(ich.id) : null;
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
