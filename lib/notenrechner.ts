import "server-only";
/**
 * Etappe 14: Notenrechner pro Person und Fach speichern (Tabelle notenrechner, RLS: nur die eigenen Zeilen).
 * Die Rechnung selbst: lib/notenrechner-rechnen.ts. Dort liegt auch der eigene Notenschlüssel des Fachs (für die Probeschularbeit).
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { notenrechner } from "@/lib/db/schema";
import { eintraegeLesen, gewichteLesen, type Gewichte, type NotenEintrag } from "@/lib/notenrechner-rechnen";
import { schluesselPruefen } from "@/lib/notenschluessel";

export type NotenStand = { eintraege: NotenEintrag[]; gewichte: Gewichte; ziel: number; schluessel: number[] | null };

export async function notenLesen(userId: string, fach: string): Promise<NotenStand> {
  const [z] = await db.select().from(notenrechner).where(and(eq(notenrechner.userId, userId), eq(notenrechner.fach, fach)));
  return {
    eintraege: eintraegeLesen(z?.eintraege),
    gewichte: gewichteLesen(z?.gewichte),
    ziel: z && z.ziel >= 1 && z.ziel <= 4 ? z.ziel : 2,
    schluessel: schluesselPruefen(z?.schluessel),
  };
}

/** Fächer, in denen die Person schon etwas eingetragen hat */
export async function notenFaecher(userId: string): Promise<string[]> {
  const z = await db.select({ fach: notenrechner.fach }).from(notenrechner).where(eq(notenrechner.userId, userId));
  return z.map((x) => x.fach);
}

export async function notenSpeichern(userId: string, fach: string, d: { eintraege: NotenEintrag[]; gewichte: Gewichte; ziel: number }) {
  await db
    .insert(notenrechner)
    .values({ userId, fach, eintraege: d.eintraege, gewichte: d.gewichte, ziel: d.ziel })
    .onConflictDoUpdate({ target: [notenrechner.userId, notenrechner.fach], set: { eintraege: d.eintraege, gewichte: d.gewichte, ziel: d.ziel, aktualisiertAm: new Date() } });
}

/** Eigener Notenschlüssel für ein Fach (null = wieder der Standard) */
export async function schluesselSpeichern(userId: string, fach: string, schluessel: number[] | null) {
  await db
    .insert(notenrechner)
    .values({ userId, fach, schluessel })
    .onConflictDoUpdate({ target: [notenrechner.userId, notenrechner.fach], set: { schluessel, aktualisiertAm: new Date() } });
}
