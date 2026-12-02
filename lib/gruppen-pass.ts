import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { schalterAn } from "@/lib/schalter";

/**
 * Etappe 5 (Schalter „einladungslinks“): Gruppen-Pass. Hat eine Gruppe (klasse.art = "gruppe") mindestens
 * „ab“ Mitglieder mit bestätigter E-Mail, gilt für alle ihre Mitglieder zusätzlich der Plan „gruppen_pass“
 * (Plus-Funktionen, Zeile aus drizzle/0052_etappe5.sql). Eingebaut in lib/plaene.ts planVon (der höhere Rang gewinnt).
 * „ab“ stellt der Admin unter Admin → Pläne → Gruppen-Pass ein (Vorgabe 10).
 */

const AB_SCHLUESSEL = "gruppen_pass_ab";
export const GRUPPEN_PASS_VORGABE = 10;
export const GRUPPEN_PASS_MIN = 2;
export const GRUPPEN_PASS_MAX = 500;

export async function gruppenPassAbLesen(): Promise<number> {
  const n = Number.parseInt((await lesen(AB_SCHLUESSEL)) ?? "", 10);
  return Number.isFinite(n) && n >= GRUPPEN_PASS_MIN && n <= GRUPPEN_PASS_MAX ? n : GRUPPEN_PASS_VORGABE;
}

export async function gruppenPassAbSpeichern(n: number) {
  await schreiben(AB_SCHLUESSEL, String(Math.min(GRUPPEN_PASS_MAX, Math.max(GRUPPEN_PASS_MIN, Math.round(n)))));
}

/** pro Anfrage nur einmal aus der Datenbank */
const abProAnfrage = cache(gruppenPassAbLesen);

/** Mitglieder mit bestätigter E-Mail in einer Gruppe */
export async function bestaetigteMitglieder(klasseId: number): Promise<number> {
  const r = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from klassen_mitglied m join "user" u on u.id = m.user_id
    where m.klasse_id = ${klasseId} and u.email_verified and not coalesce(u.banned, false)`);
  return Number(r.rows[0]?.n ?? 0);
}

export type GruppenPassStand = { ab: number; mitglieder: number; aktiv: boolean; fehlen: number };

/** Stand einer Gruppe (für den Hinweis in der Gruppe). null = keine Gruppe (Klassen haben keinen Pass). */
export async function gruppenPassStand(klasseId: number): Promise<GruppenPassStand | null> {
  const [g] = await db.select({ art: klasse.art }).from(klasse).where(eq(klasse.id, klasseId));
  if (g?.art !== "gruppe") return null;
  const [ab, mitglieder] = await Promise.all([abProAnfrage(), bestaetigteMitglieder(klasseId)]);
  return { ab, mitglieder, aktiv: mitglieder >= ab, fehlen: Math.max(0, ab - mitglieder) };
}

/**
 * Hat diese Person gerade einen Gruppen-Pass? Liefert die Gruppe mit den meisten bestätigten Mitgliedern, die die Schwelle
 * erreicht – oder null (Schalter für die Person aus, keine solche Gruppe). Pro Anfrage gemerkt (planVon wird oft gerufen).
 */
export const gruppenPassVon = cache(async (userId: string, rolle: string): Promise<{ klasseId: number; name: string } | null> => {
  if (!(await schalterAn("einladungslinks", { id: userId, rolle }))) return null;
  const ab = await abProAnfrage();
  const r = await db.execute<{ id: number; name: string; n: number }>(sql`
    select k.id, k.name, count(u.id)::int as n
    from klassen_mitglied ich
    join klasse k on k.id = ich.klasse_id and k.art = 'gruppe'
    join klassen_mitglied m on m.klasse_id = k.id
    join "user" u on u.id = m.user_id and u.email_verified and not coalesce(u.banned, false)
    where ich.user_id = ${userId}
    group by k.id, k.name
    having count(u.id) >= ${ab}
    order by n desc, k.id
    limit 1`);
  const z = r.rows[0];
  return z ? { klasseId: Number(z.id), name: z.name } : null;
});

/** Wie viele Gruppen haben den Pass gerade? (Admin) */
export async function gruppenMitPass(): Promise<number> {
  const ab = await gruppenPassAbLesen();
  const r = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from (
      select k.id from klasse k
      join klassen_mitglied m on m.klasse_id = k.id
      join "user" u on u.id = m.user_id and u.email_verified and not coalesce(u.banned, false)
      where k.art = 'gruppe'
      group by k.id having count(u.id) >= ${ab}) x`);
  return Number(r.rows[0]?.n ?? 0);
}
