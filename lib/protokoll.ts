import "server-only";
import { and, desc, eq, gte, inArray, isNotNull, isNull, lt, sql, type SQL } from "drizzle-orm";
import { headers } from "next/headers";
import { ipAusHeadern } from "@/lib/versuchsbremse";
import { db } from "@/lib/db";
import { klasse, kurs, protokoll, schule, user } from "@/lib/db/schema";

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
  meldungen: "Meldungen",
  medien: "Medien",
  system: "System",
  hq: "HQ-Schnittstelle",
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
    // gleiche Quelle wie die Bremsen (nur was der eigene Proxy setzt, Audit K4/SEC-03)
    const ip = ipAusHeadern(h);
    return ipGekuerzt(ip === "unbekannt" ? "" : ip);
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

/** Bezug zu einer Klasse/Gruppe: deren Schule (falls sie eine hat) plus optional die betroffene Person */
export async function klassenBezug(klasseId: number | null | undefined, zielId?: string | null): Promise<Bezug> {
  if (!klasseId) return { zielId: zielId ?? null };
  try {
    const [k] = await db.select({ schuleId: klasse.schuleId }).from(klasse).where(eq(klasse.id, klasseId));
    return { schuleId: k?.schuleId ?? null, zielId: zielId ?? null };
  } catch {
    return { zielId: zielId ?? null };
  }
}

/** Bezug zu einem Kurs: dessen Schule plus optional die betroffene Person */
export async function kursBezug(kursId: number | null | undefined, zielId?: string | null): Promise<Bezug> {
  if (!kursId) return { zielId: zielId ?? null };
  try {
    const [k] = await db.select({ schuleId: kurs.schuleId }).from(kurs).where(eq(kurs.id, kursId));
    return { schuleId: k?.schuleId ?? null, zielId: zielId ?? null };
  } catch {
    return { zielId: zielId ?? null };
  }
}

/** Wer hat gehandelt: „personen“ = jemand Angemeldetes, „admin“ = ein Admin, „system“ = niemand (Hintergrund) */
export const PROTOKOLL_ARTEN = { personen: "nur von Personen", admin: "nur Admin-Aktionen", system: "nur System" } as const;
export type ProtokollArt = keyof typeof PROTOKOLL_ARTEN;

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
  art,
  proSeite = 100,
}: {
  stufe?: string;
  bereich?: string;
  suche?: string;
  seite?: number;
  schuleId?: number | null;
  personId?: string | null;
  /** personen | admin | system (sonst alle) */
  art?: string;
  /** Einträge pro Seite (CSV-Export: bis 10 000) */
  proSeite?: number;
}) {
  const bed: SQL[] = [];
  if (art === "personen") bed.push(isNotNull(protokoll.werId));
  if (art === "system") bed.push(isNull(protokoll.werId));
  if (art === "admin") bed.push(sql`exists (select 1 from ${user} where ${user.id} = ${protokoll.werId} and ${user.role} = 'admin')`);
  if (schuleId) bed.push(eq(protokoll.schuleId, schuleId));
  if (personId) bed.push(sql`(${protokoll.werId} = ${personId} or ${protokoll.zielId} = ${personId})`);
  if (stufe && (STUFEN as readonly string[]).includes(stufe)) bed.push(eq(protokoll.stufe, stufe));
  if (bereich && Object.hasOwn(BEREICHE, bereich)) bed.push(eq(protokoll.bereich, bereich));
  if (suche?.trim()) {
    const muster = `%${suche.trim().replace(/[%_\\]/g, "")}%`;
    bed.push(sql`(${protokoll.text} ilike ${muster} or ${protokoll.wer} ilike ${muster})`);
  }
  const PRO_SEITE = Math.min(Math.max(1, Math.floor(proSeite)), 10_000);
  const zeilen = await db
    .select()
    .from(protokoll)
    .where(bed.length ? and(...bed) : undefined)
    .orderBy(desc(protokoll.zeit), desc(protokoll.id))
    .limit(PRO_SEITE + 1)
    .offset(seite * PRO_SEITE);
  return { eintraege: zeilen.slice(0, PRO_SEITE), mehr: zeilen.length > PRO_SEITE };
}

/**
 * Namen zu den Bezügen einer Liste von Einträgen (für die Spalte „Betrifft“): Schulen (id → Name) und
 * Personen (id → Anzeigename + Nummer). Gelöschte Personen/Schulen fehlen einfach.
 */
export async function bezugNamen(eintraege: Pick<Eintrag, "schuleId" | "zielId" | "werId">[]) {
  const schulIds = [...new Set(eintraege.map((e) => e.schuleId).filter((x): x is number => typeof x === "number"))];
  const personIds = [...new Set(eintraege.flatMap((e) => [e.zielId, e.werId]).filter((x): x is string => typeof x === "string" && x.length > 0))];
  const [s, p] = await Promise.all([
    schulIds.length ? db.select({ id: schule.id, name: schule.name }).from(schule).where(inArray(schule.id, schulIds)) : [],
    personIds.length
      ? db
          .select({
            id: user.id,
            name: sql<string>`coalesce(nullif(trim(coalesce(${user.vorname}, '') || ' ' || coalesce(${user.nachname}, '')), ''), ${user.username}, ${user.name})`,
            benutzername: user.username,
            nummer: user.nummer,
          })
          .from(user)
          .where(inArray(user.id, personIds))
      : [],
  ]);
  return {
    schulen: new Map(s.map((x) => [x.id, x.name])),
    personen: new Map(p.map((x) => [x.id, { name: x.name, benutzername: x.benutzername ?? "", nummer: x.nummer }])),
  };
}

/** Die letzten Einträge zu einer Schule oder Person (für die Detailseiten) */
export async function protokollKurz(bezug: { schuleId?: number | null; personId?: string | null }, anzahl = 5) {
  if (!bezug.schuleId && !bezug.personId) return [];
  try {
    return (await protokollLesen({ schuleId: bezug.schuleId, personId: bezug.personId, proSeite: anzahl })).eintraege;
  } catch {
    return [];
  }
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
