import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { schule, schulMitglied, user } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Schulen (Etappe 2, docs/plan-mega.md): Verzeichnis, Mitgliedschaften, Bestätigung, Schul-Admins, Aussehen.
 *
 * Status einer Schule:
 *   verzeichnis  – nur aus dem Schulverzeichnis, noch niemand von Prepped dort
 *   inoffiziell  – Schüler nutzen Prepped (öffentliche Seite /schule/<slug> mit Hinweis, noindex, kein Logo)
 *   aktiv        – über der Schwelle aktiver Schüler (Hinweis an den Admin, sonst wie inoffiziell)
 *   pilot | partner | zahlend – offizielle Schule (offiziell = true): Logo, Akzentfarbe, Schul-Admin, später Subdomain
 *
 * Aussehen: Das Grunddesign (Stil „Checkliste“) bleibt für alle gleich. Offizielle Schulen bringen nur Name, Logo und
 * eine Akzentfarbe mit (lib/stile schulAkzent – zu helle Farben werden für die Lesbarkeit angepasst).
 */

export type Schule = typeof schule.$inferSelect;
export type SchulRolle = "schueler" | "lehrkraft" | "schul_admin" | "botschafter";
export type Bestaetigung = "mail_domain" | "code" | "lehrkraft" | "admin";

export const SCHUL_ROLLEN: Record<SchulRolle, string> = {
  schueler: "Schüler:in",
  lehrkraft: "Lehrkraft",
  schul_admin: "Schul-Admin",
  botschafter: "Botschafter:in",
};

export const SCHUL_STATUS = ["verzeichnis", "inoffiziell", "aktiv", "pilot", "partner", "zahlend"] as const;
export type SchulStatus = (typeof SCHUL_STATUS)[number];
export const STATUS_TEXT: Record<SchulStatus, string> = {
  verzeichnis: "Nur im Verzeichnis",
  inoffiziell: "Inoffiziell",
  aktiv: "Aktiv (über der Schwelle)",
  pilot: "Pilotschule",
  partner: "Partnerschule",
  zahlend: "Schul-Plan",
};
/** Diese Stati gelten als offizielle Schule (zusammen mit offiziell = true) */
export const OFFIZIELLE_STATUS: SchulStatus[] = ["pilot", "partner", "zahlend"];

/* ---------- Einstellungen der Plattform ---------- */

const SCHWELLE_SCHLUESSEL = "schule_schwelle_aktive";
export const STANDARD_SCHWELLE = 30;
/** „aktiv“ = in so vielen Tagen angemeldet oder etwas getan */
export const AKTIV_TAGE = 30;

/** Ab wie vielen aktiven Schülern (in 30 Tagen) der Admin einen Hinweis bekommt (Admin → Schulen) */
export async function schwelleLesen(): Promise<number> {
  const w = Number.parseInt((await lesen(SCHWELLE_SCHLUESSEL)) ?? "", 10);
  return Number.isFinite(w) && w > 0 ? w : STANDARD_SCHWELLE;
}
export async function schwelleSetzen(n: number) {
  await schreiben(SCHWELLE_SCHLUESSEL, String(Math.max(1, Math.min(100000, Math.round(n)))));
}

/* ---------- Hilfen ---------- */

/** URL-Teil aus einem Namen: „BRG Wien 18, Schopenhauerstraße“ → „brg-wien-18-schopenhauerstrasse“ */
export function slugAus(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

/** Freier Slug für eine neue Schule (Name, bei Bedarf mit Ort, dann mit Zahl) */
export async function freierSlug(name: string, ort = ""): Promise<string> {
  const basis = slugAus(name) || "schule";
  const kandidaten = [basis, ort ? `${basis}-${slugAus(ort)}` : null].filter((x): x is string => Boolean(x));
  for (const k of kandidaten) {
    const [da] = await db.select({ id: schule.id }).from(schule).where(eq(schule.slug, k));
    if (!da) return k;
  }
  for (let i = 2; i < 1000; i++) {
    const k = `${kandidaten.at(-1)}-${i}`;
    const [da] = await db.select({ id: schule.id }).from(schule).where(eq(schule.slug, k));
    if (!da) return k;
  }
  return `${basis}-${randomBytes(3).toString("hex")}`;
}

/** Mail-Domains normalisieren: „@Schule.at, schule.at“ → ["schule.at"] */
export function domainsAus(text: string | string[]): string[] {
  const roh = Array.isArray(text) ? text : text.split(/[\s,;]+/);
  const gut = roh
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter((d) => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) && d.length <= 120);
  return [...new Set(gut)].slice(0, 10);
}

/** Domain einer Mail-Adresse („max@schule.at“ → „schule.at“) */
export function mailDomain(email: string | null | undefined): string {
  const at = (email ?? "").lastIndexOf("@");
  return at < 0 ? "" : (email ?? "").slice(at + 1).trim().toLowerCase();
}

/** Passt die Mail-Adresse zu einer Domain der Schule (genau oder als Subdomain, z. B. schueler.schule.at)? */
export function mailPasst(email: string | null | undefined, domains: string[]): boolean {
  const d = mailDomain(email);
  return Boolean(d) && domains.some((x) => d === x || d.endsWith("." + x));
}

/** Neuer Schul-Code (gut lesbar, ohne 0/O/1/l) */
export function neuerSchulCode(): string {
  const z = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = randomBytes(8);
  return "s-" + Array.from(b, (x) => z[x % z.length]).join("");
}

/** Gültige Akzentfarbe (#rrggbb) oder null */
export function farbeOderNull(f: string | null | undefined): string | null {
  const t = (f ?? "").trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(t) ? t : null;
}

/** Ist das eine offizielle Schule (Logo, Akzentfarbe, Schul-Admin)? */
export function istOffiziell(s: Pick<Schule, "offiziell">): boolean {
  return s.offiziell;
}

/* ---------- Lesen ---------- */

export type SchulTreffer = Pick<Schule, "id" | "slug" | "name" | "ort" | "plz" | "bundesland" | "schultyp" | "offiziell" | "status">;
const TREFFER = {
  id: schule.id,
  slug: schule.slug,
  name: schule.name,
  ort: schule.ort,
  plz: schule.plz,
  bundesland: schule.bundesland,
  schultyp: schule.schultyp,
  offiziell: schule.offiziell,
  status: schule.status,
};

/**
 * Schule suchen (Name, Ort, PLZ oder Schulkennzahl) – für Registrierung und Konto. Aufgelassene Schulen nicht.
 * Jedes Wort muss irgendwo vorkommen („brg wien“ findet „BRG 18 … Wien“).
 */
export async function schulenSuchen(q: string, grenze = 15): Promise<SchulTreffer[]> {
  const woerter = q
    .trim()
    .slice(0, 100)
    .split(/\s+/)
    .map((w) => w.replace(/[%_\\]/g, ""))
    .filter((w) => w.length >= 1)
    .slice(0, 6);
  if (!woerter.length || q.trim().length < 2) return [];
  const bedingungen = woerter.map((w) =>
    or(ilike(schule.name, `%${w}%`), ilike(schule.ort, `%${w}%`), ilike(schule.plz, `${w}%`), eq(schule.skz, w)),
  );
  return db
    .select(TREFFER)
    .from(schule)
    .where(and(isNull(schule.aufgelassenAm), ...bedingungen))
    // offizielle und schon genutzte Schulen zuerst, dann nach Name
    .orderBy(sql`case when ${schule.offiziell} then 0 when ${schule.status} <> 'verzeichnis' then 1 else 2 end`, asc(schule.name))
    .limit(Math.max(1, Math.min(50, grenze)));
}

export async function schuleZuSlug(slug: string): Promise<Schule | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const [s] = await db.select().from(schule).where(eq(schule.slug, slug));
  return s ?? null;
}

export async function schuleZuId(id: number): Promise<Schule | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const [s] = await db.select().from(schule).where(eq(schule.id, id));
  return s ?? null;
}

/** Offizielle Schule zur Subdomain (<subdomain>.prepped.at) – für den Zertifikats-Eingang */
export async function schuleZuSubdomain(sub: string): Promise<Schule | null> {
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(sub)) return null;
  const [s] = await db
    .select()
    .from(schule)
    .where(and(eq(schule.subdomain, sub), eq(schule.offiziell, true)));
  return s ?? null;
}

/* ---------- Mitgliedschaften ---------- */

export type MeineSchule = {
  schule: Schule;
  rolle: SchulRolle;
  bestaetigtDurch: Bestaetigung | null;
  bestaetigtAm: Date | null;
  haupt: boolean;
};

/** Alle Schulen einer Person (Hauptschule zuerst) */
export async function schulenDerPerson(userId: string): Promise<MeineSchule[]> {
  const [u] = await db.select({ haupt: user.hauptSchuleId }).from(user).where(eq(user.id, userId));
  const zeilen = await db
    .select({ s: schule, m: schulMitglied })
    .from(schulMitglied)
    .innerJoin(schule, eq(schule.id, schulMitglied.schuleId))
    .where(eq(schulMitglied.userId, userId))
    .orderBy(asc(schule.name));
  return zeilen
    .map((z) => ({
      schule: z.s,
      rolle: z.m.rolle as SchulRolle,
      bestaetigtDurch: (z.m.bestaetigtDurch as Bestaetigung | null) ?? null,
      bestaetigtAm: z.m.bestaetigtAm,
      haupt: z.s.id === u?.haupt,
    }))
    .sort((a, b) => Number(b.haupt) - Number(a.haupt));
}

/** Ids der Schulen einer Person (für Zugriffsprüfungen und RLS) */
export async function schulIdsDerPerson(userId: string): Promise<number[]> {
  const z = await db.select({ id: schulMitglied.schuleId }).from(schulMitglied).where(eq(schulMitglied.userId, userId));
  return z.map((x) => x.id);
}

export async function rolleAnSchule(schuleId: number, userId: string): Promise<SchulRolle | null> {
  const [m] = await db
    .select({ rolle: schulMitglied.rolle })
    .from(schulMitglied)
    .where(and(eq(schulMitglied.schuleId, schuleId), eq(schulMitglied.userId, userId)));
  return (m?.rolle as SchulRolle) ?? null;
}

/** Darf diese Person die Schule verwalten? Plattform-Admin immer, sonst nur Schul-Admins dieser Schule. */
export async function darfSchuleVerwalten(ich: Pick<AktuellerNutzer, "id" | "rolle" | "demo">, schuleId: number): Promise<boolean> {
  if (ich.demo) return false;
  if (ich.rolle === "admin") return true;
  return (await rolleAnSchule(schuleId, ich.id)) === "schul_admin";
}

/**
 * Person einer Schule zuordnen (oder Rolle/Bestätigung nachtragen). Bestätigt wird automatisch, wenn die Mail-Adresse
 * zur Schule passt oder der Schul-Code stimmt. Hat die Person noch keine Hauptschule, wird es diese.
 * Eine bestehende Bestätigung geht dabei nie verloren, eine höhere Rolle (Schul-Admin) auch nicht.
 */
export async function schuleBeitreten(
  userId: string,
  schuleId: number,
  opt: { rolle?: SchulRolle; email?: string | null; code?: string | null; bestaetigt?: Bestaetigung | null } = {},
): Promise<{ ok: true; bestaetigt: Bestaetigung | null } | { ok: false; fehler: string }> {
  const s = await schuleZuId(schuleId);
  if (!s) return { ok: false, fehler: "Diese Schule gibt es nicht." };
  if (s.aufgelassenAm) return { ok: false, fehler: "Diese Schule gibt es laut Schulverzeichnis nicht mehr." };
  let bestaetigt: Bestaetigung | null = opt.bestaetigt ?? null;
  const code = (opt.code ?? "").trim().toLowerCase();
  if (code) {
    if (!s.code || code !== s.code.toLowerCase()) return { ok: false, fehler: "Der Schul-Code stimmt nicht." };
    bestaetigt ??= "code";
  }
  if (!bestaetigt && mailPasst(opt.email, s.mailDomains)) bestaetigt = "mail_domain";

  const vorher = await db
    .select()
    .from(schulMitglied)
    .where(and(eq(schulMitglied.schuleId, schuleId), eq(schulMitglied.userId, userId)));
  const alt = vorher[0];
  const rolle: SchulRolle = alt?.rolle === "schul_admin" ? "schul_admin" : (opt.rolle ?? (alt?.rolle as SchulRolle) ?? "schueler");
  const best = (alt?.bestaetigtDurch as Bestaetigung | null) ?? bestaetigt;
  const am = alt?.bestaetigtAm ?? (bestaetigt ? new Date() : null);
  await db
    .insert(schulMitglied)
    .values({ schuleId, userId, rolle, bestaetigtDurch: best, bestaetigtAm: am })
    .onConflictDoUpdate({ target: [schulMitglied.schuleId, schulMitglied.userId], set: { rolle, bestaetigtDurch: best, bestaetigtAm: am } });
  await db.update(user).set({ hauptSchuleId: schuleId }).where(and(eq(user.id, userId), isNull(user.hauptSchuleId)));
  // eine Schule aus dem Verzeichnis wird mit der ersten Person „inoffiziell“ (bekommt ihre öffentliche Seite)
  if (s.status === "verzeichnis") await db.update(schule).set({ status: "inoffiziell" }).where(and(eq(schule.id, schuleId), eq(schule.status, "verzeichnis")));
  return { ok: true, bestaetigt: best };
}

/** Schule verlassen. War es die Hauptschule, wird eine andere (oder keine) die Hauptschule. */
export async function schuleVerlassen(userId: string, schuleId: number) {
  await db.delete(schulMitglied).where(and(eq(schulMitglied.schuleId, schuleId), eq(schulMitglied.userId, userId)));
  const [u] = await db.select({ haupt: user.hauptSchuleId }).from(user).where(eq(user.id, userId));
  if (u?.haupt === schuleId) {
    const [andere] = await db.select({ id: schulMitglied.schuleId }).from(schulMitglied).where(eq(schulMitglied.userId, userId)).limit(1);
    await db.update(user).set({ hauptSchuleId: andere?.id ?? null }).where(eq(user.id, userId));
  }
}

/** Hauptschule wählen (muss eine der eigenen Schulen sein; null = ohne Schule) */
export async function hauptSchuleSetzen(userId: string, schuleId: number | null): Promise<boolean> {
  if (schuleId !== null && !(await rolleAnSchule(schuleId, userId))) return false;
  await db.update(user).set({ hauptSchuleId: schuleId }).where(eq(user.id, userId));
  return true;
}

/** Mitglieder einer Schule (für Schul-Admin und Admin) */
export async function mitgliederDerSchule(schuleId: number) {
  return db
    .select({
      id: user.id,
      benutzername: user.username,
      vorname: user.vorname,
      nachname: user.nachname,
      nummer: user.nummer,
      email: user.email,
      rolle: schulMitglied.rolle,
      bestaetigtDurch: schulMitglied.bestaetigtDurch,
      bestaetigtAm: schulMitglied.bestaetigtAm,
      seit: schulMitglied.erstelltAm,
      zuletzt: user.lastLoginAt,
    })
    .from(schulMitglied)
    .innerJoin(user, eq(user.id, schulMitglied.userId))
    .where(eq(schulMitglied.schuleId, schuleId))
    .orderBy(asc(user.nachname), asc(user.vorname));
}

/** Rolle/Bestätigung einer Person an der Schule setzen (Schul-Admin oder Admin) */
export async function mitgliedSetzen(schuleId: number, userId: string, aenderung: { rolle?: SchulRolle; bestaetigt?: Bestaetigung | null }) {
  const set: Partial<typeof schulMitglied.$inferInsert> = {};
  if (aenderung.rolle) set.rolle = aenderung.rolle;
  if (aenderung.bestaetigt !== undefined) {
    set.bestaetigtDurch = aenderung.bestaetigt;
    set.bestaetigtAm = aenderung.bestaetigt ? new Date() : null;
  }
  if (!Object.keys(set).length) return;
  await db.update(schulMitglied).set(set).where(and(eq(schulMitglied.schuleId, schuleId), eq(schulMitglied.userId, userId)));
}

/* ---------- Aktive Schüler ---------- */

/**
 * Aktive Schüler pro Schule: Schüler (Rolle an der Schule), die sich in den letzten 30 Tagen angemeldet haben oder deren
 * Sitzung in der Zeit benutzt wurde. Liefert schuleId → Anzahl.
 */
export async function aktiveSchuelerProSchule(tage = AKTIV_TAGE): Promise<Map<number, number>> {
  const r = await db.execute<{ schule_id: number; n: string }>(sql`
    select m.schule_id, count(distinct m.user_id)::text as n
    from schul_mitglied m
    join "user" u on u.id = m.user_id
    where m.rolle = 'schueler' and u.demo_welt is null
      and (u.last_login_at > now() - make_interval(days => ${tage})
           or exists (select 1 from session se where se.user_id = u.id and se.updated_at > now() - make_interval(days => ${tage})))
    group by m.schule_id`);
  return new Map(r.rows.map((z) => [Number(z.schule_id), Number(z.n)]));
}

/* ---------- Aussehen ---------- */

export type SchulMarke = { name: string; slug: string; logo: string | null; akzentfarbe: string | null };

/**
 * Name, Logo und Akzentfarbe der Hauptschule – nur für offizielle Schulen. Inoffizielle Schulen bekommen kein Logo
 * und keine Farbe (keine fremden Logos ohne Erlaubnis der Schule).
 */
export async function schulMarke(userId: string): Promise<SchulMarke | null> {
  const [z] = await db
    .select({ name: schule.name, slug: schule.slug, logo: schule.logo, farbe: schule.akzentfarbe, offiziell: schule.offiziell })
    .from(user)
    .innerJoin(schule, eq(schule.id, user.hauptSchuleId))
    .where(eq(user.id, userId));
  if (!z?.offiziell) return null;
  return { name: z.name, slug: z.slug, logo: z.logo, akzentfarbe: farbeOderNull(z.farbe) };
}
