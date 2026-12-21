import "server-only";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { hqEinsicht } from "@/lib/db/schema";

/** Läuft für dieses Konto gerade eine Notfall-Einsicht aus dem HQ? Gilt nur bis `bis`, auch ohne „beenden“ (docs/hq-schnittstelle.md). */
export async function einsichtAktiv(kontoId: string): Promise<{ id: number; grund: string; bis: Date } | null> {
  const [z] = await db
    .select({ id: hqEinsicht.id, grund: hqEinsicht.grund, bis: hqEinsicht.bis })
    .from(hqEinsicht)
    .where(and(eq(hqEinsicht.kontoId, kontoId), isNull(hqEinsicht.beendetAm), gt(hqEinsicht.bis, new Date())))
    .orderBy(desc(hqEinsicht.bis))
    .limit(1);
  return z ?? null;
}
