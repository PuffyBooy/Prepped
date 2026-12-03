import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { seitenAnsicht } from "@/lib/db/schema";
import { istAnsicht, type Ansicht } from "@/lib/ansichten";

/** Etappe 10: gewählte Ansicht einer Person für eine Lernseite (Tabelle seiten_ansicht) */
export async function ansichtLesen(userId: string, seiteId: number): Promise<Ansicht | null> {
  const [z] = await db
    .select({ a: seitenAnsicht.ansicht })
    .from(seitenAnsicht)
    .where(and(eq(seitenAnsicht.userId, userId), eq(seitenAnsicht.seiteId, seiteId)));
  return istAnsicht(z?.a) ? z.a : null;
}

export async function ansichtMerken(userId: string, seiteId: number, ansicht: Ansicht) {
  await db
    .insert(seitenAnsicht)
    .values({ userId, seiteId, ansicht })
    .onConflictDoUpdate({ target: [seitenAnsicht.userId, seitenAnsicht.seiteId], set: { ansicht, geaendertAm: sql`now()` } });
}
