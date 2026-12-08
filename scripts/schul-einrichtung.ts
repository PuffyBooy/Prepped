/**
 * Schul-Installation einrichten (nach den Migrationen, aus scripts/migrate.ts). Nur mit SCHUL_INSTALLATION=<slug> in
 * der .env (z. B. sacre-coeur), sonst passiert nichts. Läuft bei jedem Deploy und darf das auch:
 * es fasst nur an, was noch keiner Schule zugeordnet ist.
 *
 * 1. Schule mit diesem Slug anlegen, falls es sie noch nicht gibt (offiziell, damit Logo und Farbe sichtbar sind).
 *    Name aus SCHUL_NAME (Standard „Sacré Coeur“), Subdomain aus SCHUL_SUBDOMAIN (Standard: erster Teil der
 *    Adresse aus BETTER_AUTH_URL, z. B. sacrecoeur.prepped.at → sacrecoeur; beim Testsystem test-… keine).
 *    Gibt es sie schon, bleibt sie, wie sie ist (der Admin darf sie ändern).
 * 2. Alle echten Personen (keine Demo) ohne jede Schule werden Mitglied – bestätigt vom Admin.
 *    Rolle: lehrkraft → lehrkraft, admin → schul_admin, sonst schueler. Haupt-Schule setzen, wo keine ist.
 * 3. Klassen (art = klasse) und Kurse ohne Schule kommen zu dieser Schule (Gruppen bleiben, wie sie sind).
 * 4. Hat die Schule noch nie einen Plan bekommen: Schul-Plan („schule“) ohne Ende.
 */
import type { Pool } from "pg";

/** Slug wie lib/schul-installation.ts: klein, nur a-z 0-9 - (sonst null = keine Schul-Installation) */
export function schulSlug(roh = process.env.SCHUL_INSTALLATION): string | null {
  const slug = (roh ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{1,120}$/.test(slug) ? slug : null;
}

/** Subdomain: SCHUL_SUBDOMAIN, sonst erster Teil der Adresse (nur wenn sie mehr als zwei Teile hat, nicht test…) */
export function schulSubdomain(env: NodeJS.ProcessEnv = process.env): string | null {
  const fest = (env.SCHUL_SUBDOMAIN ?? "").trim().toLowerCase();
  if (fest) return /^[a-z0-9-]{1,63}$/.test(fest) ? fest : null;
  try {
    const teile = new URL(env.BETTER_AUTH_URL ?? "").hostname.split(".");
    if (teile.length < 3) return null;
    const erster = teile[0];
    return /^[a-z0-9-]{1,63}$/.test(erster) && !erster.startsWith("test") && erster !== "www" ? erster : null;
  } catch {
    return null;
  }
}

export type Einrichtung = { schuleId: number; neu: boolean; mitglieder: number; hauptSchule: number; klassen: number; kurse: number; plan: boolean };

export async function schuleEinrichten(pool: Pool, slug: string, env: NodeJS.ProcessEnv = process.env): Promise<Einrichtung> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    try {
      // 1. Schule
      let neu = false;
      let r = await c.query<{ id: number }>(`select id from schule where slug = $1`, [slug]);
      if (!r.rows.length) {
        let sub = schulSubdomain(env);
        if (sub) {
          const belegt = await c.query(`select 1 from schule where subdomain = $1`, [sub]);
          if (belegt.rowCount) sub = null;
        }
        const name = (env.SCHUL_NAME ?? "").trim() || "Sacré Coeur";
        r = await c.query<{ id: number }>(
          `insert into schule (slug, name, status, offiziell, subdomain) values ($1, $2, 'partner', true, $3) returning id`,
          [slug, name, sub],
        );
        neu = true;
      }
      const id = r.rows[0].id;

      // 2. Personen ohne Schule
      const mitglieder = await c.query(
        `insert into schul_mitglied (schule_id, user_id, rolle, bestaetigt_durch, bestaetigt_am)
         select $1, u.id, case u.role when 'lehrkraft' then 'lehrkraft' when 'admin' then 'schul_admin' else 'schueler' end, 'admin', now()
         from "user" u
         where u.demo_welt is null and not exists (select 1 from schul_mitglied m where m.user_id = u.id)
         on conflict do nothing`,
        [id],
      );
      const haupt = await c.query(
        `update "user" u set haupt_schule_id = $1
         where u.haupt_schule_id is null and u.demo_welt is null
           and exists (select 1 from schul_mitglied m where m.user_id = u.id and m.schule_id = $1)`,
        [id],
      );

      // 3. Klassen und Kurse ohne Schule
      const klassen = await c.query(`update klasse set schule_id = $1 where schule_id is null and art = 'klasse' and demo_welt is null`, [id]);
      const kurse = await c.query(`update kurs set schule_id = $1 where schule_id is null and demo_welt is null`, [id]);

      // 4. Schul-Plan, wenn die Schule noch nie einen hatte
      const plan = await c.query(
        `insert into plan_zuweisung (plan_id, ziel_art, ziel_id, grund, notiz)
         select p.id, 'schule', $1::text, 'manuell', 'Schul-Installation (scripts/schul-einrichtung.ts)'
         from plan p
         where p.schluessel = 'schule'
           and not exists (select 1 from plan_zuweisung z where z.ziel_art = 'schule' and z.ziel_id = $1::text)`,
        [String(id)],
      );

      await c.query("commit");
      return {
        schuleId: id,
        neu,
        mitglieder: mitglieder.rowCount ?? 0,
        hauptSchule: haupt.rowCount ?? 0,
        klassen: klassen.rowCount ?? 0,
        kurse: kurse.rowCount ?? 0,
        plan: (plan.rowCount ?? 0) > 0,
      };
    } catch (fehler) {
      await c.query("rollback");
      throw fehler;
    }
  } finally {
    c.release();
  }
}
