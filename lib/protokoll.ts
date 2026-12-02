import "server-only";
import { and, desc, eq, gte, lt, sql, type SQL } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { protokoll } from "@/lib/db/schema";

/**
 * Protokoll für den Admin: was im Hintergrund passiert. Ein Eintrag darf nie die eigentliche Aktion stören,
 * deshalb fängt protokollieren() alle Fehler ab. IP-Adressen nur gekürzt (Datenschutz). Aufbewahrung 1 Jahr.
 */

export const STUFEN = ["info", "warnung", "fehler"] as const;
export type Stufe = (typeof STUFEN)[number];

export const BEREICHE = {
  anmeldung: "Anmeldung",
  konten: "Konten",
  einladungen: "Einladungen",
  klassen: "Klassen",
  stoff: "Stoff",
  einstellungen: "Einstellungen",
  mail: "E-Mail",
  ki: "KI",
  schulen: "Schulen",
  plaene: "Pläne",
  schalter: "Feature-Schalter",
  feedback: "Feedback",
  medien: "Medien",
  system: "System",
} as const;
export type Bereich = keyof typeof BEREICHE;

export const PROTOKOLL_TAGE = 365;

/** 203.0.113.57 → 203.0.113.0, IPv6 nur die ersten 3 Blöcke */
export function ipGekuerzt(ip: string) {
  const v4 = /^(\d+\.\d+\.\d+)\.\d+$/.exec(ip);
  if (v4) return `${v4[1]}.0`;
  if (ip.includes(":")) return `${ip.split(":").slice(0, 3).join(":")}::`;
  return "";
}

async function ipAusAnfrage() {
  try {
    const h = await headers();
    return ipGekuerzt(h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "");
  } catch {
    return ""; // außerhalb einer Anfrage (z. B. Hintergrund)
  }
}

/** Worauf sich ein Eintrag bezieht (Etappe 3c): Schule und/oder betroffene Person – damit „alles zu dieser Schule/Person“ geht. */
export type Bezug = { schuleId?: number | null; zielId?: string | null };

/**
 * Eintrag schreiben. `wer`: { id, name } der handelnden Person (oder null für System).
 * `bezug`: betroffene Schule/Person (optional, für die Filter im Protokoll).
 */
export async function protokollieren(stufe: Stufe, bereich: Bereich, text: string, wer?: { id: string; name: string } | null, bezug?: Bezug) {
  try {
    await db.insert(protokoll).values({
      stufe,
      bereich,
      text: text.slice(0, 1000),
      werId: wer?.id ?? null,
      wer: (wer?.name ?? "").slice(0, 120),
      ip: await ipAusAnfrage(),
      schuleId: bezug?.schuleId ?? null,
      zielId: bezug?.zielId ?? null,
    });
  } catch (e) {
    console.error("[protokoll]", e);
  }
}

export type Eintrag = typeof protokoll.$inferSelect;

/**
 * Protokoll lesen, neueste zuerst, 100 pro Seite. Filter: Stufe, Bereich, Suchtext, Schule (schuleId),
 * Person (personId: was sie getan hat ODER was sie betrifft).
 */
export async function protokollLesen({
  stufe,
  bereich,
  suche,
  seite = 0,
  schuleId,
  personId,
}: {
  stufe?: string;
  bereich?: string;
  suche?: string;
  seite?: number;
  schuleId?: number | null;
  personId?: string | null;
}) {
  const bed: SQL[] = [];
  if (schuleId) bed.push(eq(protokoll.schuleId, schuleId));
  if (personId) bed.push(sql`(${protokoll.werId} = ${personId} or ${protokoll.zielId} = ${personId})`);
  if (stufe && (STUFEN as readonly string[]).includes(stufe)) bed.push(eq(protokoll.stufe, stufe));
  if (bereich && Object.hasOwn(BEREICHE, bereich)) bed.push(eq(protokoll.bereich, bereich));
  if (suche?.trim()) {
    const muster = `%${suche.trim().replace(/[%_\\]/g, "")}%`;
    bed.push(sql`(${protokoll.text} ilike ${muster} or ${protokoll.wer} ilike ${muster})`);
  }
  const PRO_SEITE = 100;
  const zeilen = await db
    .select()
    .from(protokoll)
    .where(bed.length ? and(...bed) : undefined)
    .orderBy(desc(protokoll.zeit), desc(protokoll.id))
    .limit(PRO_SEITE + 1)
    .offset(seite * PRO_SEITE);
  return { eintraege: zeilen.slice(0, PRO_SEITE), mehr: zeilen.length > PRO_SEITE };
}

/** Wie viele Warnungen/Fehler in den letzten 7 Tagen (für die Admin-Übersicht) */
export async function problemeLetzteWoche() {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(protokoll)
    .where(and(sql`${protokoll.stufe} in ('warnung','fehler')`, gte(protokoll.zeit, sql`now() - interval '7 days'`)));
  return z?.n ?? 0;
}

export async function protokollAufraeumen() {
  await db.delete(protokoll).where(lt(protokoll.zeit, sql`now() - make_interval(days => ${PROTOKOLL_TAGE})`));
}
