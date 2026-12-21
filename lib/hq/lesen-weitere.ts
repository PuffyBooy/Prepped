import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { GRUND_TEXT } from "@/lib/meldungen";
import { SCHULFORM_SQL } from "./lesen-konten";
import type { Meldungen, PreppedUmfragen, PreppedWuensche, SchulAnfragen, SchulZugaenge } from "./vertrag";

/**
 * Lese-Routen des HQ, Teil 3 (Vertrag Version 2): Meldungen, Schul-Anfragen, Schul-Zugänge, Wünsche, Umfragen.
 * Keine Inhalte: bei Meldungen nur Nummer, Art, Grund (aus der Auswahlliste), Rolle der meldenden Person, Schule, Zeit,
 * Status und der Verweis in den Prepped-Admin. Nie der gemeldete Text, nie `objekt_text`, nie die Freitext-Begründung.
 */

const WIEN = "Europe/Vienna";
const zahl = (w: unknown) => Number(w ?? 0) || 0;
const iso = (d: unknown) => new Date(d as string).toISOString();
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Schulform für die Schul-Liste des HQ (mit BORG) aus Name, Typ und Art der Schule */
const crmForm = (text: string): "AHS" | "HTL" | "HAK" | "BORG" | "andere" => {
  const t = text.toLowerCase();
  if (/htl|höhere technische|technische lehranstalt/.test(t)) return "HTL";
  if (/\bhak\b|handelsakademie/.test(t)) return "HAK";
  if (/borg|oberstufenrealgymnasium/.test(t)) return "BORG";
  if (/ahs|gymnasium|realgymnasium|allgemeinbildende h/.test(t)) return "AHS";
  return "andere";
};

// ---------- Meldungen ----------

const MELDUNG_ART: Record<string, "lernseite" | "upload" | "kommentar" | "name" | "tutor_antwort"> = {
  seite: "lernseite", datei: "upload", frage: "kommentar", einladung: "kommentar", person: "name", gruppe: "name",
};

export async function meldungen(f: { status?: string; nurVorpruefung?: boolean }): Promise<Meldungen> {
  const statusSql = f.status === "offen" ? sql`and m.status = 'neu'` : f.status === "entschieden" ? sql`and m.status <> 'neu'` : f.status === "in_pruefung" ? sql`and false` : sql``;
  const vorSql = f.nurVorpruefung ? sql`and m.quelle = 'vorpruefung'` : sql``;
  const r = await db.execute<{ id: number; art: string; grund: string; quelle: string; rolle: string | null; schule_name: string | null; schule_form: string | null; am: Date; status: string }>(sql`
    select m.id, m.art, m.grund, m.quelle, u.role as rolle, s.name as schule_name, ${SCHULFORM_SQL} as schule_form, m.erstellt_am as am, m.status
    from meldung m left join "user" u on u.id = m.user_id left join schule s on s.id = u.haupt_schule_id
    where true ${statusSql} ${vorSql}
    order by (m.status = 'neu') desc, (m.quelle = 'vorpruefung') desc, m.erstellt_am desc limit 300`);
  return {
    meldungen: r.rows.map((m) => ({
      id: String(m.id),
      nummer: `M-${m.id}`,
      art: MELDUNG_ART[m.art] ?? "lernseite",
      grund: (GRUND_TEXT[m.grund] ?? m.grund).slice(0, 120),
      von: m.quelle === "vorpruefung" ? "system" : m.rolle === "lehrkraft" ? "lehrkraft" : m.rolle === "admin" ? "system" : "schueler",
      schule: m.schule_name ? { name: m.schule_name.slice(0, 120), form: (m.schule_form ?? "ohne") as "AHS" | "HTL" | "HAK" | "ohne" } : null,
      gemeldetAm: iso(m.am),
      status: m.status === "neu" ? ("offen" as const) : ("entschieden" as const),
      vorpruefungGesperrt: m.quelle === "vorpruefung",
      adminPfad: `/admin/meldungen#meldung-${m.id}`,
    })),
  };
}

// ---------- Schulen ----------

export async function schulAnfragen(): Promise<SchulAnfragen> {
  const r = await db.execute<{ id: number; schule: string; ort: string; name: string; rolle: string; email: string; nachricht: string; am: Date; schule_id: number | null; bundesland: string | null }>(sql`
    select a.id, a.schule, a.ort, a.name, a.rolle, a.email, a.nachricht, a.erstellt_am as am,
           (select s.id from schule s where lower(s.name) = lower(a.schule) limit 1) as schule_id,
           (select s.bundesland from schule s where lower(s.name) = lower(a.schule) limit 1) as bundesland
    from schul_anfrage a where a.status <> 'erledigt' order by a.erstellt_am desc limit 200`);
  return {
    anfragen: r.rows
      .filter((a) => MAIL.test(a.email) && a.email.length <= 200)
      .map((a) => ({
        id: String(a.id),
        schule: a.schule.slice(0, 160),
        ort: a.ort.slice(0, 100),
        schulform: crmForm(a.schule),
        bundesland: (a.bundesland ?? "").slice(0, 40),
        ansprechperson: a.name.slice(0, 100),
        funktion: a.rolle.slice(0, 100),
        kontaktMail: a.email,
        nachricht: a.nachricht.slice(0, 1000),
        klassen: null,
        eingang: iso(a.am),
        preppedSchuleId: a.schule_id ? String(a.schule_id) : null,
      })),
  };
}

/** Lizenz einer Schule = Plan-Zuweisung für die Schule (lib/plaene.ts). Ohne Ende (bis = leer) gibt es kein Datum. */
export async function schulZugaenge(): Promise<SchulZugaenge> {
  return alsSystem(async () => {
    const r = await db.execute<{ id: number; name: string; schultyp: string; schulart: string; code: string | null; klassen: string; lizenz: string | null; gesamt: string; aktiv: string }>(sql`
      select s.id, s.name, s.schultyp, s.schulart, s.code,
        (select count(*) from klasse k where k.schule_id = s.id and k.demo_welt is null)::text as klassen,
        (select case when bool_or(z.bis is null) then null else to_char(max(z.bis) at time zone ${sql.raw(`'${WIEN}'`)}, 'YYYY-MM-DD') end
           from plan_zuweisung z where z.ziel_art = 'schule' and z.ziel_id = s.id::text) as lizenz,
        (select count(*) from schul_mitglied m where m.schule_id = s.id)::text as gesamt,
        (select count(*) from schul_mitglied m join "user" u on u.id = m.user_id
          where m.schule_id = s.id and greatest(u.last_login_at, (select max(se.updated_at) from session se where se.user_id = u.id)) >= now() - interval '30 days')::text as aktiv
      from schule s
      where s.status in ('aktiv', 'pilot', 'partner', 'zahlend') or exists (select 1 from plan_zuweisung z where z.ziel_art = 'schule' and z.ziel_id = s.id::text)
      order by s.name limit 500`);
    return {
      schulen: r.rows.map((s) => ({
        id: String(s.id),
        name: s.name.slice(0, 160),
        form: crmForm(`${s.name} ${s.schultyp} ${s.schulart}`),
        zugangscode: (s.code ?? "").slice(0, 40),
        klassen: zahl(s.klassen),
        lizenzBis: s.lizenz,
        nutzerAktiv: zahl(s.aktiv),
        nutzerGesamt: zahl(s.gesamt),
      })),
    };
  });
}

// ---------- Wünsche ----------

/**
 * Wünsche an die Plattform (nicht die an Kurse oder Gruppen), anonym: Text, Rolle, Stimmen, Zeit.
 * Vorsicht bei Minderjährigen: Texte von Schüler:innen erscheinen erst, wenn die Person „mindestens 14“ bestätigt hat.
 */
export async function wuensche(): Promise<PreppedWuensche> {
  const r = await db.execute<{ id: number; text: string; rolle: string | null; stimmen: string; am: Date }>(sql`
    select w.id, w.text, u.role as rolle, (select count(*) from wunsch_stimme s where s.wunsch_id = w.id)::text as stimmen, w.erstellt_am as am
    from wunsch w left join "user" u on u.id = w.user_id
    where w.klasse_id is null and w.kurs_id is null and w.status = 'offen'
      and (w.user_id is null or u.role in ('lehrkraft', 'admin') or u.mind14 is true)
    order by w.erstellt_am desc limit 500`);
  return {
    wuensche: r.rows.map((w) => ({
      id: String(w.id),
      text: w.text.slice(0, 600),
      rolle: w.rolle === "lehrkraft" ? ("lehrkraft" as const) : w.rolle === "mitglied" ? ("schueler" as const) : ("unbekannt" as const),
      stimmen: zahl(w.stimmen),
      zeit: iso(w.am),
    })),
  };
}

// ---------- Umfragen ----------

/**
 * Umfragen: Prepped kennt nur feste Stellen für Mini-Umfragen im Code (lib/umfragen-stellen.ts), keine frei angelegten
 * Umfragen mit Auslösern und Zielgruppen wie im Vertrag. Darum ehrlich eine leere Liste; die Aktionen lehnen mit einem
 * deutschen Satz ab (lib/hq/aktionen.ts). Ein Vorschlag zum Weiterbauen steht in docs/hq-schnittstelle.md.
 */
export async function umfragen(): Promise<PreppedUmfragen> {
  return { umfragen: [] };
}
