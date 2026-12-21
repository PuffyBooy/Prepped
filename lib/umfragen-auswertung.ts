import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import type { SchulWahlWert } from "@/lib/schul-filter";
import { UMFRAGE_STELLEN, type UmfrageArt, type UmfrageStelle } from "@/lib/umfragen-stellen";

/**
 * Aktives Feedback: Auswertung für Admin → Postfach → Umfragen (app/admin/umfragen). Nur lesen, alles über umfrage_antwort.
 * „schlecht“ heißt hier: Gesichter 🙁 (1), Tutor 👎 (1), Weiterempfehlen 0–6 (Kritiker im NPS).
 * Tutor-Chats sind privat: aus Tutor-Antworten kommen nur Fach, Chips, Text und Datum – nie der Bezug (Chat-ID).
 */

export const AUSWERTUNG_TAGE = [7, 30, 90] as const;
export type AuswertungTage = (typeof AUSWERTUNG_TAGE)[number];
export const AUSWERTUNG_ROLLEN = { mitglied: "Schüler:innen", lehrkraft: "Lehrkräfte" } as const;
export type AuswertungRolle = keyof typeof AUSWERTUNG_ROLLEN;

export type AuswertungFilter = { tage: AuswertungTage; schule: SchulWahlWert; rolle: AuswertungRolle | null; fach: string | null };

export type StelleAuswertung = {
  stelle: UmfrageStelle;
  name: string;
  art: UmfrageArt;
  anzahl: number;
  mitText: number;
  /** Gesichter: Anteile 3 · 2 · 1; Daumen: gut = 👍, schlecht = 👎 (0–1) */
  gut: number;
  mittel: number;
  schlecht: number;
  /** nur Weiterempfehlen: NPS (−100 … 100) und Durchschnitt 0–10 */
  nps: number | null;
  schnitt: number | null;
  /** häufigste Chips (Text aus UMFRAGE_STELLEN), mit Anzahl */
  gruende: { text: string; n: number }[];
  /** Verlauf, älteste zuerst: Antworten und davon schlecht je Tag (7 Tage) bzw. Woche */
  verlauf: { n: number; schlecht: number }[];
};

const STELLEN = Object.keys(UMFRAGE_STELLEN) as UmfrageStelle[];
const SKALA = STELLEN.filter((s) => UMFRAGE_STELLEN[s].art === "skala");

/** SQL: ist die Antwort „schlecht“? (Weiterempfehlen ≤ 6, sonst Wert 1) */
const schlechtSql = SKALA.length
  ? sql`(case when a.stelle in (${sql.join(SKALA.map((s) => sql`${s}`), sql`, `)}) then a.wert <= 6 else a.wert = 1 end)`
  : sql`(a.wert = 1)`;

function bedingung(f: AuswertungFilter): SQL {
  const teile: SQL[] = [sql`a.erstellt_am > now() - make_interval(days => ${f.tage})`];
  if (f.schule === "ohne") teile.push(sql`a.schule_id is null`);
  else if (typeof f.schule === "number") teile.push(sql`a.schule_id = ${f.schule}`);
  if (f.rolle) teile.push(sql`a.rolle = ${f.rolle}`);
  if (f.fach) teile.push(sql`a.fach = ${f.fach}`);
  return sql.join(teile, sql` and `);
}

function chipText(stelle: UmfrageStelle, schluessel: string) {
  const info = UMFRAGE_STELLEN[stelle];
  return [...info.gruende, ...("gutGruende" in info ? info.gutGruende : [])].find((g) => g.schluessel === schluessel)?.text ?? schluessel;
}

/** Chips einer Antwort als Text („zu schwer, unklar gestellt“) */
export function chipsText(stelle: string, gruende: string) {
  if (!gruende) return [];
  if (!(stelle in UMFRAGE_STELLEN)) return gruende.split(",");
  return gruende.split(",").map((g) => chipText(stelle as UmfrageStelle, g));
}

/** Eine Karte pro Stelle (auch ohne Antworten) */
export async function stellenAuswerten(f: AuswertungFilter): Promise<StelleAuswertung[]> {
  const wo = bedingung(f);
  const schritt = f.tage <= 7 ? 1 : 7;
  const stuecke = Math.ceil(f.tage / schritt);
  const [summen, chips, verlauf] = await Promise.all([
    db.execute<{ stelle: string; n: number; w1: number; w2: number; w3: number; prom: number; krit: number; schnitt: number | null; mit_text: number }>(sql`
      select a.stelle, count(*)::int as n,
        count(*) filter (where a.wert = 1)::int as w1, count(*) filter (where a.wert = 2)::int as w2, count(*) filter (where a.wert = 3)::int as w3,
        count(*) filter (where a.wert >= 9)::int as prom, count(*) filter (where a.wert <= 6)::int as krit,
        avg(a.wert)::float8 as schnitt, count(*) filter (where a.text <> '')::int as mit_text
      from umfrage_antwort a where ${wo} group by a.stelle`),
    db.execute<{ stelle: string; g: string; n: number }>(sql`
      select a.stelle, g, count(*)::int as n
      from umfrage_antwort a, unnest(string_to_array(a.gruende, ',')) as g
      where ${wo} and a.gruende <> '' group by a.stelle, g order by n desc`),
    db.execute<{ stelle: string; idx: number; n: number; schlecht: number }>(sql`
      select a.stelle, floor(extract(epoch from (now() - a.erstellt_am)) / ${86400 * schritt})::int as idx,
        count(*)::int as n, count(*) filter (where ${schlechtSql})::int as schlecht
      from umfrage_antwort a where ${wo} group by 1, 2`),
  ]);

  return STELLEN.map((stelle) => {
    const info = UMFRAGE_STELLEN[stelle];
    const z = summen.rows.find((r) => r.stelle === stelle);
    const n = Number(z?.n ?? 0);
    const anteil = (x: number | undefined) => (n ? Number(x ?? 0) / n : 0);
    const skala = info.art === "skala";
    const reihe = Array.from({ length: stuecke }, () => ({ n: 0, schlecht: 0 }));
    for (const v of verlauf.rows) {
      if (v.stelle !== stelle) continue;
      const i = stuecke - 1 - Math.min(stuecke - 1, Math.max(0, Number(v.idx)));
      reihe[i].n += Number(v.n);
      reihe[i].schlecht += Number(v.schlecht);
    }
    return {
      stelle,
      name: info.name,
      art: info.art,
      anzahl: n,
      mitText: Number(z?.mit_text ?? 0),
      gut: skala ? anteil(z?.prom) : anteil(z?.w3),
      mittel: skala ? (n ? 1 - anteil(z?.prom) - anteil(z?.krit) : 0) : anteil(z?.w2),
      schlecht: skala ? anteil(z?.krit) : anteil(z?.w1),
      nps: skala && n ? Math.round(100 * (anteil(z?.prom) - anteil(z?.krit))) : null,
      schnitt: skala && n && z?.schnitt != null ? Number(z.schnitt) : null,
      gruende: chips.rows
        .filter((c) => c.stelle === stelle)
        .slice(0, 4)
        .map((c) => ({ text: chipText(stelle, c.g), n: Number(c.n) })),
      verlauf: reihe,
    };
  });
}

export type SchlechteUebung = { setId: string; fach: string; n: number; schlecht: number; anteil: number; gruende: { text: string; n: number }[] };

/**
 * Übungen nach Fach mit dem größten Anteil 🙁 (mind. 3 Antworten). Nach Fach statt nach Set, weil Übungs-Sets
 * persönlich sind (ein Set hat fast nie 3 Antworten, und der Admin kann fremde Sets nicht öffnen).
 * setId = Fach (leer = ohne Fach), damit die Seite gleich bleibt.
 */
export async function schlechtesteUebungen(f: AuswertungFilter, grenze = 15): Promise<SchlechteUebung[]> {
  const r = await db.execute<{ bezug: string; fach: string; n: number; schlecht: number; gruende: string | null }>(sql`
    select a.fach as bezug, a.fach as fach, count(*)::int as n, count(*) filter (where a.wert = 1)::int as schlecht,
      string_agg(nullif(a.gruende, ''), ',') as gruende
    from umfrage_antwort a
    where ${bedingung(f)} and a.stelle = 'uebung'
    group by a.fach having count(*) >= 3 and count(*) filter (where a.wert = 1) > 0
    order by (count(*) filter (where a.wert = 1))::float8 / count(*) desc, count(*) desc
    limit ${grenze}`);
  return r.rows.map((z) => {
    const zaehler = new Map<string, number>();
    for (const g of (z.gruende ?? "").split(",").filter(Boolean)) zaehler.set(g, (zaehler.get(g) ?? 0) + 1);
    const n = Number(z.n);
    return {
      setId: z.bezug,
      fach: z.fach ?? "",
      n,
      schlecht: Number(z.schlecht),
      anteil: n ? Number(z.schlecht) / n : 0,
      gruende: [...zaehler]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 3)
        .map(([g, k]) => ({ text: chipText("uebung", g), n: k })),
    };
  });
}

export type AntwortZeile = { id: number; stelle: string; name: string; wert: number; chips: string[]; text: string; fach: string; rolle: string; feedbackId: number | null; erstelltAm: Date };

function zeile(z: { id: number; stelle: string; wert: number; gruende: string; text: string; fach: string; rolle: string; feedback_id: number | null; erstellt_am: Date | string }): AntwortZeile {
  return {
    id: Number(z.id),
    stelle: z.stelle,
    name: z.stelle in UMFRAGE_STELLEN ? UMFRAGE_STELLEN[z.stelle as UmfrageStelle].name : z.stelle,
    wert: Number(z.wert),
    chips: chipsText(z.stelle, z.gruende),
    text: z.text,
    fach: z.fach,
    rolle: z.rolle,
    feedbackId: z.feedback_id == null ? null : Number(z.feedback_id),
    erstelltAm: new Date(z.erstellt_am),
  };
}

type Roh = Parameters<typeof zeile>[0];

/** Die letzten 👎 unter Tutor-Antworten – ohne Bezug (Chat-ID), Tutor-Chats sind privat */
export async function tutorDaumenRunter(f: AuswertungFilter, grenze = 20): Promise<AntwortZeile[]> {
  const r = await db.execute<Roh>(sql`
    select a.id, a.stelle, a.wert, a.gruende, a.text, a.fach, a.rolle, a.feedback_id, a.erstellt_am
    from umfrage_antwort a where ${bedingung(f)} and a.stelle = 'tutor' and a.wert = 1
    order by a.erstellt_am desc limit ${grenze}`);
  return r.rows.map(zeile);
}

/** Neueste Antworten mit Text (der Text liegt zusätzlich im Feedback-Postfach) */
export async function antwortenMitText(f: AuswertungFilter, grenze = 20): Promise<AntwortZeile[]> {
  const r = await db.execute<Roh>(sql`
    select a.id, a.stelle, a.wert, a.gruende, a.text, a.fach, a.rolle, a.feedback_id, a.erstellt_am
    from umfrage_antwort a where ${bedingung(f)} and a.text <> ''
    order by a.erstellt_am desc limit ${grenze}`);
  return r.rows.map(zeile);
}

/** Fächer, zu denen es im Zeitraum Antworten gibt (für den Filter) */
export async function umfrageFaecher(tage: AuswertungTage): Promise<{ fach: string; n: number }[]> {
  const r = await db.execute<{ fach: string; n: number }>(sql`
    select a.fach, count(*)::int as n from umfrage_antwort a
    where a.erstellt_am > now() - make_interval(days => ${tage}) and a.fach <> ''
    group by a.fach order by n desc, a.fach limit 30`);
  return r.rows.map((z) => ({ fach: z.fach, n: Number(z.n) }));
}

export type StelleSumme = {
  stelle: UmfrageStelle;
  /** wie oft gefragt (umfrage_gezeigt.anzahl) und wie viele Antworten – nur von Konten mit „mindestens 14“ bzw. Lehrkräften */
  gezeigt: number;
  antworten: number;
  /** Anzahl je Wert (Gesichter/Daumen 1–3, Weiterempfehlen 0–10) */
  werte: Record<number, number>;
  /** Anzahl je Chip (Schlüssel) */
  chips: Record<string, number>;
};

/**
 * Nur Summen je Stelle für das HQ (lib/hq/lesen-weitere.ts): nie Einzelantworten, nie Text, nie Person. Mitgezählt werden nur
 * Lehrkräfte/Admins und Schüler:innen mit bestätigtem „mindestens 14“ (Vertrag: Umfragen erst ab 14); Antworten ohne Konto
 * (gelöscht) zählen nicht, weil das Alter nicht mehr bekannt ist. Ob eine kleine Gruppe versteckt wird, entscheidet der Aufrufer.
 */
export async function stellenSummenAb14(): Promise<StelleSumme[]> {
  const ab14 = sql`(u.role <> 'mitglied' or u.mind14 is true)`;
  const [antw, chips, gezeigt] = await Promise.all([
    db.execute<{ stelle: string; wert: number; n: number }>(sql`
      select a.stelle, a.wert, count(*)::int as n from umfrage_antwort a join "user" u on u.id = a.user_id
      where ${ab14} group by a.stelle, a.wert`),
    db.execute<{ stelle: string; g: string; n: number }>(sql`
      select a.stelle, g, count(*)::int as n
      from umfrage_antwort a join "user" u on u.id = a.user_id, unnest(string_to_array(a.gruende, ',')) as g
      where ${ab14} and a.gruende <> '' group by a.stelle, g`),
    db.execute<{ stelle: string; n: number }>(sql`
      select z.stelle, coalesce(sum(z.anzahl), 0)::int as n from umfrage_gezeigt z join "user" u on u.id = z.user_id
      where ${ab14} group by z.stelle`),
  ]);
  return STELLEN.map((stelle) => {
    const werte: Record<number, number> = {};
    for (const r of antw.rows) if (r.stelle === stelle) werte[Number(r.wert)] = Number(r.n);
    const ch: Record<string, number> = {};
    for (const r of chips.rows) if (r.stelle === stelle) ch[r.g] = Number(r.n);
    return {
      stelle,
      gezeigt: Number(gezeigt.rows.find((r) => r.stelle === stelle)?.n ?? 0),
      antworten: Object.values(werte).reduce((s, n) => s + n, 0),
      werte,
      chips: ch,
    };
  });
}
