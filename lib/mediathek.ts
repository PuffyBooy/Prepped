import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material, stoffSeite, user } from "@/lib/db/schema";
import { doppelteDateien } from "@/lib/material";
import type { AktuellerNutzer } from "@/lib/session";
import { verkleinernErsparnis } from "@/lib/verkleinern";

/**
 * Mediathek (/unterricht/material): wie viel Platz das Material braucht (pro Fach, pro Person), wo es verwendet wird,
 * und welche Dateien doppelt da sind. Lehrkräfte sehen ihr eigenes Material, der Admin alles.
 * Geteilte Dateien (dieselbe Datei in mehreren Themen) zählen beim Platz nur einmal.
 */

const eigenes = (ich: AktuellerNutzer) => (ich.rolle === "admin" ? undefined : eq(material.besitzerId, ich.id));

export async function mediathekPlatz(ich: AktuellerNutzer) {
  const basis = and(ne(material.datei, ""), eigenes(ich));
  // je Datei einmal (auch wenn mehrere Einträge sie nutzen)
  const [gesamt] = await db
    .select({ bytes: sql<number>`coalesce(sum(g), 0)::bigint`, dateien: sql<number>`count(*)::int` })
    .from(db.selectDistinct({ d: material.datei, g: sql<number>`${material.groesse}`.as("g") }).from(material).where(basis).as("x"));
  // pro Fach: je Fach und Datei einmal
  const fach = sql<string>`coalesce(nullif(split_part(${material.themaId}, '/', 1), ''), '')`;
  const proFach = await db
    .select({ fach: sql<string>`f`, bytes: sql<number>`sum(g)::bigint`, dateien: sql<number>`count(*)::int` })
    .from(db.selectDistinct({ f: fach.as("f"), d: material.datei, g: sql<number>`${material.groesse}`.as("g") }).from(material).where(basis).as("x"))
    .groupBy(sql`f`)
    .orderBy(sql`sum(g) desc`);
  const proPerson =
    ich.rolle === "admin"
      ? await db
          .select({ name: sql<string>`coalesce(n, '(gelöscht)')`, bytes: sql<number>`sum(g)::bigint`, dateien: sql<number>`count(*)::int` })
          .from(
            db
              .selectDistinct({ n: sql<string>`${user.username}`.as("n"), d: material.datei, g: sql<number>`${material.groesse}`.as("g") })
              .from(material)
              .leftJoin(user, eq(user.id, material.besitzerId))
              .where(basis)
              .as("x"),
          )
          .groupBy(sql`n`)
          .orderBy(sql`sum(g) desc`)
          .limit(20)
      : [];
  const doppelt = await doppelteDateien(ich);
  const ersparnis = await verkleinernErsparnis(ich.rolle === "admin" ? undefined : ich.id);
  const [wartend] = await db
    .select({ n: sql<number>`count(distinct ${material.datei})::int` })
    .from(material)
    .where(and(basis, inArray(material.verkleinernStatus, ["wartet", "laeuft"])));
  return {
    bytes: Number(gesamt?.bytes ?? 0),
    dateien: gesamt?.dateien ?? 0,
    proFach: proFach.map((z) => ({ fach: z.fach, bytes: Number(z.bytes), dateien: z.dateien })),
    proPerson: proPerson.map((z) => ({ name: z.name, bytes: Number(z.bytes), dateien: z.dateien })),
    doppelt,
    doppeltSparen: doppelt.reduce((s, g) => s + g.sparen, 0),
    gespart: ersparnis.gespart,
    verkleinert: ersparnis.dateien,
    verkleinernWartet: wartend?.n ?? 0,
  };
}

/** Auf wie vielen Lernseiten kommt jedes Material vor? (Bausteine mit materialId, auch in Layout-Blöcken) */
export async function materialVerwendung(ids: number[]): Promise<Map<number, number>> {
  if (!ids.length) return new Map();
  const z = await db.execute<{ id: number; n: number }>(sql`
    select (v #>> '{}')::int as id, count(distinct s.id)::int as n
    from ${stoffSeite} s, jsonb_path_query(case when jsonb_typeof(s.bloecke) = 'array' then s.bloecke else '[]'::jsonb end, 'strict $.**.materialId') v
    where (v #>> '{}') ~ '^[0-9]+$' and (v #>> '{}')::int = any(${sql.raw(`ARRAY[${ids.map((i) => Math.trunc(i)).join(",")}]::int[]`)})
    group by 1`);
  return new Map(z.rows.map((r) => [Number(r.id), Number(r.n)]));
}
