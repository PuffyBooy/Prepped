import "server-only";
/**
 * „Erste Schritte“ auf Heute (Schüler:innen, components/ErsteSchritte.tsx): welche der vier Schritte schon erledigt sind.
 *   klasse   – in einer Klasse oder Gruppe mit Lehrkraft (lib/kurse.ts hatLehrkraft). Eine reine Lerngruppe ohne
 *              Lehrkraft zählt nicht: dort gibt es keine Prüfungen und Abgaben der Schule.
 *   foto     – eine Mitschrift hochgeladen oder eigenen Stoff (Schüler-Upload) angelegt
 *   uebung   – mindestens ein Übungsset gebaut
 *   pruefung – eine Prüfung eingetragen oder eine kommende Prüfung (z. B. von der Klasse) in Sicht
 * Ausgeblendet: „erste-schritte“ in user.hinweise_gesehen (oder „*“ wie bei den Seiten-Touren älterer Accounts).
 */
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { hatLehrkraft } from "@/lib/kurse";

export const ERSTE_SCHRITTE_ID = "erste-schritte";

export type ErsteSchritteStand = { klasse: boolean; foto: boolean; uebung: boolean; pruefung: boolean; ausgeblendet: boolean };

export async function ersteSchritteStand(userId: string, { sets, kommendePruefungen }: { sets: number; kommendePruefungen: number }): Promise<ErsteSchritteStand> {
  const [klasse, [z]] = await Promise.all([
    hatLehrkraft(userId),
    db
      .select({
        hinweise: user.hinweiseGesehen,
        foto: sql<boolean>`(exists (select 1 from mitschrift m where m.user_id = ${userId}) or exists (select 1 from material x where x.besitzer_id = ${userId}))`,
        eigene: sql<boolean>`exists (select 1 from pruefung p where p.nur_fuer = ${userId})`,
      })
      .from(user)
      .where(eq(user.id, userId)),
  ]);
  return {
    klasse,
    foto: Boolean(z?.foto),
    uebung: sets > 0,
    pruefung: Boolean(z?.eigene) || kommendePruefungen > 0,
    ausgeblendet: !z || z.hinweise.includes("*") || z.hinweise.includes(ERSTE_SCHRITTE_ID),
  };
}
