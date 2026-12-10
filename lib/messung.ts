import "server-only";
import fs from "node:fs/promises";
import os from "node:os";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { messwert } from "@/lib/db/schema";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { prozessRolle } from "@/lib/job-einstellungen";

/**
 * Überwachung: Der Server-Prozess sammelt Antwortzeiten (eigene Seiten und Anfragen an KI/ElevenLabs) im Speicher
 * (instrumentation-node.ts) und liefert sie alle 15 Sekunden mit dem Takt ab. Hier landen sie je Minute in der
 * Tabelle messwert; dazu einmal pro Minute Arbeitsspeicher, Platte und Last. Nach 2 Tagen werden Minuten zu
 * Stunden verdichtet, Stunden bleiben 60 Tage. Es werden keine Personen, IPs oder Inhalte gespeichert – nur Gruppen
 * wie „/admin/…“ und Zeiten.
 */

export type Sammlung = { art: "anfrage" | "extern" | "langsam"; name: string; anzahl: number; fehler: number; summeMs: number; maxMs: number; werte: number[] }[];

const minute = (d = new Date()) => new Date(Math.floor(d.getTime() / 60_000) * 60_000);

function p95(werte: number[]) {
  if (!werte.length) return 0;
  const s = [...werte].sort((a, b) => a - b);
  return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]);
}

/** Gesammelte Werte (vom Takt) in die laufende Minute schreiben */
export async function sammlungSpeichern(daten: Sammlung) {
  const zeit = minute();
  for (const d of daten.slice(0, 200)) {
    if (!d || (d.art !== "anfrage" && d.art !== "extern" && d.art !== "langsam") || typeof d.name !== "string" || !d.name) continue;
    const anzahl = Math.max(0, Math.round(Number(d.anzahl) || 0));
    if (!anzahl) continue;
    const zeile = {
      zeit,
      stufe: "minute",
      art: d.art,
      name: d.name.slice(0, 120),
      anzahl,
      fehler: Math.max(0, Math.round(Number(d.fehler) || 0)),
      summeMs: Math.max(0, Math.round(Number(d.summeMs) || 0)),
      maxMs: Math.max(0, Math.round(Number(d.maxMs) || 0)),
      p95Ms: p95((Array.isArray(d.werte) ? d.werte : []).filter((x) => typeof x === "number" && Number.isFinite(x)).slice(0, 500)),
    };
    await db
      .insert(messwert)
      .values(zeile)
      .onConflictDoUpdate({
        target: [messwert.zeit, messwert.stufe, messwert.art, messwert.name],
        set: {
          anzahl: sql`${messwert.anzahl} + ${zeile.anzahl}`,
          fehler: sql`${messwert.fehler} + ${zeile.fehler}`,
          summeMs: sql`${messwert.summeMs} + ${zeile.summeMs}`,
          maxMs: sql`greatest(${messwert.maxMs}, ${zeile.maxMs})`,
          // p95 über mehrere Lieferungen einer Minute: der größere (vorsichtige Schätzung)
          p95Ms: sql`greatest(${messwert.p95Ms}, ${zeile.p95Ms})`,
        },
      });
  }
}

let systemZuletzt = 0;
/** Einmal pro Minute: Arbeitsspeicher, Platte, Last, Speicher der App */
export async function systemMessen() {
  if (Date.now() - systemZuletzt < 55_000) return;
  systemZuletzt = Date.now();
  const zeit = minute();
  const werte: [string, number][] = [
    ["ram_frei", (os.freemem() / os.totalmem()) * 100],
    ["last", os.loadavg()[0] / Math.max(1, os.cpus().length)],
    // der Worker (PREPPED_ROLLE=worker) meldet seinen eigenen Speicher getrennt
    [prozessRolle() === "worker" ? "worker_ram_mb" : "app_ram_mb", process.memoryUsage().rss / 1024 / 1024],
  ];
  try {
    const s = await fs.statfs(UPLOAD_ORDNER);
    werte.push(["platte_frei", (s.bavail / s.blocks) * 100]);
  } catch {}
  for (const [name, wert] of werte) {
    await db
      .insert(messwert)
      .values({ zeit, stufe: "minute", art: "system", name, anzahl: 1, wert: Math.round(wert * 10) / 10 })
      .onConflictDoUpdate({ target: [messwert.zeit, messwert.stufe, messwert.art, messwert.name], set: { wert: Math.round(wert * 10) / 10 } });
  }
}

/** Aufräumen (Zeitplan): Minuten älter als 2 Tage zu Stunden verdichten, Stunden nach 60 Tagen löschen */
export async function messwerteVerdichten() {
  await db.execute(sql`
    insert into messwert (zeit, stufe, art, name, anzahl, fehler, summe_ms, max_ms, p95_ms, wert)
    select date_trunc('hour', zeit), 'stunde', art, name, sum(anzahl), sum(fehler), sum(summe_ms), max(max_ms), max(p95_ms), avg(wert)
    from messwert where stufe = 'minute' and zeit < now() - interval '2 days'
    group by 1, 3, 4
    on conflict (zeit, stufe, art, name) do update set
      anzahl = messwert.anzahl + excluded.anzahl, fehler = messwert.fehler + excluded.fehler, summe_ms = messwert.summe_ms + excluded.summe_ms,
      max_ms = greatest(messwert.max_ms, excluded.max_ms), p95_ms = greatest(messwert.p95_ms, excluded.p95_ms), wert = coalesce(excluded.wert, messwert.wert)`);
  await db.execute(sql`delete from messwert where stufe = 'minute' and zeit < now() - interval '2 days'`);
  await db.execute(sql`delete from messwert where stufe = 'stunde' and zeit < now() - interval '60 days'`);
}

/* ------------------------------ Auswerten ------------------------------ */

export const ZEITRAEUME = {
  "6h": { name: "6 Stunden", stunden: 6, schritt: 5 },
  "24h": { name: "24 Stunden", stunden: 24, schritt: 15 },
  "7d": { name: "7 Tage", stunden: 24 * 7, schritt: 120 },
  "30d": { name: "30 Tage", stunden: 24 * 30, schritt: 480 },
} as const;
export type Zeitraum = keyof typeof ZEITRAEUME;

export type Punkt = { t: number; anfragen: number; fehler: number; p95: number | null; extern: number | null; ram: number | null; platte: number | null; last: number | null };

/** Verlauf in Schritten (Minuten), für die Diagramme */
export async function verlauf(z: Zeitraum): Promise<Punkt[]> {
  const { stunden, schritt } = ZEITRAEUME[z];
  const ab = new Date(Date.now() - stunden * 3_600_000);
  const zeilen = await db.execute<{ t: string; anfragen: string; fehler: string; p95: string | null; extern: string | null; ram: string | null; platte: string | null; last: string | null }>(sql`
    select floor(extract(epoch from zeit) / ${schritt * 60}) * ${schritt * 60} as t,
      coalesce(sum(anzahl) filter (where art = 'anfrage'), 0) as anfragen,
      coalesce(sum(fehler) filter (where art = 'anfrage'), 0) as fehler,
      max(p95_ms) filter (where art = 'anfrage') as p95,
      max(p95_ms) filter (where art = 'extern') as extern,
      avg(wert) filter (where art = 'system' and name = 'ram_frei') as ram,
      avg(wert) filter (where art = 'system' and name = 'platte_frei') as platte,
      avg(wert) filter (where art = 'system' and name = 'last') as last
    from messwert where zeit >= ${ab}
    group by 1 order by 1`);
  const n = (x: string | null) => (x === null ? null : Number(x));
  return zeilen.rows.map((r) => ({
    t: Number(r.t) * 1000,
    anfragen: Number(r.anfragen),
    fehler: Number(r.fehler),
    p95: n(r.p95),
    extern: n(r.extern),
    ram: n(r.ram),
    platte: n(r.platte),
    last: n(r.last),
  }));
}

/** Langsamste Seiten bzw. Dienste im Zeitraum */
export async function rangliste(z: Zeitraum, art: "anfrage" | "extern") {
  const ab = new Date(Date.now() - ZEITRAEUME[z].stunden * 3_600_000);
  return db
    .select({
      name: messwert.name,
      anzahl: sql<number>`sum(${messwert.anzahl})::int`,
      fehler: sql<number>`sum(${messwert.fehler})::int`,
      schnitt: sql<number>`(sum(${messwert.summeMs}) / greatest(sum(${messwert.anzahl}), 1))::int`,
      p95: sql<number>`max(${messwert.p95Ms})::int`,
      max: sql<number>`max(${messwert.maxMs})::int`,
    })
    .from(messwert)
    .where(and(eq(messwert.art, art), gte(messwert.zeit, ab)))
    .groupBy(messwert.name)
    .orderBy(sql`max(${messwert.p95Ms}) desc`)
    .limit(15);
}

/** Langsame Datenbank-Abfragen (pg_stat_statements); null, wenn nicht eingerichtet */
export async function langsameAbfragen(): Promise<{ abfrage: string; aufrufe: number; schnittMs: number; gesamtMs: number }[] | null> {
  try {
    const r = await db.execute<{ abfrage: string; aufrufe: string; schnitt: string; gesamt: string }>(sql`
      select query as abfrage, calls as aufrufe, mean_exec_time as schnitt, total_exec_time as gesamt
      from pg_stat_statements
      where dbid = (select oid from pg_database where datname = current_database())
        and query not ilike '%pg_stat_statements%' and query not ilike 'begin%' and query not ilike 'commit%'
      order by mean_exec_time desc limit 10`);
    return r.rows.map((x) => ({ abfrage: x.abfrage.replace(/\s+/g, " ").slice(0, 240), aufrufe: Number(x.aufrufe), schnittMs: Math.round(Number(x.schnitt)), gesamtMs: Math.round(Number(x.gesamt)) }));
  } catch {
    return null;
  }
}

export async function abfragenZuruecksetzen() {
  await db.execute(sql`select pg_stat_statements_reset()`);
}

/** Stufe für den Alarm: die größte gezählte Grenze, die nicht über der eingestellten Schwelle liegt */
export function langsamStufe(schwelleMs: number) {
  const stufen = [500, 1000, 2000, 3000, 5000, 10_000, 20_000, 30_000]; // wie LANGSAM_STUFEN in messen-node.ts
  return stufen.filter((s) => s <= schwelleMs).pop() ?? stufen[0];
}

/** Zusammenfassung der letzten Minuten (für Alarme); langsamMs: ab wann eine Anfrage als langsam zählt */
export async function letzteMinuten(minuten: number, langsamMs = 3000) {
  const stufe = `>${langsamStufe(langsamMs)}`;
  const ab = new Date(Date.now() - minuten * 60_000);
  const [r] = await db
    .select({
      anzahl: sql<number>`coalesce(sum(${messwert.anzahl}) filter (where ${messwert.art} = 'anfrage'), 0)::int`,
      fehler: sql<number>`coalesce(sum(${messwert.fehler}) filter (where ${messwert.art} = 'anfrage'), 0)::int`,
      p95: sql<number>`coalesce(max(${messwert.p95Ms}) filter (where ${messwert.art} = 'anfrage'), 0)::int`,
      platte: sql<number | null>`min(${messwert.wert}) filter (where ${messwert.art} = 'system' and ${messwert.name} = 'platte_frei')`,
      ram: sql<number | null>`min(${messwert.wert}) filter (where ${messwert.art} = 'system' and ${messwert.name} = 'ram_frei')`,
      // gezählte Anfragen und davon langsamer als die Stufe (ohne Hochladen; Schnittstellen bis zur ersten Antwort)
      gezaehlt: sql<number>`coalesce(sum(${messwert.anzahl}) filter (where ${messwert.art} = 'langsam' and ${messwert.name} = 'alle'), 0)::int`,
      langsam: sql<number>`coalesce(sum(${messwert.anzahl}) filter (where ${messwert.art} = 'langsam' and ${messwert.name} = ${stufe}), 0)::int`,
    })
    .from(messwert)
    .where(gte(messwert.zeit, ab));
  return r;
}
