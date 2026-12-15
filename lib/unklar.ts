import "server-only";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { unklarMarkierung } from "@/lib/db/schema";
import { alsSystem } from "@/lib/db/rls";

/**
 * „Unklar?“ markieren (Schalter unklar_markieren): Schüler:innen markieren Bausteine einer Lernseite, die sie nicht
 * verstehen (components/bloecke/LernenInteraktiv.tsx → app/[fach]/[thema]/[bereich]/unklar-aktion.ts). Einmal pro
 * Person/Seite/Baustein, kein Text. Bearbeiter:innen sehen im Baukasten nur die Anzahl verschiedener Personen
 * (app/baukasten/[seite]/unklar-aktionen.ts) und setzen sie mit „Erledigt“ zurück.
 *
 * Tabelle unklar_markierung hat Row Level Security (nur die Person selbst): Eigenes läuft als die angemeldete Person,
 * Zählen und Zurücksetzen für Bearbeiter:innen nach der Rechteprüfung mit alsSystem() – immer mit async/await, sonst
 * läuft die Abfrage erst außerhalb von alsSystem und damit doch als Person.
 */

/** Welche Bausteine dieser Seite hat die Person schon markiert? */
export async function unklarMarkiert(userId: string, seiteId: number): Promise<string[]> {
  const zeilen = await db
    .select({ b: unklarMarkierung.blockId })
    .from(unklarMarkierung)
    .where(and(eq(unklarMarkierung.userId, userId), eq(unklarMarkierung.seiteId, seiteId)));
  return zeilen.map((z) => z.b);
}

/** Markieren (nochmal markieren ändert nichts) */
export async function unklarMarkieren(userId: string, seiteId: number, blockId: string) {
  await db.insert(unklarMarkierung).values({ userId, seiteId, blockId }).onConflictDoNothing();
}

/** Eigene Markierung zurücknehmen */
export async function unklarZuruecknehmen(userId: string, seiteId: number, blockId: string) {
  await db.delete(unklarMarkierung).where(and(eq(unklarMarkierung.userId, userId), eq(unklarMarkierung.seiteId, seiteId), eq(unklarMarkierung.blockId, blockId)));
}

/** Für Bearbeiter:innen (Rechte vorher prüfen!): Anzahl verschiedener Personen je Baustein, ohne Namen */
export async function unklarZaehlen(seiteId: number): Promise<Record<string, number>> {
  const zeilen = await alsSystem(async () =>
    await db
      .select({ b: unklarMarkierung.blockId, n: count() })
      .from(unklarMarkierung)
      .where(eq(unklarMarkierung.seiteId, seiteId))
      .groupBy(unklarMarkierung.blockId),
  );
  return Object.fromEntries(zeilen.map((z) => [z.b, Number(z.n)]));
}

/** Für Bearbeiter:innen (Rechte vorher prüfen!): „Erledigt“ – Zählung des Bausteins zurücksetzen */
export async function unklarErledigt(seiteId: number, blockId: string) {
  await alsSystem(async () => {
    await db.delete(unklarMarkierung).where(and(eq(unklarMarkierung.seiteId, seiteId), eq(unklarMarkierung.blockId, blockId)));
  });
}
