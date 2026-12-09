/**
 * Brücke für den Umzug von Sacré Coeur (alte Installation auf dem Zweig „sacre-coeur“) auf den Code von main.
 * Wird von scripts/migrate.ts VOR den normalen Migrationen aufgerufen – bei jedem Deploy.
 *
 * Das Problem: Die Datenbank von Sacré Coeur hat 0000–0041 wie main, danach aber ihre eigenen
 * „0042_stoff_bau_auto“ und „0043_stoff_bau_chat“ (gleicher Inhalt wie main 0044/0045, aber mit späterem Zeitstempel).
 * Main hat dazwischen 0042_tutor_werkzeuge und 0043_gruppen mit FRÜHEREM Zeitstempel. Drizzle führt nur Migrationen
 * aus, deren Zeitstempel („when“ im Journal) größer ist als der neueste in drizzle.__drizzle_migrations
 * (node_modules/drizzle-orm/pg-core/dialect.js, migrate()). Ohne Brücke würde es main 0042/0043 überspringen und bei
 * 0046 scheitern (Tabelle „schule“ fehlt).
 *
 * Die Brücke führt darum main 0042 und 0043 genau so aus wie Drizzle (gleiche Aufteilung, gleicher Hash) und trägt
 * sie ein. Danach macht Drizzle normal weiter: 0044/0045 bleiben übersprungen (sind ja schon da), ab 0046 läuft alles.
 *
 * Auf prepped.at und in frischen Datenbanken passiert nichts (es gibt dort keine Zeile mit den Zeitstempeln von
 * Sacré Coeur).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Pool, PoolClient } from "pg";

/** Zeitstempel der eigenen Migrationen von Sacré Coeur (Zweig sacre-coeur, drizzle/meta/_journal.json) */
export const SC_ZEITSTEMPEL = [1796153103842, 1796153158236];

/** Die zwei Migrationen von main, die auf Sacré Coeur fehlen – mit einer Prüfung, ob ihre Wirkung schon da ist */
const FEHLENDE: { tag: string; schonDa: string }[] = [
  {
    tag: "0042_tutor_werkzeuge",
    schonDa: `select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'tutor_nachricht' and column_name = 'teile') as da`,
  },
  { tag: "0043_gruppen", schonDa: `select to_regclass('public.schule') is not null as da` },
];

type Journal = { entries: { idx: number; tag: string; when: number }[] };

/** Datei lesen wie Drizzle (drizzle-orm/migrator.js): Hash über den ganzen Text, Teile an „--> statement-breakpoint“ */
export function migrationLesen(ordner: string, tag: string) {
  const journal = JSON.parse(fs.readFileSync(path.join(ordner, "meta/_journal.json"), "utf8")) as Journal;
  const eintrag = journal.entries.find((e) => e.tag === tag);
  if (!eintrag) throw new Error(`Migration ${tag} fehlt im Journal`);
  const text = fs.readFileSync(path.join(ordner, `${tag}.sql`)).toString();
  return {
    tag,
    when: eintrag.when,
    hash: crypto.createHash("sha256").update(text).digest("hex"),
    teile: text.split("--> statement-breakpoint"),
  };
}

async function tabelleDa(c: PoolClient, name: string): Promise<boolean> {
  const r = await c.query<{ da: boolean }>(`select to_regclass($1) is not null as da`, [name]);
  return r.rows[0].da;
}

/** Ist das die Datenbank der alten Sacré-Coeur-Installation? (eine ihrer eigenen Migrationen ist eingetragen) */
async function istAlteSacreCoeurDb(c: PoolClient): Promise<boolean> {
  if (!(await tabelleDa(c, "drizzle.__drizzle_migrations"))) return false;
  const r = await c.query(`select 1 from drizzle.__drizzle_migrations where created_at = any($1::bigint[]) limit 1`, [SC_ZEITSTEMPEL]);
  return r.rowCount! > 0;
}

/**
 * Führt die fehlenden Migrationen von main nach, falls nötig. Gibt zurück, was getan wurde (für Tests/Log).
 * Alles in einer Transaktion: scheitert etwas, bleibt die Datenbank wie vorher (und das Update bricht ab).
 */
export async function brueckeVorMigration(pool: Pool, ordner = "./drizzle"): Promise<string[]> {
  const c = await pool.connect();
  const getan: string[] = [];
  try {
    if (!(await istAlteSacreCoeurDb(c))) return getan;
    const offen: ReturnType<typeof migrationLesen>[] = [];
    const nurEintragen: ReturnType<typeof migrationLesen>[] = [];
    for (const f of FEHLENDE) {
      const m = migrationLesen(ordner, f.tag);
      const eingetragen = await c.query(`select 1 from drizzle.__drizzle_migrations where created_at = $1`, [m.when]);
      if (eingetragen.rowCount! > 0) continue;
      const wirkung = await c.query<{ da: boolean }>(f.schonDa);
      (wirkung.rows[0].da ? nurEintragen : offen).push(m);
    }
    if (!offen.length && !nurEintragen.length) return getan;

    console.log("Umzug Sacré Coeur: Datenbank der alten Installation erkannt – führe fehlende Migrationen von main nach …");
    await c.query("begin");
    try {
      for (const m of offen) {
        for (const teil of m.teile) await c.query(teil);
        await c.query(`insert into drizzle.__drizzle_migrations ("hash", "created_at") values ($1, $2)`, [m.hash, m.when]);
        console.log(`  ${m.tag}: ausgeführt und eingetragen.`);
        getan.push(`ausgefuehrt:${m.tag}`);
      }
      for (const m of nurEintragen) {
        await c.query(`insert into drizzle.__drizzle_migrations ("hash", "created_at") values ($1, $2)`, [m.hash, m.when]);
        console.log(`  ${m.tag}: war schon wirksam, nur eingetragen.`);
        getan.push(`eingetragen:${m.tag}`);
      }
      await c.query("commit");
    } catch (fehler) {
      await c.query("rollback");
      throw fehler;
    }
    console.log("Umzug Sacré Coeur: Brücke fertig, jetzt die normalen Migrationen.");
    return getan;
  } finally {
    c.release();
  }
}

/**
 * Vorab-Prüfung für 0054_konten (nur solange 0054 noch nicht gelaufen ist): Benutzernamen, die nach dem Vereinfachen
 * (klein, ohne . _ -) gleich sind. 0054 gibt den Schlüssel dann nur dem älteren Konto, das neuere bekommt keinen
 * (Login geht weiter, aber der Name ist nicht gegen Verwechsler geschützt). Nur eine Warnung im Log.
 */
export async function vorabPruefung(pool: Pool): Promise<number> {
  const c = await pool.connect();
  try {
    if (!(await tabelleDa(c, "public.user"))) return 0;
    const spalte = await c.query(
      `select 1 from information_schema.columns where table_schema = 'public' and table_name = 'user' and column_name = 'benutzername_schluessel'`,
    );
    if (spalte.rowCount! > 0) return 0;
    const r = await c.query<{ schluessel: string; namen: string[] }>(
      `select regexp_replace(lower(username), '[._-]', '', 'g') as schluessel, array_agg(username order by created_at, id) as namen
       from "user" where username is not null group by 1 having count(*) > 1`,
    );
    if (r.rows.length) {
      console.warn(`Warnung: ${r.rows.length} Benutzernamen sind nach dem Vereinfachen doppelt. Nur das ältere Konto bekommt den Schutz-Schlüssel (0054_konten):`);
      for (const z of r.rows.slice(0, 20)) console.warn(`  ${z.namen.join(" / ")}`);
    }
    return r.rows.length;
  } finally {
    c.release();
  }
}
