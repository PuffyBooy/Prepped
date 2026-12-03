import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";

/**
 * Etappe 8: Doppel-Konten zusammenführen (nur Admin, app/admin/nutzer/[id]). Konto B wird in Konto A aufgelöst:
 *
 *   1. In EINER Transaktion: jede Spalte, die per Fremdschlüssel auf user.id zeigt, wird von B auf A umgehängt. Welche
 *      Spalten das sind, steht nicht hier im Code, sondern kommt aus pg_constraint – neue Tabellen sind damit von selbst dabei.
 *   2. Je Tabelle ein SAVEPOINT. Geht das Umhängen wegen einer Eindeutigkeit schief (beide in derselben Klasse, beide
 *      haben eine Tutor-Freischaltung …), wird Zeile für Zeile umgehängt; eine Zeile von B, die nicht passt, wird gelöscht –
 *      A hat dann ja schon so eine. (Was an dieser Zeile per ON DELETE CASCADE hängt, geht mit.)
 *   3. Sitzungen, Anmeldewege (account) und Passkeys von B gehören danach A – wer sich bisher als B per Google/Microsoft
 *      oder Passkey angemeldet hat, landet in A. Ausnahmen: Hat A schon ein Passwort, wird das Passwort von B gelöscht
 *      (sonst wäre unklar, welches gilt); die Zwei-Faktor-Einstellung von B wird immer gelöscht (gehört zum Passwort von B).
 *   4. Der Benutzername von B bleibt 90 Tage für A reserviert (benutzername_verlauf), dann wird B gelöscht.
 *
 * Nicht rückgängig zu machen. Profilfelder (Name, Mail, Nummer, Rolle) von A bleiben, die von B fallen weg.
 * Läuft als System (ohne Row-Level-Security), weil es Zeilen vieler Personen-Tabellen umhängt; die Aufrufer prüfen vorher,
 * dass der Admin es auslöst.
 */

export type FkSpalte = { tabelle: string; spalte: string };
export type Umgehaengt = { tabelle: string; spalte: string; umgehaengt: number; geloescht: number };
export type ZusammenfuehrenBericht = { tabellen: Umgehaengt[]; umgehaengt: number; geloescht: number };

/** Fehler, bei denen eine einzelne Zeile von B nicht zu A passt (doppelt, Prüfregel) – die Zeile fällt dann weg */
const PASST_NICHT = new Set(["23505", "23514", "23P01"]);

function fehlerCode(e: unknown): string | undefined {
  let x: unknown = e;
  for (let i = 0; i < 4 && x && typeof x === "object"; i++) {
    const c = (x as { code?: unknown }).code;
    if (typeof c === "string") return c;
    x = (x as { cause?: unknown }).cause;
  }
  return undefined;
}

/** Bezeichner sicher in SQL ("tabelle"."spalte") */
const name = (t: string) => `"${t.replace(/"/g, '""')}"`;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Alle Spalten (einspaltige Fremdschlüssel), die auf "user"(id) zeigen – aus dem Katalog der Datenbank */
export async function fremdschluesselAufNutzer(t: Pick<Tx, "execute"> = db): Promise<FkSpalte[]> {
  const r = await t.execute<{ schema: string; tabelle: string; spalte: string }>(sql`
    select n.nspname as schema, cl.relname as tabelle, a.attname as spalte
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    join pg_namespace n on n.oid = cl.relnamespace
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_attribute z on z.attrelid = c.confrelid and z.attnum = c.confkey[1]
    where c.contype = 'f' and c.confrelid = 'public."user"'::regclass and cardinality(c.conkey) = 1 and z.attname = 'id'
    order by cl.relname, a.attname`);
  return r.rows.filter((z) => z.schema === "public").map((z) => ({ tabelle: z.tabelle, spalte: z.spalte }));
}

/** Konto `aufloesen` (B) in Konto `behalten` (A) aufgehen lassen. Wirft bei Fehlern; dann bleibt alles, wie es war. */
export async function kontenZusammenfuehren(behalten: string, aufloesen: string): Promise<ZusammenfuehrenBericht> {
  if (!behalten || !aufloesen || behalten === aufloesen) throw new Error("Zwei verschiedene Konten nötig.");
  return alsSystem(() =>
    db.transaction(async (tx) => {
      // beide Zeilen sperren, damit sich nichts dazwischen ändert
      const da = await tx.execute<{ id: string; username: string | null }>(sql`select id, username from "user" where id in (${behalten}, ${aufloesen}) for update`);
      if (da.rows.length !== 2) throw new Error("Eines der Konten gibt es nicht (mehr).");
      const altName = da.rows.find((z) => z.id === aufloesen)?.username ?? null;

      // Sonderfälle vorab (siehe oben): Passwort von B nur, wenn A keins hat; Zwei-Faktor von B nie
      await tx.execute(sql`delete from "account" where user_id = ${aufloesen} and provider_id = 'credential'
        and exists (select 1 from "account" where user_id = ${behalten} and provider_id = 'credential')`);
      await tx.execute(sql`delete from "two_factor" where user_id = ${aufloesen}`);

      const tabellen: Umgehaengt[] = [];
      for (const { tabelle, spalte } of await fremdschluesselAufNutzer(tx)) {
        const t = sql.raw(name(tabelle));
        const s = sql.raw(name(spalte));
        await tx.execute(sql`savepoint zf_tabelle`);
        let umgehaengt = 0;
        let geloescht = 0;
        try {
          const r = await tx.execute(sql`update ${t} set ${s} = ${behalten} where ${s} = ${aufloesen}`);
          umgehaengt = r.rowCount ?? 0;
          await tx.execute(sql`release savepoint zf_tabelle`);
        } catch (e) {
          if (!PASST_NICHT.has(fehlerCode(e) ?? "")) throw e;
          await tx.execute(sql`rollback to savepoint zf_tabelle`);
          await tx.execute(sql`release savepoint zf_tabelle`);
          // Zeile für Zeile: was passt, wird umgehängt, der Rest (Doppeltes von B) gelöscht
          const zeilen = await tx.execute<{ z: string }>(sql`select ctid::text as z from ${t} where ${s} = ${aufloesen}`);
          for (const { z } of zeilen.rows) {
            await tx.execute(sql`savepoint zf_zeile`);
            try {
              await tx.execute(sql`update ${t} set ${s} = ${behalten} where ctid = ${z}::tid`);
              await tx.execute(sql`release savepoint zf_zeile`);
              umgehaengt++;
            } catch (e2) {
              if (!PASST_NICHT.has(fehlerCode(e2) ?? "")) throw e2;
              await tx.execute(sql`rollback to savepoint zf_zeile`);
              await tx.execute(sql`release savepoint zf_zeile`);
              await tx.execute(sql`delete from ${t} where ctid = ${z}::tid`);
              geloescht++;
            }
          }
        }
        if (umgehaengt || geloescht) tabellen.push({ tabelle, spalte, umgehaengt, geloescht });
      }
      // „A hat A eingeladen“ ergibt keinen Sinn
      await tx.execute(sql`update "user" set eingeladen_von = null where id = ${behalten} and eingeladen_von = ${behalten}`);
      // Etappe 9: ebenso die Bewertung dieser Einladung (lib/einladen-programm.ts)
      await tx.execute(sql`delete from "einladung_wertung" where eingeladener_id = ${behalten} and einlader_id = ${behalten}`);

      // Benutzername von B: 90 Tage für A reserviert (wie beim Umbenennen)
      if (altName) {
        await tx.execute(sql`insert into "benutzername_verlauf" (user_id, name, schluessel, reserviert_bis)
          values (${behalten}, ${altName}, ${altName.toLowerCase().replace(/[._-]/g, "")}, now() + interval '90 days')`);
      }
      await tx.execute(sql`delete from "user" where id = ${aufloesen}`);
      return {
        tabellen,
        umgehaengt: tabellen.reduce((n, x) => n + x.umgehaengt, 0),
        geloescht: tabellen.reduce((n, x) => n + x.geloescht, 0),
      };
    }),
  );
}
