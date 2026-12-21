import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { tageslimitFuer } from "@/lib/einstellungen";
import type { Datenschutz, KontoDetail, Konten, KontoZeile } from "./vertrag";
import { ALTERSGRUPPEN, KONTO_ROLLEN, KONTO_STATUS, SCHULFORMEN, SORTIERUNGEN } from "./vertrag";

/**
 * Lese-Routen des HQ, Teil 2: Konten und Datenschutz (docs/hq-schnittstelle.md).
 *
 * Datenschutz (nie brechen):
 * - Nur Basisdaten: ID, öffentliche Nummer, Benutzername, Rolle, Altersgruppe, Status, Schule, Plan, Zeitpunkte.
 *   Keine Mail-Adresse, kein Vor- oder Nachname, keine Eltern-Mail, keine Lerninhalte, Tutor-Chats oder Uploads.
 * - Altersgruppe: `ab14` nur, wenn die Person „mindestens 14“ bestätigt hat (user.mind14 = true). Lehrkräfte sind `ab18`.
 *   Alles andere (auch „noch nicht gefragt“) gilt vorsichtshalber als `u14`.
 * - `nutzung` (nur Zahlen) gibt es nie für `u14`: dann immer null.
 * - Plattform-Admins und Demo-Konten tauchen nicht auf (HQ-Konten und Prepped-Admin-Konten sind getrennt).
 */

export const PRO_SEITE = 50;
const WIEN = "Europe/Vienna";

const zahl = (w: unknown) => Number(w ?? 0) || 0;
const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);

/** Schulform für das HQ aus Schultyp, Schulart und Name */
const SCHULFORM_CASE = `(case
  when s.schultyp ilike '%htl%' or s.schulart ilike '%technische%' or s.name ilike '%htl%' then 'HTL'
  when s.schultyp ilike '%hak%' or s.schulart ilike '%handelsakademie%' or s.name ilike '%hak %' or s.name ilike '%handelsakademie%' then 'HAK'
  when s.schultyp ilike '%ahs%' or s.schulart ilike '%allgemeinbildende h%' then 'AHS'
  else 'ohne' end)`;
export const SCHULFORM_SQL = sql.raw(SCHULFORM_CASE);

type KontoRoh = {
  id: string; nummer: number; benutzername: string; rolle: string; alter: string; status: string;
  schule_id: number | null; schule_name: string | null; schule_form: string | null;
  plan: string; seit: Date; zuletzt: Date | null;
};

const BASIS = sql.raw(`
  select u.id, u.nummer, coalesce(u.username, '') as benutzername,
    case when u.role = 'lehrkraft' then 'lehrkraft'
         when exists (select 1 from schul_mitglied sm where sm.user_id = u.id and sm.rolle = 'schul_admin') then 'schul_admin'
         else 'schueler' end as rolle,
    case when u.role = 'lehrkraft' then 'ab18' when u.mind14 is true then 'ab14' else 'u14' end as alter,
    case when coalesce(u.banned, false) then 'gesperrt' else 'aktiv' end as status,
    s.id as schule_id, s.name as schule_name, ${SCHULFORM_CASE} as schule_form,
    coalesce((select p.schluessel from plan_zuweisung z join plan p on p.id = z.plan_id
              where z.ziel_art = 'person' and z.ziel_id = u.id and z.von <= now() and (z.bis is null or z.bis > now())
              order by p.rang desc limit 1), 'gratis') as plan,
    u.created_at as seit,
    greatest(u.last_login_at, (select max(se.updated_at) from session se where se.user_id = u.id)) as zuletzt
  from "user" u left join schule s on s.id = u.haupt_schule_id
  where u.demo_welt is null and u.role <> 'admin'`);

const zeile = (r: KontoRoh): KontoZeile => ({
  id: r.id,
  nummer: `#${r.nummer}`,
  benutzername: r.benutzername.slice(0, 60),
  rolle: r.rolle as KontoZeile["rolle"],
  altersgruppe: r.alter as KontoZeile["altersgruppe"],
  status: r.status as KontoZeile["status"],
  schule: r.schule_id ? { id: String(r.schule_id), name: (r.schule_name ?? "").slice(0, 120), form: (r.schule_form ?? "ohne") as NonNullable<KontoZeile["schule"]>["form"] } : null,
  plan: r.plan.slice(0, 30),
  seit: new Date(r.seit).toISOString(),
  zuletztAktiv: iso(r.zuletzt),
});

export type KontenFilter = { suche?: string; rolle?: string; alter?: string; status?: string; schulform?: string; sortierung?: string; seite?: number };

export async function kontenLesen(f: KontenFilter): Promise<Konten> {
  const bed: SQL[] = [];
  const such = (f.suche ?? "").trim().slice(0, 60);
  if (such) {
    const nr = /^#?(\d{1,9})$/.exec(such);
    const muster = `%${such.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    bed.push(nr ? sql`(k.nummer = ${Number(nr[1])} or k.benutzername ilike ${muster} or k.schule_name ilike ${muster})` : sql`(k.benutzername ilike ${muster} or k.schule_name ilike ${muster})`);
  }
  if (f.rolle && (KONTO_ROLLEN as readonly string[]).includes(f.rolle)) bed.push(sql`k.rolle = ${f.rolle}`);
  if (f.alter && (ALTERSGRUPPEN as readonly string[]).includes(f.alter)) bed.push(sql`k."alter" = ${f.alter}`);
  if (f.status && (KONTO_STATUS as readonly string[]).includes(f.status)) bed.push(sql`k.status = ${f.status}`);
  if (f.schulform && (SCHULFORMEN as readonly string[]).includes(f.schulform)) bed.push(sql`k.schule_form = ${f.schulform}`);
  const wo = bed.length ? sql`where ${sql.join(bed, sql` and `)}` : sql``;
  const sortierung = (SORTIERUNGEN as readonly string[]).includes(f.sortierung ?? "") ? f.sortierung : "zuletzt";
  const ordnung = sortierung === "neu" ? sql`k.seit desc` : sortierung === "name" ? sql`lower(k.benutzername) asc` : sql`k.zuletzt desc nulls last, k.seit desc`;
  const seite = Math.max(1, Math.floor(f.seite ?? 1) || 1);

  return alsSystem(async () => {
    const r = await db.execute<KontoRoh & { gesamt: string }>(sql`
      with k as (${BASIS}) select k.*, count(*) over ()::text as gesamt from k ${wo} order by ${ordnung}, k.id limit ${PRO_SEITE} offset ${(seite - 1) * PRO_SEITE}`);
    let gesamt = zahl(r.rows[0]?.gesamt);
    if (!r.rows[0] && seite > 1) {
      const c = await db.execute<{ n: string }>(sql`with k as (${BASIS}) select count(*)::text as n from k ${wo}`);
      gesamt = zahl(c.rows[0]?.n);
    }
    return { gesamt, seite, proSeite: PRO_SEITE, konten: r.rows.map(zeile) };
  });
}

/** Ein Konto mit Nutzung (nur Zahlen, nie unter 14). null = gibt es nicht (oder ist ein Admin-/Demo-Konto). */
export async function kontoLesen(id: string): Promise<KontoDetail | null> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  return alsSystem(async () => {
    const r = await db.execute<KontoRoh>(sql`with k as (${BASIS}) select * from k where k.id = ${id}`);
    const roh = r.rows[0];
    if (!roh) return null;
    const basis = zeile(roh);
    const einsicht = await db.execute<{ n: string }>(sql`select count(*)::text as n from hq_einsicht where konto_id = ${id} and beendet_am is null and bis > now()`);
    const detail: KontoDetail = { ...basis, nutzung: null, notfallEinsichtAktiv: zahl(einsicht.rows[0]?.n) > 0 };
    // Unter 14 (oder „mindestens 14“ nicht bestätigt): keine Nutzungszahlen, nicht einmal berechnen
    if (basis.altersgruppe === "u14") return detail;
    const n = await db.execute<{ lernseiten: string; uebungen: string; uploads: string; woche: string; heute: string }>(sql`
      select (select count(*) from stoff_seite where erstellt_von = ${id})::text as lernseiten,
             (select count(*) from uebungs_versuch where user_id = ${id})::text as uebungen,
             (select count(*) from mitschrift where user_id = ${id})::text as uploads,
             (select count(*) from tutor_frage where user_id = ${id} and tag >= (now() at time zone ${sql.raw(`'${WIEN}'`)})::date - 6)::text as woche,
             (select count(*) from tutor_frage where user_id = ${id} and tag = (now() at time zone ${sql.raw(`'${WIEN}'`)})::date)::text as heute`);
    const z = n.rows[0];
    detail.nutzung = {
      lernseiten: zahl(z?.lernseiten),
      uebungen: zahl(z?.uebungen),
      uploads: zahl(z?.uploads),
      tutorAnfragenWoche: zahl(z?.woche),
      tutorLimitTag: Math.max(0, Math.round(await tageslimitFuer(id))),
      tutorHeute: zahl(z?.heute),
    };
    return detail;
  });
}

/**
 * Datenschutz-Anfragen: Prepped führt dafür (noch) keine eigene Liste, Anfragen kommen per Mail an das Team und werden dort
 * bearbeitet. Darum immer eine leere Liste – ehrlich leer statt erfunden. Sobald es in Prepped eine Anfragen-Tabelle gibt,
 * kommt sie hier hinein (Form: datenschutzSchema).
 */
export async function datenschutzAnfragen(): Promise<Datenschutz> {
  return { anfragen: [] };
}
