import "server-only";
import { and, desc, eq, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { schulMitglied, schule, schulverzeichnisImport, user } from "@/lib/db/schema";
import { kurzIdLesen } from "@/lib/kurz-id";
import {
  AKTIV_TAGE,
  aktiveSchuelerProSchule,
  domainsAus,
  freierSlug,
  type Schule,
  SCHUL_STATUS,
  type SchulStatus,
  schulenSuchen,
  schuleBeitreten,
  STATUS_TEXT,
  type SchulTreffer,
  schwelleLesen,
} from "@/lib/schulen";

/**
 * Admin → Schulen (Etappe 2, docs/plan-mega.md): „Schulen nach aktiven Schülern“ mit CSV-Export, Hinweis bei der
 * Schwelle, „Schule kontaktieren“ (Mailvorlage nur mit Zahlen), Schule anlegen/bearbeiten, Schul-Admin zuweisen.
 * An der Schwelle bekommt nur der Admin einen Hinweis – an die Schule geht nie automatisch etwas.
 */

export const BUNDESLAENDER = ["Burgenland", "Kärnten", "Niederösterreich", "Oberösterreich", "Salzburg", "Steiermark", "Tirol", "Vorarlberg", "Wien"] as const;
export const SCHULTYPEN = ["AHS", "BHS", "MS", "PTS", "BMS", "Berufsschule", "Privatschule", "Sonstige"] as const;
/** Diese Subdomains sind für Prepped selbst reserviert */
const RESERVIERTE_SUBDOMAINS = new Set(["www", "app", "admin", "api", "mail", "smtp", "static", "cdn", "schule", "schulen", "hilfe", "status", "demo", "test", "dev"]);

export type SchulZeile = Pick<Schule, "id" | "kurzId" | "slug" | "skz" | "name" | "ort" | "plz" | "bundesland" | "schultyp" | "status" | "offiziell"> & {
  mitglieder: number;
  aktive: number;
  ueber: boolean;
};

export type SchulFilter = { q?: string; status?: string; ueber?: boolean };

/**
 * Alle Schulen, an denen Prepped benutzt wird (Status ≠ verzeichnis oder mit Mitgliedern), nach aktiven Schülern sortiert.
 * Nebenbei: inoffizielle Schulen über der Schwelle werden „aktiv“ (billig und idempotent; nie zurück, nie offiziell).
 */
export async function schulenNachAktiven(filter: SchulFilter = {}): Promise<{ zeilen: SchulZeile[]; schwelle: number }> {
  const [schwelle, aktiv] = await Promise.all([schwelleLesen(), aktiveSchuelerProSchule()]);
  const hoch = [...aktiv].filter(([, n]) => n >= schwelle).map(([id]) => id);
  if (hoch.length) await db.update(schule).set({ status: "aktiv" }).where(and(inArray(schule.id, hoch), eq(schule.status, "inoffiziell")));

  const bedingungen = [or(ne(schule.status, "verzeichnis"), sql`exists (select 1 from schul_mitglied m where m.schule_id = ${schule.id})`)];
  const q = (filter.q ?? "").trim().slice(0, 100).replace(/[%_\\]/g, "");
  // Etappe 8: auch die S-ID (S-R3D7KV, Groß/klein egal)
  const kurz = kurzIdLesen(q);
  const perKurz = kurz && (!kurz.art || kurz.art === "S") ? eq(schule.kurzId, kurz.id) : undefined;
  if (q) bedingungen.push(or(ilike(schule.name, `%${q}%`), ilike(schule.ort, `%${q}%`), ilike(schule.plz, `${q}%`), eq(schule.skz, q), perKurz));
  if (filter.status && (SCHUL_STATUS as readonly string[]).includes(filter.status)) bedingungen.push(eq(schule.status, filter.status));
  const roh = await db
    .select({
      id: schule.id,
      kurzId: schule.kurzId,
      slug: schule.slug,
      skz: schule.skz,
      name: schule.name,
      ort: schule.ort,
      plz: schule.plz,
      bundesland: schule.bundesland,
      schultyp: schule.schultyp,
      status: schule.status,
      offiziell: schule.offiziell,
      mitglieder: sql<number>`(select count(*)::int from schul_mitglied m join "user" u on u.id = m.user_id where m.schule_id = "schule"."id" and u.demo_welt is null)`,
    })
    .from(schule)
    .where(and(...bedingungen));
  const zeilen = roh
    .map((z) => {
      const aktive = aktiv.get(z.id) ?? 0;
      return { ...z, aktive, ueber: aktive >= schwelle };
    })
    .filter((z) => !filter.ueber || z.ueber)
    .sort((a, b) => b.aktive - a.aktive || b.mitglieder - a.mitglieder || a.name.localeCompare(b.name, "de"));
  return { zeilen, schwelle };
}

/** Für „Zu tun“: Schulen über der Schwelle, die noch nicht offiziell sind (inoffiziell/aktiv) */
export async function schulenUeberSchwelle(): Promise<number> {
  const [schwelle, aktiv] = await Promise.all([schwelleLesen(), aktiveSchuelerProSchule()]);
  const ids = [...aktiv].filter(([, n]) => n >= schwelle).map(([id]) => id);
  if (!ids.length) return 0;
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schule)
    .where(and(inArray(schule.id, ids), inArray(schule.status, ["inoffiziell", "aktiv"])));
  return z?.n ?? 0;
}

/** Zahlen oben auf der Seite: Verzeichnis, benutzte Schulen, letzter Import */
export async function verzeichnisUeberblick() {
  const [[z], importe] = await Promise.all([
    db
      .select({
        verzeichnis: sql<number>`count(*) filter (where ${schule.skz} is not null and ${schule.aufgelassenAm} is null)::int`,
        aufgelassen: sql<number>`count(*) filter (where ${schule.aufgelassenAm} is not null)::int`,
      })
      .from(schule),
    db.select().from(schulverzeichnisImport).orderBy(desc(schulverzeichnisImport.am)).limit(3),
  ]);
  return { imVerzeichnis: z?.verzeichnis ?? 0, aufgelassen: z?.aufgelassen ?? 0, importe };
}

/* ---------- CSV (nur Schul-Daten und Zahlen, keine Personen) ---------- */

function csvFeld(w: string | number | boolean | null | undefined): string {
  let t = w === null || w === undefined ? "" : typeof w === "boolean" ? (w ? "ja" : "nein") : String(w);
  // keine Formeln in Excel (=, +, -, @ am Anfang)
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** CSV für Excel in Österreich: UTF-8 mit BOM, Strichpunkt als Trenner, Zeilenende CRLF */
export function schulenCsv(zeilen: SchulZeile[]): string {
  const kopf = ["SKZ", "Name", "Ort", "PLZ", "Bundesland", "Schultyp", "Status", "offiziell", "Mitglieder", `aktive Schüler ${AKTIV_TAGE} Tage`];
  const daten = zeilen.map((z) =>
    [z.skz, z.name, z.ort, z.plz, z.bundesland, z.schultyp, STATUS_TEXT[z.status as SchulStatus] ?? z.status, z.offiziell, z.mitglieder, z.aktive].map(csvFeld).join(";"),
  );
  return "﻿" + [kopf.map(csvFeld).join(";"), ...daten].join("\r\n") + "\r\n";
}

/* ---------- Eine Schule ---------- */

/** Mitglieder nach Rolle, aktive Schüler und seit wann Prepped an der Schule benutzt wird (nur Zahlen) */
export async function schulZahlen(schuleId: number) {
  const [rollen, [seit], aktiv] = await Promise.all([
    db
      .select({ rolle: schulMitglied.rolle, n: sql<number>`count(*)::int` })
      .from(schulMitglied)
      .innerJoin(user, eq(user.id, schulMitglied.userId))
      .where(and(eq(schulMitglied.schuleId, schuleId), isNull(user.demoWelt)))
      .groupBy(schulMitglied.rolle),
    db
      .select({ am: sql<Date | null>`min(${schulMitglied.erstelltAm})` })
      .from(schulMitglied)
      .where(eq(schulMitglied.schuleId, schuleId)),
    aktiveSchuelerProSchule(),
  ]);
  const proRolle = Object.fromEntries(rollen.map((r) => [r.rolle, r.n])) as Record<string, number>;
  const am = seit?.am ? new Date(seit.am) : null;
  return { proRolle, mitglieder: rollen.reduce((s, r) => s + r.n, 0), aktive: aktiv.get(schuleId) ?? 0, seit: am };
}

/** Vorlage für „Schule kontaktieren“ – freundlich, nur Zahlen, keine Namen. Wird nie automatisch verschickt. */
export function kontaktVorlage(s: Pick<Schule, "name">, z: { mitglieder: number; aktive: number; seit: Date | null }, adresse: string) {
  const seitText = z.seit ? z.seit.toLocaleDateString("de-AT", { month: "long", year: "numeric", timeZone: "Europe/Vienna" }) : null;
  const betreff = `Prepped an der ${s.name}: ${z.aktive} Schüler:innen lernen schon damit`;
  const text = [
    "Sehr geehrte Damen und Herren,",
    "",
    `wir melden uns von Prepped (${adresse}), einer Lernplattform für Schülerinnen und Schüler in Österreich.`,
    "",
    `An Ihrer Schule nutzen ${z.mitglieder === 1 ? "eine Person" : `${z.mitglieder} Personen`} Prepped${seitText ? ` – die ersten seit ${seitText}` : ""}. ` +
      `In den letzten ${AKTIV_TAGE} Tagen ${z.aktive === 1 ? "war eine Schülerin bzw. ein Schüler" : `waren ${z.aktive} Schülerinnen und Schüler`} aktiv.`,
    "",
    "Gerne würden wir Ihnen zeigen, was Ihre Schule davon hat: Als Pilotschule bekommt sie eine eigene Seite mit Logo, " +
      "eine Verwaltung für die Schule (Lehrkräfte, Klassen, Einstellungen zu KI und Löschfristen) und einen direkten Draht zu uns.",
    "",
    "Hätten Sie Zeit für ein kurzes Gespräch (gerne auch online)? Antworten Sie einfach auf diese Nachricht.",
    "",
    "Personenbezogene Daten geben wir dabei nicht weiter – deshalb nennen wir bewusst nur Zahlen.",
    "",
    "Mit freundlichen Grüßen",
    "Ihr Prepped-Team",
  ].join("\n");
  return { betreff, text };
}

export type SchulDaten = {
  name: string;
  ort: string;
  plz: string;
  strasse: string;
  bundesland: string;
  schultyp: string;
  status: SchulStatus;
  offiziell: boolean;
  subdomain: string;
  mailDomains: string;
};

/** Subdomain prüfen: klein, a–z/0–9/-, nicht reserviert, noch frei. "" = keine. */
export async function subdomainPruefen(sub: string, schuleId: number | null): Promise<{ wert: string | null } | { fehler: string }> {
  const s = sub.trim();
  if (!s) return { wert: null };
  if (s !== s.toLowerCase()) return { fehler: "Die Subdomain bitte nur in Kleinbuchstaben." };
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(s)) return { fehler: "Die Subdomain darf nur a–z, 0–9 und Bindestriche enthalten (nicht am Anfang oder Ende)." };
  if (RESERVIERTE_SUBDOMAINS.has(s)) return { fehler: `Die Subdomain „${s}“ ist für Prepped reserviert.` };
  const [da] = await db.select({ id: schule.id, name: schule.name }).from(schule).where(eq(schule.subdomain, s));
  if (da && da.id !== schuleId) return { fehler: `Die Subdomain „${s}“ hat schon ${da.name}.` };
  return { wert: s };
}

/** Schule bearbeiten (Admin). Der Schalter „offiziell“ ist unabhängig vom Status (Logo, Akzentfarbe, Schul-Admin). */
export async function schuleSpeichern(id: number, d: SchulDaten): Promise<{ ok: true } | { ok: false; fehler: string }> {
  const sub = await subdomainPruefen(d.subdomain, id);
  if ("fehler" in sub) return { ok: false, fehler: sub.fehler };
  const domains = domainsAus(d.mailDomains);
  await db
    .update(schule)
    .set({
      name: d.name,
      ort: d.ort,
      plz: d.plz,
      strasse: d.strasse,
      // von Hand geändert → gilt als gepflegt, der BEV-Abgleich überschreibt sie nicht mehr
      adresseStand: sql`case when ${schule.strasse} = ${d.strasse} and ${schule.plz} = ${d.plz} then ${schule.adresseStand} else null end`,
      bundesland: d.bundesland,
      schultyp: d.schultyp,
      status: d.status,
      offiziell: d.offiziell,
      subdomain: sub.wert,
      mailDomains: domains,
    })
    .where(eq(schule.id, id));
  return { ok: true };
}

/** Neue Schule, die nicht im Verzeichnis steht (z. B. Privatschule): Status „inoffiziell“ */
export async function schuleNeuAnlegen(d: Pick<SchulDaten, "name" | "ort" | "plz" | "strasse" | "bundesland" | "schultyp">): Promise<number> {
  const slug = await freierSlug(d.name, d.ort);
  const [neu] = await db
    .insert(schule)
    .values({ slug, name: d.name, ort: d.ort, plz: d.plz, strasse: d.strasse, bundesland: d.bundesland, schultyp: d.schultyp, status: "inoffiziell", offiziell: false })
    .returning({ id: schule.id });
  return neu.id;
}

/** Passende Schulen zu einer Anfrage (Name + Ort, sonst nur Name) – höchstens 5 */
export async function schulenZuAnfrage(name: string, ort: string): Promise<SchulTreffer[]> {
  const mitOrt = ort.trim() ? await schulenSuchen(`${name} ${ort}`, 5) : [];
  const nurName = await schulenSuchen(name, 5);
  const gesehen = new Set<number>();
  return [...mitOrt, ...nurName].filter((s) => !gesehen.has(s.id) && gesehen.add(s.id)).slice(0, 5);
}

/* ---------- Schul-Admin ---------- */

/** Person finden: Benutzername, Nummer (#1042 oder 1042) oder E-Mail. Demo-Accounts nie. */
export async function personFinden(eingabe: string): Promise<{ id: string; benutzername: string | null; nummer: number } | null> {
  const t = eingabe.trim().slice(0, 200);
  if (!t) return null;
  const nr = /^#?(\d{1,9})$/.exec(t);
  const bedingung = nr ? eq(user.nummer, Number(nr[1])) : t.includes("@") ? sql`lower(${user.email}) = ${t.toLowerCase()}` : sql`lower(${user.username}) = ${t.toLowerCase()}`;
  const [u] = await db
    .select({ id: user.id, benutzername: user.username, nummer: user.nummer })
    .from(user)
    .where(and(bedingung, isNull(user.demoWelt)));
  return u ?? null;
}

/** Person als Schul-Admin dieser Schule eintragen (vom Admin bestätigt) */
export async function schulAdminSetzen(schuleId: number, userId: string) {
  return schuleBeitreten(userId, schuleId, { rolle: "schul_admin", bestaetigt: "admin" });
}
