import "server-only";
import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";

/**
 * Etappe 8: Admin-Listen nach Schule filtern (components/SchulFilter.tsx). Eine Person gehört zu einer Schule, wenn es
 * ihre Hauptschule ist (user.haupt_schule_id) oder sie dort Mitglied ist (schul_mitglied, auch unbestätigt).
 * ?schule=<id> = diese Schule, ?schule=ohne = Personen ohne jede Schule.
 */

export type SchulWahlWert = number | "ohne" | null;
export type SchulOption = { id: number; name: string; ort: string; kurzId: string; anzahl: number };

/** ?schule= lesen */
export function schulFilterLesen(roh: string | undefined): SchulWahlWert {
  if (roh === "ohne") return "ohne";
  return roh && /^[1-9]\d{0,9}$/.test(roh) && Number(roh) <= 2_147_483_647 ? Number(roh) : null;
}

/** Bedingung „Person (Spalte mit user.id) gehört zur gewählten Schule“; null-Filter → undefined (alles) */
export function personInSchule(userId: AnyPgColumn | SQL, wahl: SchulWahlWert): SQL | undefined {
  if (wahl === null) return undefined;
  if (wahl === "ohne") {
    return sql`(not exists (select 1 from "user" su where su.id = ${userId} and su.haupt_schule_id is not null)
      and not exists (select 1 from schul_mitglied sm where sm.user_id = ${userId}))`;
  }
  return sql`(exists (select 1 from "user" su where su.id = ${userId} and su.haupt_schule_id = ${wahl})
    or exists (select 1 from schul_mitglied sm where sm.user_id = ${userId} and sm.schule_id = ${wahl}))`;
}

/** Name der Schule einer Person (Hauptschule, sonst die erste Mitgliedschaft) – zum Anzeigen und Sortieren */
export function schulNameSql(userId: AnyPgColumn | SQL): SQL<string | null> {
  return sql<string | null>`coalesce(
    (select s.name from "user" su join schule s on s.id = su.haupt_schule_id where su.id = ${userId}),
    (select s.name from schul_mitglied sm join schule s on s.id = sm.schule_id where sm.user_id = ${userId} order by s.name limit 1))`;
}

/** Schulen, zu denen mindestens eine (echte) Person gehört – die Auswahl im Filter, mit Anzahl */
export async function schulenMitPersonen(): Promise<SchulOption[]> {
  const r = await db.execute<{ id: number; name: string; ort: string; kurz_id: string; anzahl: number }>(sql`
    select s.id, s.name, s.ort, s.kurz_id, count(distinct x.user_id)::int as anzahl
    from schule s
    join (
      select u.haupt_schule_id as schule_id, u.id as user_id from "user" u where u.haupt_schule_id is not null and u.demo_welt is null
      union
      select sm.schule_id, sm.user_id from schul_mitglied sm join "user" u on u.id = sm.user_id where u.demo_welt is null
    ) x on x.schule_id = s.id
    group by s.id
    order by s.name`);
  return r.rows.map((z) => ({ id: z.id, name: z.name, ort: z.ort ?? "", kurzId: z.kurz_id, anzahl: Number(z.anzahl) }));
}

/** Schulen je Person (Hauptschule + Mitgliedschaften) für Listen, die im Speicher gefiltert werden */
export async function schulenJePerson(ids: string[]): Promise<Map<string, number[]>> {
  const aus = new Map<string, number[]>();
  if (!ids.length) return aus;
  const r = await db.execute<{ user_id: string; schule_id: number }>(sql`
    select id as user_id, haupt_schule_id as schule_id from "user" where haupt_schule_id is not null and id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})
    union
    select user_id, schule_id from schul_mitglied where user_id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})`);
  for (const z of r.rows) aus.set(z.user_id, [...(aus.get(z.user_id) ?? []), Number(z.schule_id)]);
  return aus;
}
