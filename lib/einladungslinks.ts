import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { schulMitglied, user } from "@/lib/db/schema";
import { codeNormalisieren, codeZufall } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import { personZuBenutzername } from "@/lib/benutzername";
import { einladungWerten } from "@/lib/einladen-programm";
import { geraetLesen } from "@/lib/geraet-merken";
import { personInSchule, schulNameSql, type SchulWahlWert } from "@/lib/schul-filter";

/**
 * Etappe 5 (Schalter „einladungslinks“): persönlicher Einladungslink /e/<code> für jede Person.
 *   - Der Code (8 Zeichen ohne Verwechsler, wie die Plus-Codes) entsteht beim ersten Anzeigen im Konto.
 *   - /e/<code> merkt sich den Code im Cookie EINLADER_COOKIE (höchstens 1 Tag) und schickt zum Registrieren
 *     (ist das Registrieren ohne Code aus, nur ein Hinweis – der Link gibt keinen Zugang, er ordnet nur zu).
 *   - Nach dem Registrieren (app/registrieren/aktionen.ts) steht in user.eingeladenVon, wer eingeladen hat.
 *   - Keine Belohnung. Ungültige Codes und Selbst-Einladungen werden still übergangen.
 * Etappe 9 (Schalter „einladen_programm“, lib/einladen-programm.ts): zusätzlich /e/<benutzername> als Wunsch-Link
 * (der Code bleibt die Kurz-Variante), Startseite „… lädt dich ein“ (/eingeladen), Bewertung beim Zuordnen.
 * Botschafter:innen (Schulrolle „botschafter“, lib/schulen.ts) sind einfach Personen, deren Einladungen die Schule sieht.
 */

export const EINLADER_COOKIE = "prepped_einlader";
/**
 * Wie lange das Cookie gilt. Es entsteht nur, wenn jemand selbst einen Einladungslink öffnet, und dient nur dazu, die
 * gewünschte Registrierung über diese Einladung abzuschließen (§ 165 Abs. 3 TKG: für den ausdrücklich gewünschten Dienst
 * nötig) – darum kurz: 1 Tag statt früher 30 Tage, nach dem Registrieren sofort gelöscht.
 */
export const EINLADER_TAGE = 1;
const CODE_LAENGE = 8;

/** Code aus der Adresse oder dem Cookie: nur Großbuchstaben/Ziffern, genau 8 Zeichen – sonst null */
export function einladeCodeAus(roh: string | null | undefined): string | null {
  const c = codeNormalisieren(String(roh ?? "").slice(0, 40));
  return c.length === CODE_LAENGE ? c : null;
}

/** Den eigenen Code lesen; gibt es noch keinen, wird einer erzeugt (erstelle = false: nur lesen, z. B. „Als Nutzer ansehen“) */
export async function einladeCodeVon(userId: string, erstelle = true): Promise<string | null> {
  const [z] = await db.select({ code: user.einladeCode }).from(user).where(eq(user.id, userId));
  if (!z) return null;
  if (z.code || !erstelle) return z.code;
  for (let versuch = 0; versuch < 5; versuch++) {
    try {
      const [neu] = await db
        .update(user)
        .set({ einladeCode: codeZufall() })
        .where(and(eq(user.id, userId), isNull(user.einladeCode)))
        .returning({ code: user.einladeCode });
      if (neu?.code) return neu.code;
      // gleichzeitig schon vergeben (zweiter Tab): den nehmen
      const [da] = await db.select({ code: user.einladeCode }).from(user).where(eq(user.id, userId));
      if (da?.code) return da.code;
    } catch {
      // Code gibt es schon bei jemand anderem (unique) – nochmal würfeln
    }
  }
  return null;
}

/** Wem gehört dieser Code? (gesperrte Konten zählen nicht) */
export async function einladerZuCode(roh: string): Promise<{ id: string; rolle: string } | null> {
  const code = einladeCodeAus(roh);
  if (!code) return null;
  const [z] = await db.select({ id: user.id, rolle: user.role, gesperrt: user.banned }).from(user).where(eq(user.einladeCode, code));
  if (!z || z.gesperrt) return null;
  return { id: z.id, rolle: z.rolle };
}

/** Gilt der Link? Es gibt den Code, und für die einladende Person ist der Schalter an. */
export async function einladerGueltig(roh: string): Promise<{ id: string; rolle: string } | null> {
  const e = await einladerZuCode(roh);
  if (!e || !(await schalterAn("einladungslinks", e))) return null;
  return e;
}

/**
 * Etappe 9: Link-Teil aus /e/<x> – zuerst der 8-stellige Code, sonst ein Benutzername (Wunsch-Link, auch ein früherer
 * Name, solange er reserviert ist). Liefert die einladende Person mit ihrem Code (der kommt ins Cookie) oder null.
 * Wunsch-Links gelten nur, wenn für die einladende Person das Programm an ist.
 */
export async function einladerAusLink(roh: string): Promise<{ id: string; rolle: string; code: string } | null> {
  const code = einladeCodeAus(roh);
  if (code) {
    const e = await einladerGueltig(code);
    if (e) return { ...e, code };
  }
  let p = await personZuBenutzername(String(roh ?? "").slice(0, 60));
  if (p && "weiter" in p) p = await personZuBenutzername(p.weiter);
  if (!p || "weiter" in p) return null;
  const [z] = await db.select({ id: user.id, rolle: user.role, gesperrt: user.banned, demo: user.demoWelt }).from(user).where(eq(user.id, p.id));
  if (!z || z.gesperrt || z.demo) return null;
  const e = { id: z.id, rolle: z.rolle };
  if (!(await schalterAn("einladungslinks", e)) || !(await schalterAn("einladen_programm", e))) return null;
  const eigener = await einladeCodeVon(z.id);
  return eigener ? { ...e, code: eigener } : null;
}

/**
 * Nach einer erfolgreichen Registrierung: Cookie lesen, Einladung zuordnen (nur einmal, nie sich selbst), Cookie löschen.
 * Fehler hier dürfen das Registrieren nie stören.
 */
export async function einladungZuordnen(neueId: string): Promise<string | null> {
  try {
    const kekse = await cookies();
    const roh = kekse.get(EINLADER_COOKIE)?.value;
    if (!roh) return null;
    // Etappe 9: wer sich auf diesem Gerät zuletzt angemeldet hat (gegen Selbst-Einladungen), bevor sich etwas ändert
    const geraet = await geraetLesen().catch(() => null);
    kekse.delete(EINLADER_COOKIE);
    const e = await einladerGueltig(roh);
    if (!e || e.id === neueId) return null;
    const [z] = await db
      .update(user)
      .set({ eingeladenVon: e.id })
      .where(and(eq(user.id, neueId), isNull(user.eingeladenVon)))
      .returning({ id: user.id });
    if (z) await einladungWerten(neueId, e.id, geraet?.benutzername ?? null);
    return z ? e.id : null;
  } catch (f) {
    console.error("[einladungslinks] zuordnen:", f);
    return null;
  }
}

/** Wie viele haben sich über den Link dieser Person angemeldet? */
export async function anzahlEingeladen(userId: string): Promise<number> {
  const [z] = await db.select({ n: sql<number>`count(*)::int` }).from(user).where(eq(user.eingeladenVon, userId));
  return z?.n ?? 0;
}

/* ------------------------------ Admin ------------------------------ */

export type EinladerZeile = { id: string; kurzId: string; benutzername: string | null; vorname: string; nachname: string; nummer: number; anzahl: number; letzte: Date | null; schule: string | null };

/** Etappe 8: Sortierung der Liste im Admin */
export const EINLADER_SORTIERUNG = ["anzahl", "letzte", "person", "schule"] as const;

/**
 * Wer hat wie viele eingeladen (Top n). Etappe 8: optional nur Einladende einer Schule (lib/schul-filter.ts) und
 * sortiert nach Anzahl (Vorgabe), letzter Einladung, Person oder Schule.
 */
export async function topEinlader(
  n = 50,
  { schule = null, nach = "anzahl", auf = false }: { schule?: SchulWahlWert; nach?: (typeof EINLADER_SORTIERUNG)[number]; auf?: boolean } = {},
): Promise<EinladerZeile[]> {
  const richtung = sql.raw(auf ? "asc" : "desc");
  const ordnung =
    nach === "letzte"
      ? sql`letzte ${richtung} nulls last, anzahl desc`
      : nach === "person"
        ? sql`lower(coalesce(nullif(trim(e.nachname || ' ' || e.vorname), ''), e.username)) ${richtung} nulls last`
        : nach === "schule"
          ? sql`schule ${richtung} nulls last, anzahl desc`
          : sql`anzahl ${richtung}, letzte desc`;
  const r = await db.execute<{ id: string; kurz_id: string; username: string | null; vorname: string; nachname: string; nummer: number; anzahl: number; letzte: string | null; schule: string | null }>(sql`
    select e.id, e.kurz_id, e.username, e.vorname, e.nachname, e.nummer, count(*)::int as anzahl, max(n.created_at) as letzte, ${schulNameSql(sql`e.id`)} as schule
    from "user" n
    join "user" e on e.id = n.eingeladen_von
    where ${personInSchule(sql`e.id`, schule) ?? sql`true`}
    group by e.id
    order by ${ordnung}
    limit ${n}
  `);
  return r.rows.map((z) => ({
    id: z.id,
    kurzId: z.kurz_id,
    benutzername: z.username,
    vorname: z.vorname,
    nachname: z.nachname,
    nummer: Number(z.nummer),
    anzahl: Number(z.anzahl),
    letzte: z.letzte ? new Date(z.letzte) : null,
    schule: z.schule,
  }));
}

/** Summen für die Admin-Übersicht */
export async function einladungsSummen(): Promise<{ eingeladen: number; einlader: number; mitCode: number }> {
  const [z] = await db
    .select({
      eingeladen: sql<number>`count(*) filter (where ${user.eingeladenVon} is not null)::int`,
      einlader: sql<number>`count(distinct ${user.eingeladenVon})::int`,
      mitCode: sql<number>`count(*) filter (where ${user.einladeCode} is not null)::int`,
    })
    .from(user);
  return { eingeladen: z?.eingeladen ?? 0, einlader: z?.einlader ?? 0, mitCode: z?.mitCode ?? 0 };
}

/* ------------------------------ Botschafter:innen ------------------------------ */

export type BotschafterZeile = { id: string; benutzername: string | null; vorname: string; nachname: string; nummer: number; anzahl: number };

/** Botschafter:innen einer Schule mit der Zahl ihrer Einladungen (über den persönlichen Link) */
export async function botschafterDerSchule(schuleId: number): Promise<BotschafterZeile[]> {
  const eingeladen = sql<number>`(select count(*)::int from "user" n where n.eingeladen_von = ${user.id})`;
  const zeilen = await db
    .select({ id: user.id, benutzername: user.username, vorname: user.vorname, nachname: user.nachname, nummer: user.nummer, anzahl: eingeladen })
    .from(schulMitglied)
    .innerJoin(user, eq(user.id, schulMitglied.userId))
    .where(and(eq(schulMitglied.schuleId, schuleId), eq(schulMitglied.rolle, "botschafter")))
    .orderBy(desc(eingeladen), user.nachname, user.vorname);
  return zeilen.map((z) => ({ ...z, anzahl: Number(z.anzahl) }));
}
