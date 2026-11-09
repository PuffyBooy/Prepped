import "server-only";
import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { lehrerFrage, user } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";

/**
 * „Fragen für den Lehrer“: Wer etwas nicht versteht, schreibt die Frage auf (oder merkt sie
 * sich direkt aus dem Tutor-Chat). In der nächsten Stunde zeigt man die Liste her.
 * Die Klasse sieht keine Namen, der Admin schon.
 */

export const FRAGEN_MAX_PRO_TAG = 10;

export type LehrerFrage = {
  id: number;
  fach: string | null;
  fachName: string;
  thema: string | null;
  themaTitel: string | null;
  text: string;
  status: "offen" | "geklaert";
  erstelltAm: Date;
  geklaertAm: Date | null;
  vonMir: boolean;
  autor: string | null;
};

/** Prüft "", "fach" oder "fach/thema" gegen die Inhalte. null = gibt es nicht. */
export async function fragenZielPruefen(fuer: string, auchUnsichtbare = false) {
  if (!fuer) return { fach: null, thema: null };
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(fuer)) return null;
  const [fach, thema] = fuer.split("/");
  const f = (await faecherLesen({ auchUnsichtbare })).find((x) => x.slug === fach);
  if (!f || (thema && !f.themen.some((t) => t.slug === thema))) return null;
  return { fach, thema: thema ?? null };
}

export async function fragenHeuteGestellt(userId: string) {
  const [z] = await db
    .select({ n: count() })
    .from(lehrerFrage)
    .where(and(eq(lehrerFrage.userId, userId), gt(lehrerFrage.erstelltAm, sql`now() - interval '24 hours'`)));
  return z?.n ?? 0;
}

export async function fragenAnlegen(userId: string, ziel: { fach: string | null; thema: string | null }, text: string) {
  const [neu] = await db.insert(lehrerFrage).values({ userId, fach: ziel.fach, thema: ziel.thema, text }).returning({ id: lehrerFrage.id });
  return neu.id;
}

/** Alle Fragen: offene zuerst (älteste oben, so wie sie gesammelt wurden), dann geklärte. */
export async function lehrerFragenLesen(ichId: string, { mitAutor = false } = {}): Promise<LehrerFrage[]> {
  const zeilen = await db
    .select({ f: lehrerFrage, autor: sql<string | null>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})` })
    .from(lehrerFrage)
    .leftJoin(user, eq(user.id, lehrerFrage.userId))
    .orderBy(lehrerFrage.status, desc(sql`coalesce(${lehrerFrage.geklaertAm}, 'epoch')`), lehrerFrage.erstelltAm);
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  return zeilen.map(({ f, autor }) => {
    const fach = faecher.find((x) => x.slug === f.fach);
    const thema = f.thema ? fach?.themen.find((t) => t.slug === f.thema) : undefined;
    return {
      id: f.id,
      fach: f.fach,
      fachName: f.fach ? (fach?.name ?? f.fach) : "Allgemein",
      thema: f.thema,
      themaTitel: f.thema ? (thema?.titel ?? f.thema) : null,
      text: f.text,
      status: f.status === "geklaert" ? "geklaert" : "offen",
      erstelltAm: f.erstelltAm,
      geklaertAm: f.geklaertAm,
      vonMir: f.userId === ichId,
      autor: mitAutor ? (autor ?? "gelöschter Nutzer") : null,
    };
  });
}

/** Wem gehört die Frage? (für „geklärt“ und „löschen“: nur die Person selbst oder der Admin) */
export async function frageBesitzer(id: number) {
  const [f] = await db.select({ userId: lehrerFrage.userId }).from(lehrerFrage).where(eq(lehrerFrage.id, id));
  return f ? f.userId : undefined;
}
