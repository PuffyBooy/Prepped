import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { kostenMikro } from "@/lib/ki-bau";
import { statusLesen, ZWECK_NAME, type Ampel as PreppedAmpel } from "@/lib/system";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import type { Ampel, KiKosten, Kennzahlen, ServerStatus, Zeitraum } from "./vertrag";

/**
 * Lese-Routen des HQ, Teil 1: Kennzahlen, KI-Kosten, Server (docs/hq-schnittstelle.md). Nur Zahlen, nie Personen.
 * Zeitrechnung wie der Admin: Wiener Kalendertag. „Aktiv“ wie Admin → Übersicht (lib/admin-uebersicht.ts):
 * letzter Login ODER Sitzung benutzt, nur Rolle „mitglied“, keine Demo-Konten.
 * Tabellen mit Row-Level-Security (ki_nutzung, tutor_frage, lern_tag, mitschrift, uebungs_versuch …) laufen mit alsSystem().
 */

const WIEN = "Europe/Vienna";
const HEUTE = sql.raw(`(now() at time zone '${WIEN}')::date`);
const zahl = (w: unknown) => Number(w ?? 0) || 0;
const runde = (n: number, stellen = 4) => Math.round(n * 10 ** stellen) / 10 ** stellen;
const anteil = (z: number, n: number) => (n > 0 ? Math.min(1, Math.max(0, runde(z / n))) : null);

/** Kosten werden in Prepped in US-Dollar geführt, der Vertrag will Euro: fester Umrechnungsfaktor (HQ_USD_ZU_EUR, sonst 0,92) */
export function usdZuEur(): number {
  const f = Number(process.env.HQ_USD_ZU_EUR);
  return Number.isFinite(f) && f > 0 ? f : 0.92;
}
const eur = (mikro: number) => runde((mikro / 1_000_000) * usdZuEur(), 4);

type Reihe = { tag: string; n: number }[];

async function reiheTage(tage: number, quelle: ReturnType<typeof sql>): Promise<Reihe> {
  const r = await db.execute<{ tag: string; n: string }>(sql`
    select to_char(g.d::date, 'YYYY-MM-DD') as tag, coalesce(q.n, 0)::text as n
    from generate_series(${HEUTE} - ${sql.raw(String(tage - 1))}, ${HEUTE}, interval '1 day') g(d)
    left join (${quelle}) q on q.tag = g.d::date
    order by 1`);
  return r.rows.map((z) => ({ tag: z.tag, n: zahl(z.n) }));
}

/** KI-Kosten je Tag und Zweck (Millionstel Dollar), ki_nutzung + Tutor (Tokens mit dem Preis des Tutor-Modells) */
async function kiReihe(tage: number): Promise<{ tag: string; zweck: string; mikro: number; n: number }[]> {
  const modell = (await tutorEinstellungenLesen()).modell;
  return alsSystem(async () => {
    const a = await db.execute<{ tag: string; zweck: string; mikro: string; n: string }>(sql`
      select to_char(erstellt_am at time zone ${WIEN}, 'YYYY-MM-DD') as tag, zweck, sum(kosten_mikro)::text as mikro, count(*)::text as n
      from ki_nutzung where erstellt_am >= (${HEUTE} - ${sql.raw(String(tage))})::timestamp at time zone ${WIEN} group by 1, 2`);
    const t = await db.execute<{ tag: string; ein: string; aus: string; n: string }>(sql`
      select tag::text as tag, sum(input_tokens)::text as ein, sum(output_tokens)::text as aus, count(*)::text as n
      from tutor_frage where tag >= ${HEUTE} - ${sql.raw(String(tage))} group by tag`);
    return [
      ...a.rows.map((z) => ({ tag: z.tag, zweck: z.zweck, mikro: zahl(z.mikro), n: zahl(z.n) })),
      ...t.rows.map((z) => ({ tag: z.tag, zweck: "tutor", mikro: kostenMikro(modell, { input_tokens: zahl(z.ein), output_tokens: zahl(z.aus) }), n: zahl(z.n) })),
    ];
  });
}

const tagMinus = (n: number) => new Date(Date.now() - n * 86_400_000).toLocaleDateString("sv-SE", { timeZone: WIEN });

export async function kennzahlen(tage: Zeitraum): Promise<Kennzahlen> {
  const wochen = Math.min(52, Math.max(2, Math.ceil(tage / 7)));
  const von = sql`${HEUTE} - ${sql.raw(String(tage - 1))}`;

  const [gesamt, neuVerlauf, aktiv, aktivVerlauf, nsReihe, retention, lernseiten, uebungen, upload, fehler, anfragen, kiZeilen] = await Promise.all([
    db.execute<{ n: string }>(sql`select count(*)::text as n from "user" where demo_welt is null`),
    reiheTage(tage, sql`select (created_at at time zone ${sql.raw(`'${WIEN}'`)})::date as tag, count(*) as n from "user" where demo_welt is null group by 1`),
    db.execute<{ dau: string; wau: string; mau: string }>(sql`
      select count(*) filter (where x.z >= (date_trunc('day', now() at time zone ${sql.raw(`'${WIEN}'`)}) at time zone ${sql.raw(`'${WIEN}'`)}))::text as dau,
             count(*) filter (where x.z >= now() - interval '7 days')::text as wau,
             count(*) filter (where x.z >= now() - interval '30 days')::text as mau
      from (select greatest(u.last_login_at, (select max(se.updated_at) from session se where se.user_id = u.id)) as z
            from "user" u where u.role = 'mitglied' and u.demo_welt is null) x`),
    alsSystem(() => reiheTage(tage, sql`select tag, count(*) as n from lern_tag where (aufgaben > 0 or sekunden > 0 or erreicht) group by tag`)),
    alsSystem(() =>
      db.execute<{ woche: string; n: string }>(sql`
        select to_char(g.w::date, 'YYYY-MM-DD') as woche, coalesce(q.n, 0)::text as n
        from generate_series(date_trunc('week', ${HEUTE}) - ${sql.raw(`interval '${wochen - 1} weeks'`)}, date_trunc('week', ${HEUTE}), interval '1 week') g(w)
        left join (select date_trunc('week', v.erstellt_am at time zone ${sql.raw(`'${WIEN}'`)})::date as woche, count(distinct v.user_id) as n
                   from uebungs_versuch v join uebungsset s on s.id = v.set_id where s.fokus is null group by 1) q on q.woche = g.w::date
        order by 1`),
    ),
    // Wer vor 28 bis 56 Tagen kam und mindestens 28 Tage nach der Anmeldung noch aktiv war
    db.execute<{ gesamt: string; geblieben: string }>(sql`
      select count(*)::text as gesamt, count(*) filter (where x.z >= x.angemeldet + interval '28 days')::text as geblieben
      from (select u.created_at as angemeldet, greatest(u.last_login_at, (select max(se.updated_at) from session se where se.user_id = u.id)) as z
            from "user" u where u.role = 'mitglied' and u.demo_welt is null and u.created_at between now() - interval '56 days' and now() - interval '28 days') x`),
    reiheTage(tage, sql`select (erstellt_am at time zone ${sql.raw(`'${WIEN}'`)})::date as tag, count(*) as n from stoff_seite group by 1`),
    alsSystem(() => db.execute<{ n: string }>(sql`select count(*)::text as n from uebungs_versuch where erstellt_am >= (${von})::timestamp at time zone ${sql.raw(`'${WIEN}'`)}`)),
    alsSystem(() =>
      db.execute<{ gesamt: string; mit: string }>(sql`
        select count(*)::text as gesamt,
               count(*) filter (where exists (select 1 from uebungs_versuch v where v.user_id = m.user_id and v.erstellt_am >= m.erstellt_am and v.erstellt_am <= m.erstellt_am + interval '24 hours'))::text as mit
        from mitschrift m where m.user_id is not null and m.erstellt_am >= (${von})::timestamp at time zone ${sql.raw(`'${WIEN}'`)}`),
    ),
    db.execute<{ anzahl: string; fehler: string }>(sql`select coalesce(sum(anzahl), 0)::text as anzahl, coalesce(sum(fehler), 0)::text as fehler from messwert where art = 'anfrage' and zeit >= (${von})::timestamp at time zone ${sql.raw(`'${WIEN}'`)}`),
    db.execute<{ n: string }>(sql`select count(*)::text as n from schul_anfrage where status = 'neu'`),
    kiReihe(tage),
  ]);

  const dau = zahl(aktiv.rows[0]?.dau);
  const wau = zahl(aktiv.rows[0]?.wau);
  const mau = zahl(aktiv.rows[0]?.mau);
  const ns = nsReihe.rows.map((z) => ({ woche: z.woche, n: zahl(z.n) }));
  const ab = tagMinus(tage - 1);
  const kiSumme = kiZeilen.filter((z) => z.tag >= ab).reduce((s, z) => s + z.mikro, 0);
  const rg = zahl(retention.rows[0]?.gesamt);

  return {
    zeitraumTage: tage,
    konten: { gesamt: zahl(gesamt.rows[0]?.n), neu: neuVerlauf.reduce((s, p) => s + p.n, 0), verlauf: neuVerlauf.map((p) => ({ tag: p.tag, n: p.n })) },
    aktiv: { dau, wau, mau, verlauf: aktivVerlauf },
    northStar: { wert: ns.at(-1)?.n ?? 0, vorwoche: ns.length > 1 ? (ns.at(-2)?.n ?? null) : null, verlauf: ns },
    retentionW4: rg >= 5 ? anteil(zahl(retention.rows[0]?.geblieben), rg) : null,
    lernseiten: { summe: lernseiten.reduce((s, p) => s + p.n, 0), verlauf: lernseiten },
    uebungen: { summe: zahl(uebungen.rows[0]?.n) },
    uploadZuUebung: anteil(zahl(upload.rows[0]?.mit), zahl(upload.rows[0]?.gesamt)),
    kiKosten: { summe: eur(kiSumme), jeAktiv: mau > 0 ? eur(kiSumme / mau) : null },
    fehlerrate: anteil(zahl(fehler.rows[0]?.fehler), zahl(fehler.rows[0]?.anzahl)),
    offeneSchulAnfragen: zahl(anfragen.rows[0]?.n),
  };
}

export async function kiKosten(): Promise<KiKosten> {
  const zeilen = await kiReihe(1100);
  const heute = tagMinus(0);
  const grenze7 = tagMinus(6);
  const grenze14 = tagMinus(13);
  const woche = zeilen.filter((z) => z.tag >= grenze7);
  const vorwoche = zeilen.filter((z) => z.tag >= grenze14 && z.tag < grenze7);
  const summe = (l: typeof zeilen) => l.reduce((s, z) => s + z.mikro, 0);

  const heuteJe: Record<string, number> = {};
  for (const z of zeilen.filter((x) => x.tag === heute)) {
    const k = z.zweck.slice(0, 60);
    heuteJe[k] = (heuteJe[k] ?? 0) + z.mikro;
  }
  for (const k of Object.keys(heuteJe)) heuteJe[k] = eur(heuteJe[k]);

  const zwecke = new Map<string, { n: number; mikro: number; vor: number }>();
  for (const z of woche) { const e = zwecke.get(z.zweck) ?? { n: 0, mikro: 0, vor: 0 }; e.n += z.n; e.mikro += z.mikro; zwecke.set(z.zweck, e); }
  for (const z of vorwoche) { const e = zwecke.get(z.zweck) ?? { n: 0, mikro: 0, vor: 0 }; e.vor += z.mikro; zwecke.set(z.zweck, e); }
  const funktionen = [...zwecke.entries()]
    .sort((a, b) => b[1].mikro - a[1].mikro)
    .slice(0, 40)
    .map(([zweck, e]) => ({
      schluessel: zweck.slice(0, 60),
      name: (ZWECK_NAME[zweck] ?? zweck).slice(0, 80),
      aufrufe: e.n,
      durchschnitt: e.n ? eur(e.mikro / e.n) : 0,
      summe: eur(e.mikro),
      trend: e.vor > 0 ? runde((e.mikro - e.vor) / e.vor, 3) : null,
      p50Ms: null,
      p95Ms: null,
      fehlerrate: 0,
    }));

  const proTag = new Map<string, number>();
  const proMonat = new Map<string, number>();
  for (const z of zeilen) {
    proTag.set(z.tag, (proTag.get(z.tag) ?? 0) + z.mikro);
    proMonat.set(z.tag.slice(0, 7), (proMonat.get(z.tag.slice(0, 7)) ?? 0) + z.mikro);
  }
  const grenze90 = tagMinus(89);

  const f = await db.execute<{ n: string }>(sql`select count(*)::text as n from protokoll where bereich = 'ki' and stufe = 'fehler' and zeit >= now() - interval '7 days'`);
  const letzte = await db.execute<{ zeit: Date; text: string }>(sql`select zeit, text from protokoll where bereich = 'ki' and stufe = 'fehler' order by zeit desc limit 10`);

  return {
    waehrung: "EUR",
    woche: { summe: eur(summe(woche)), vorwoche: eur(summe(vorwoche)) },
    heute: heuteJe,
    funktionen,
    tage: [...proTag.entries()].filter(([t]) => t >= grenze90).sort((a, b) => a[0].localeCompare(b[0])).map(([tag, m]) => ({ tag, summe: eur(m) })),
    monate: [...proMonat.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-36).map(([monat, m]) => ({ monat, summe: eur(m) })),
    fehlgeschlagen: {
      anzahl7Tage: zahl(f.rows[0]?.n),
      letzte: letzte.rows.map((z) => ({ zeit: new Date(z.zeit).toISOString(), funktion: "KI", grund: String(z.text).slice(0, 200) })),
    },
  };
}

// ---------- Server ----------

const AMPEL: Record<PreppedAmpel, Ampel> = { gut: "ok", warnung: "warnung", fehler: "kritisch", aus: "unbekannt" };
const zeitOderNull = (w: unknown): string | null => {
  if (typeof w !== "string" && typeof w !== "number") return null;
  const t = typeof w === "number" || /^\d+$/.test(String(w)) ? Number(w) * (Number(w) < 1e12 ? 1000 : 1) : Date.parse(String(w));
  return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null;
};

async function verlauf24h(name: string, umrechnen: (w: number) => number): Promise<{ jetzt: number; verlauf: number[] } | null> {
  const r = await db.execute<{ w: string }>(sql`
    select avg(wert)::text as w from messwert where art = 'system' and name = ${name} and zeit >= now() - interval '24 hours'
    group by date_trunc('hour', zeit) order by date_trunc('hour', zeit)`);
  const l = await db.execute<{ w: string }>(sql`select wert::text as w from messwert where art = 'system' and name = ${name} and wert is not null order by zeit desc limit 1`);
  if (!l.rows[0]) return null;
  const p = (w: number) => Math.min(100, Math.max(0, Math.round(umrechnen(w) * 10) / 10));
  return { jetzt: p(zahl(l.rows[0].w)), verlauf: r.rows.map((z) => p(zahl(z.w))) };
}

/**
 * Verfügbarkeit der letzten 30 Tage aus den Minuten-Messwerten des Servers (lib/messung.ts, einmal pro Minute „ram_frei“ vom
 * laufenden Prozess): Anteil der Stunden, in denen der Prozess mindestens einmal gemessen hat, an allen Stunden seit der ersten
 * Messung (höchstens 30 Tage). Eine Näherung (misst „Prozess lief“, nicht „von außen erreichbar“). Unter 24 Stunden Messung: null.
 */
async function uptime30Tage(): Promise<number | null> {
  const r = await db.execute<{ stunden: string; erste: Date | null }>(sql`
    select count(distinct date_trunc('hour', zeit))::text as stunden, min(zeit) as erste
    from messwert where art = 'system' and name = 'ram_frei' and zeit >= now() - interval '30 days'`);
  const erste = r.rows[0]?.erste ? new Date(r.rows[0].erste).getTime() : 0;
  const moegliche = Math.ceil((Date.now() - erste) / 3_600_000) + 1;
  if (!erste || moegliche < 24) return null;
  return Math.min(1, Math.max(0, runde(zahl(r.rows[0]?.stunden) / moegliche)));
}

/** Prozesse, die Prepped selbst misst (App und Hintergrund-Worker, Speicher aus den Messwerten). Neustarts misst Prepped nicht (0). */
async function prozesse(): Promise<ServerStatus["container"]> {
  const r = await db.execute<{ name: string; zeit: Date; wert: number }>(sql`
    select distinct on (name) name, zeit, wert from messwert
    where art = 'system' and name in ('app_ram_mb', 'worker_ram_mb') and wert is not null and zeit >= now() - interval '1 day'
    order by name, zeit desc`);
  return r.rows.map((z) => {
    const alt = (Date.now() - new Date(z.zeit).getTime()) / 60_000;
    return {
      name: z.name === "worker_ram_mb" ? "worker" : "app",
      bild: "prepped",
      status: alt <= 5 ? ("ok" as const) : alt <= 30 ? ("warnung" as const) : ("kritisch" as const),
      statusText: alt <= 5 ? "läuft" : `seit ${Math.round(alt)} Min. keine Messung`,
      ramMb: Math.max(0, Math.round(zahl(z.wert))),
      neustarts: 0,
    };
  });
}

export async function serverStatus(): Promise<ServerStatus> {
  const { kacheln, server } = await statusLesen();
  const start = performance.now();
  await db.execute(sql`select 1`);
  const antwortMs = Math.round(performance.now() - start);
  const pflege = kacheln.find((k) => k.name === "Server-Pflege");
  const [cpu, ram, platte] = await Promise.all([verlauf24h("last", (w) => w * 100), verlauf24h("ram_frei", (w) => 100 - w), verlauf24h("platte_frei", (w) => 100 - w)]);
  const wert = (m: { jetzt: number; verlauf: number[] } | null) => ({ prozent: m?.jetzt ?? 0, verlauf24h: m?.verlauf ?? [] });
  const [uptime, container] = await Promise.all([uptime30Tage(), prozesse()]);
  const updateZeit = zeitOderNull(server?.updateZeit);
  const backupZeit = zeitOderNull(server?.backupLetztes);

  return {
    server: { name: "Prepped", beschreibung: "Lernplattform prepped.at" },
    installationen: [
      {
        schluessel: "prepped",
        name: "Prepped",
        rolle: "Lernplattform",
        status: pflege ? AMPEL[pflege.ampel] : "unbekannt",
        version: (server?.version ?? server?.commit ?? null)?.toString().slice(0, 60) || null,
        uptime30Tage: uptime,
        antwortMs,
        letztesUpdate: updateZeit,
      },
    ],
    auslastung: cpu || ram || platte ? { cpu: wert(cpu), ram: wert(ram), platte: wert(platte) } : null,
    container,
    updates: updateZeit
      ? [{ zeit: updateZeit, stand: String(server?.commit ?? "").slice(0, 40), aenderung: String(server?.commitText ?? "").slice(0, 200), pruefungen: String(server?.updateWartet ?? "").slice(0, 80), dauerSek: server?.updateDauer && Number.isFinite(Number(server.updateDauer)) ? Math.max(0, Math.round(Number(server.updateDauer))) : null, ergebnis: server?.updateFehler ? ("fehler" as const) : ("ok" as const) }]
      : [],
    backups: { letztes: backupZeit ? { zeit: backupZeit, groesseMb: Math.max(0, Math.round(((server?.backupDbGroesse ?? 0) / (1024 * 1024)) * 10) / 10), offsite: Boolean(server?.zielLetztes) && !server?.zielFehler } : null },
    dienste: kacheln.slice(0, 12).map((k) => ({ name: k.name.slice(0, 40), status: AMPEL[k.ampel], text: `${k.wert}${k.hilfe ? ` · ${k.hilfe}` : ""}`.slice(0, 120) })),
  };
}
