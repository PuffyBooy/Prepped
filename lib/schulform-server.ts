import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { schule, user } from "@/lib/db/schema";
import { schalterAn } from "@/lib/schalter";
import { istSchulform, type Schulform, schulformAusSchule, schulformWirksam } from "@/lib/schulform";

/** Schulform-Stand einer Person (lib/schulform.ts): eigene Wahl, die aus der Hauptschule und was davon gilt */
export type SchulformStand = { gewaehlt: Schulform | null; ausSchule: Schulform | null; wirksam: Schulform | null };

/** Stand lesen (pro Anfrage einmal) – ohne Schalter-Prüfung, z. B. für das Konto */
export const schulformStand = cache(async (userId: string): Promise<SchulformStand> => {
  const [z] = await db
    .select({ gewaehlt: user.schulform, schultyp: schule.schultyp, schulart: schule.schulart, name: schule.name })
    .from(user)
    .leftJoin(schule, eq(schule.id, user.hauptSchuleId))
    .where(eq(user.id, userId));
  const gewaehlt = istSchulform(z?.gewaehlt) ? z.gewaehlt : null;
  const ausSchule = z && z.name != null ? schulformAusSchule({ schultyp: z.schultyp, schulart: z.schulart, name: z.name }) : null;
  return { gewaehlt, ausSchule, wirksam: schulformWirksam(gewaehlt, ausSchule) };
});

/**
 * Die Schulform, nach der Prepped vorsortiert – null, wenn der Schalter „schulform“ für die Person aus ist, sie keine hat
 * oder niemand angemeldet ist. Nie zum Wegnehmen verwenden, nur zum Sortieren und für KI-Vorlieben.
 */
export async function schulformFuer(ich: { id: string; rolle: string } | null | undefined): Promise<Schulform | null> {
  if (!ich) return null;
  try {
    if (!(await schalterAn("schulform", ich))) return null;
    return (await schulformStand(ich.id)).wirksam;
  } catch (e) {
    // Vorsortieren ist nie so wichtig, dass eine Seite deswegen ausfällt
    console.error("[schulform]", e);
    return null;
  }
}

/** Eigene Wahl merken (null = „weiß nicht“ bzw. automatisch aus der Schule) */
export async function schulformMerken(userId: string, f: Schulform | null) {
  await db.update(user).set({ schulform: f }).where(eq(user.id, userId));
}
