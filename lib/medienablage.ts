import "server-only";
import { inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { schule, user } from "@/lib/db/schema";
import { verwendeteMaterialIds } from "@/lib/mediathek";
import { verkleinernErsparnis } from "@/lib/verkleinern";

/**
 * Medienablage für den Admin (/admin/medien): alle Dateien, Videos und Links an einem Ort – auch bei zehntausenden Einträgen.
 * Alles wird in SQL gefiltert, sortiert und seitenweise gelesen (50 pro Seite). „Ordner“ sind nur Sichten (keine Tabelle):
 * nach Fach (aus thema_id), Schule (der Besitzerin), Person, ohne Thema, doppelte, große und unbenutzte Dateien.
 * Größen zählen jede Datei nur einmal (mehrere Einträge können sich eine Datei teilen).
 */

export const PRO_SEITE = 50;
export const GROSS_MB = 50;
const GROSS_BYTES = GROSS_MB * 1024 * 1024;

export const ARTEN = { datei: "Dateien", video: "Videos", link: "Links", bild: "Bilder", pdf: "PDFs" } as const;
export type Art = keyof typeof ARTEN;
export const SORTIERUNGEN = { neu: "Neueste zuerst", gross: "Größte zuerst", name: "Nach Name" } as const;
export type Sortierung = keyof typeof SORTIERUNGEN;

export type Ordner =
  | { art: "alle" }
  | { art: "fach"; fach: string }
  | { art: "schule"; schuleId: number | null }
  | { art: "person"; userId: string }
  | { art: "ohne-thema" }
  | { art: "doppelt" }
  | { art: "gross" }
  | { art: "unbenutzt" };

/** URL-Wert ?o=… → Ordner (unbekannt = alle) */
export function ordnerLesen(o: string | undefined): Ordner {
  const w = (o ?? "").trim();
  if (w === "ohne-thema" || w === "doppelt" || w === "gross" || w === "unbenutzt") return { art: w };
  let m = /^fach:([a-z0-9-]{1,80})$/.exec(w);
  if (m) return { art: "fach", fach: m[1] };
  if (w === "schule:ohne") return { art: "schule", schuleId: null };
  m = /^schule:(\d{1,9})$/.exec(w);
  if (m) return { art: "schule", schuleId: Number(m[1]) };
  m = /^person:([A-Za-z0-9_-]{1,100})$/.exec(w);
  if (m) return { art: "person", userId: m[1] };
  return { art: "alle" };
}

/** Ordner → URL-Wert (für Links) */
export function ordnerWert(o: Ordner): string {
  switch (o.art) {
    case "alle":
      return "";
    case "fach":
      return `fach:${o.fach}`;
    case "schule":
      return `schule:${o.schuleId ?? "ohne"}`;
    case "person":
      return `person:${o.userId}`;
    default:
      return o.art;
  }
}

/* ------------------------------ SQL-Bausteine (Alias m = material, u = Besitzer) ------------------------------ */

const VON = sql`material m left join "user" u on u.id = m.besitzer_id`;
/** Schule der Besitzerin: Hauptschule, sonst die erste Schule, bei der sie Mitglied ist */
const SCHULE = sql`coalesce(u.haupt_schule_id, (select min(sm.schule_id) from schul_mitglied sm where sm.user_id = m.besitzer_id))`;
const FACH = sql`coalesce(nullif(split_part(m.thema_id, '/', 1), ''), '')`;
/** Fingerabdrücke, die noch als getrennte Dateien da sind (wie doppelteDateien in lib/material.ts) */
const DOPPELT = sql`m.sha256 in (select d.sha256 from material d where d.sha256 is not null and d.datei <> '' group by d.sha256 having count(distinct d.datei) > 1)`;

function ordnerBedingung(o: Ordner): SQL | null {
  switch (o.art) {
    case "alle":
      return null;
    case "fach":
      return sql`m.thema_id like ${`${o.fach}/%`}`;
    case "schule":
      return o.schuleId === null ? sql`${SCHULE} is null` : sql`${SCHULE} = ${o.schuleId}`;
    case "person":
      return sql`m.besitzer_id = ${o.userId}`;
    case "ohne-thema":
      return sql`m.thema_id is null`;
    case "doppelt":
      return sql`m.datei <> '' and ${DOPPELT}`;
    case "gross":
      return sql`m.groesse > ${GROSS_BYTES}`;
    case "unbenutzt":
      return sql`m.id not in ${verwendeteMaterialIds}`;
  }
}

function artBedingung(a: Art | undefined): SQL | null {
  if (a === "datei" || a === "video" || a === "link") return sql`m.art = ${a}`;
  if (a === "bild") return sql`m.typ like 'image/%'`;
  if (a === "pdf") return sql`m.typ = 'application/pdf'`;
  return null;
}

function sucheBedingung(q: string | undefined): SQL | null {
  const t = (q ?? "").trim().replace(/[%_\\]/g, "").slice(0, 100);
  if (!t) return null;
  const p = `%${t}%`;
  return sql`(m.titel ilike ${p} or m.dateiname ilike ${p} or m.url ilike ${p} or coalesce(m.thema_id, '') ilike ${p}
    or coalesce(u.username, '') ilike ${p} or coalesce(u.name, '') ilike ${p} or (coalesce(u.vorname, '') || ' ' || coalesce(u.nachname, '')) ilike ${p})`;
}

const wo = (teile: (SQL | null)[]) => {
  const t = teile.filter((x): x is SQL => x !== null);
  return t.length ? sql`where ${sql.join(t, sql` and `)}` : sql``;
};

/** Einträge und Platz je Gruppe (jede Datei je Gruppe einmal gezählt) */
async function gruppieren(schluessel: SQL, bedingung: SQL | null, grenze = 500) {
  const z = await db.execute<{ k: string | number | null; n: number; bytes: string | number }>(sql`
    select k, sum(n)::int as n, coalesce(sum(case when datei <> '' then g else 0 end), 0)::bigint as bytes
    from (select ${schluessel} as k, m.datei, max(m.groesse) as g, count(*) as n from ${VON} ${wo([bedingung])} group by 1, 2) x
    group by k order by 3 desc, 2 desc limit ${grenze}`);
  return z.rows.map((r) => ({ k: r.k, n: Number(r.n), bytes: Number(r.bytes) }));
}

async function summe(bedingung: SQL | null) {
  const [z] = await gruppieren(sql`1`, bedingung, 1);
  return { n: z?.n ?? 0, bytes: z?.bytes ?? 0 };
}

/* ------------------------------ Kopf und Ordner ------------------------------ */

/** Zahlen für den Kopf: Speicher (Dateien einmal), Anzahl je Art, Ersparnis durch Verkleinern, frei durch Zusammenlegen */
export async function medienKopf() {
  const [gesamt, arten, ersparnis, doppelt] = await Promise.all([
    summe(null),
    db.execute<{ art: string; n: number }>(sql`select m.art, count(*)::int as n from material m group by 1`),
    verkleinernErsparnis(),
    db.execute<{ gruppen: number; sparen: string | number }>(sql`
      select count(*)::int as gruppen, coalesce(sum(s - mn), 0)::bigint as sparen
      from (select sha256, sum(g) as s, min(g) as mn from (select distinct d.sha256, d.datei, d.groesse as g from material d where d.sha256 is not null and d.datei <> '') x
            group by sha256 having count(*) > 1) y`),
  ]);
  const anzahl = Object.fromEntries(arten.rows.map((r) => [r.art, Number(r.n)]));
  // Dateien im Speicher (jede einmal), ohne Links
  const [dateien] = (await db.execute<{ n: number }>(sql`select count(distinct m.datei)::int as n from material m where m.datei <> ''`)).rows;
  return {
    eintraege: gesamt.n,
    bytes: gesamt.bytes,
    dateienImSpeicher: Number(dateien?.n ?? 0),
    dateien: anzahl.datei ?? 0,
    videos: anzahl.video ?? 0,
    links: anzahl.link ?? 0,
    gespart: ersparnis.gespart,
    verkleinert: ersparnis.dateien,
    doppeltGruppen: Number(doppelt.rows[0]?.gruppen ?? 0),
    doppeltSparen: Number(doppelt.rows[0]?.sparen ?? 0),
  };
}

export type OrdnerEintrag = { wert: string; name: string; n: number; bytes: number };

/** Alle „Ordner“ mit Anzahl und Größe. Personen: die 30 mit dem meisten Platz (plus die gerade gewählte). */
export async function medienOrdner(aktuell: Ordner, fachNamen: Map<string, string>) {
  const [alle, ohneThema, doppelt, gross, unbenutzt, faecher, schulen, personen] = await Promise.all([
    summe(null),
    summe(ordnerBedingung({ art: "ohne-thema" })),
    summe(ordnerBedingung({ art: "doppelt" })),
    summe(ordnerBedingung({ art: "gross" })),
    summe(ordnerBedingung({ art: "unbenutzt" })),
    gruppieren(FACH, sql`m.thema_id is not null`),
    gruppieren(SCHULE, null),
    gruppieren(sql`m.besitzer_id`, null, 30),
  ]);
  if (aktuell.art === "person" && !personen.some((p) => p.k === aktuell.userId)) {
    const s = await summe(ordnerBedingung(aktuell));
    personen.push({ k: aktuell.userId, ...s });
  }
  const schulIds = schulen.map((s) => s.k).filter((k): k is number | string => k !== null).map(Number);
  const personIds = personen.map((p) => p.k).filter((k): k is string => typeof k === "string");
  const [schulNamen, personNamen] = await Promise.all([
    schulIds.length ? db.select({ id: schule.id, name: schule.name, ort: schule.ort }).from(schule).where(inArray(schule.id, schulIds)) : [],
    personIds.length ? db.select({ id: user.id, username: user.username, vorname: user.vorname, nachname: user.nachname }).from(user).where(inArray(user.id, personIds)) : [],
  ]);
  const sn = new Map(schulNamen.map((s) => [s.id, s.ort ? `${s.name} (${s.ort})` : s.name]));
  const pn = new Map(personNamen.map((p) => [p.id, personName(p)]));
  return {
    besondere: [
      { wert: "", name: "Alle", ...alle },
      { wert: "ohne-thema", name: "Ohne Thema", ...ohneThema },
      { wert: "doppelt", name: "Doppelte", ...doppelt },
      { wert: "gross", name: `Große Dateien (über ${GROSS_MB} MB)`, ...gross },
      { wert: "unbenutzt", name: "Unbenutzt", ...unbenutzt },
    ] satisfies OrdnerEintrag[],
    faecher: faecher.map((f) => ({ wert: `fach:${f.k}`, name: fachNamen.get(String(f.k)) ?? String(f.k), n: f.n, bytes: f.bytes })) satisfies OrdnerEintrag[],
    schulen: schulen
      .map((s) => ({ wert: s.k === null ? "schule:ohne" : `schule:${s.k}`, name: s.k === null ? "Ohne Schule" : (sn.get(Number(s.k)) ?? `Schule ${s.k}`), n: s.n, bytes: s.bytes }))
      .sort((a, b) => Number(a.wert === "schule:ohne") - Number(b.wert === "schule:ohne") || b.bytes - a.bytes) satisfies OrdnerEintrag[],
    personen: personen.map((p) => ({ wert: p.k === null ? "" : `person:${p.k}`, name: p.k === null ? "(gelöscht)" : (pn.get(String(p.k)) ?? "(gelöscht)"), n: p.n, bytes: p.bytes })).filter((p) => p.wert) satisfies OrdnerEintrag[],
  };
}

function personName(p: { username: string | null; vorname: string; nachname: string }) {
  const voll = `${p.vorname} ${p.nachname}`.trim();
  return voll ? `${voll}${p.username ? ` (${p.username})` : ""}` : (p.username ?? "(ohne Namen)");
}

/* ------------------------------ Liste ------------------------------ */

export type MedienFilter = { ordner: Ordner; suche?: string; art?: Art; sortierung?: Sortierung; seite?: number };

type Zeile = {
  id: number;
  titel: string;
  art: string;
  dateiname: string;
  typ: string;
  groesse: string | number;
  url: string;
  thema_id: string | null;
  besitzer_id: string | null;
  erstellt_am: string | Date;
  transkript_status: string;
  transkript_am: string | Date | null;
  transkript_fehler: string | null;
  verkleinern_status: string;
  verkleinern_vorher: string | number | null;
  sha256: string | null;
  datei: string;
  username: string | null;
  vorname: string | null;
  nachname: string | null;
  schule_id: number | null;
  teilen: number;
};

/** Eine Seite der Liste (neueste/größte/Name), dazu wie viele insgesamt passen und wie viel Platz sie brauchen */
export async function medienListe(f: MedienFilter) {
  const bedingung = [ordnerBedingung(f.ordner), artBedingung(f.art), sucheBedingung(f.suche)];
  const reihenfolge =
    f.sortierung === "gross" ? sql`m.groesse desc, m.id desc` : f.sortierung === "name" ? sql`lower(m.titel) asc, m.id asc` : sql`m.erstellt_am desc, m.id desc`;
  const seite = Math.max(1, Math.min(100_000, Math.trunc(f.seite ?? 1) || 1));
  const filter = bedingung.filter((x): x is SQL => x !== null);
  const [z, gesamt] = await Promise.all([
    db.execute<Zeile>(sql`
      select m.id, m.titel, m.art, m.dateiname, m.typ, m.groesse, m.url, m.thema_id, m.besitzer_id, m.erstellt_am,
             m.transkript_status, m.transkript_am, m.transkript_fehler, m.verkleinern_status, m.verkleinern_vorher, m.sha256, m.datei,
             u.username, u.vorname, u.nachname, ${SCHULE} as schule_id,
             case when m.datei <> '' then (select count(*)::int from material t where t.datei = m.datei) else 1 end as teilen
      from ${VON} ${wo(bedingung)}
      order by ${reihenfolge}
      limit ${PRO_SEITE} offset ${(seite - 1) * PRO_SEITE}`),
    summe(filter.length ? sql.join(filter, sql` and `) : null),
  ]);
  return {
    zeilen: z.rows.map((r) => ({
      id: Number(r.id),
      titel: r.titel,
      art: r.art,
      dateiname: r.dateiname,
      typ: r.typ,
      groesse: Number(r.groesse),
      url: r.url,
      themaId: r.thema_id,
      besitzerId: r.besitzer_id,
      besitzer: r.besitzer_id ? personName({ username: r.username, vorname: r.vorname ?? "", nachname: r.nachname ?? "" }) : null,
      benutzername: r.username,
      schuleId: r.schule_id === null ? null : Number(r.schule_id),
      erstelltAm: new Date(r.erstellt_am),
      transkriptStatus: r.transkript_status,
      transkriptAm: r.transkript_am ? new Date(r.transkript_am) : null,
      transkriptFehler: r.transkript_fehler,
      verkleinernStatus: r.verkleinern_status,
      verkleinernVorher: r.verkleinern_vorher === null ? null : Number(r.verkleinern_vorher),
      sha256: r.sha256,
      hatDatei: r.datei !== "",
      /** wie viele Einträge sich diese Datei teilen (1 = nur dieser) */
      teilen: Number(r.teilen),
    })),
    anzahl: gesamt.n,
    bytes: gesamt.bytes,
    seite,
    seiten: Math.max(1, Math.ceil(gesamt.n / PRO_SEITE)),
  };
}

/** Schule der Besitzerin (für den Protokoll-Bezug) */
export async function schuleDerPerson(userId: string | null) {
  if (!userId) return null;
  const [z] = (
    await db.execute<{ s: number | null }>(
      sql`select coalesce(u.haupt_schule_id, (select min(sm.schule_id) from schul_mitglied sm where sm.user_id = u.id)) as s from "user" u where u.id = ${userId}`,
    )
  ).rows;
  return z?.s === null || z?.s === undefined ? null : Number(z.s);
}
