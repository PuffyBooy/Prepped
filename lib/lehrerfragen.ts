import "server-only";
import { and, count, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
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
  kursId: number | null;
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

export async function fragenAnlegen(userId: string, ziel: { fach: string | null; thema: string | null }, text: string, kursId: number | null = null, klasseId: number | null = null) {
  const [neu] = await db.insert(lehrerFrage).values({ userId, fach: ziel.fach, thema: ziel.thema, text, kursId, klasseId }).returning({ id: lehrerFrage.id });
  return neu.id;
}

/** Alle Fragen: offene zuerst (älteste oben, so wie sie gesammelt wurden), dann geklärte. */
export async function lehrerFragenLesen(
  ichId: string,
  {
    mitAutor = false,
    kursIds = null,
    nurKurse = false,
    demo = null,
    klasseId = null,
  }: {
    mitAutor?: boolean;
    kursIds?: number[] | null;
    nurKurse?: boolean;
    /** Demo-Welt der lesenden Person (Demo und echt bleiben getrennt) */
    demo?: number | null;
    /** nur die Einträge dieser Gruppe/Klasse (die aufrufende Seite prüft vorher mit lib/gruppen.ts, ob die Person sie sehen darf) */
    klasseId?: number | null;
  } = {},
): Promise<LehrerFrage[]> {
  // wie bei den Wünschen: kursIds = null → alle; sonst Fragen dieser Kurse, allgemeine und eigene
  // Einträge aus einer Gruppe stehen in der allgemeinen Liste nur bei der Person selbst (und beim Admin) –
  // Lehrkräfte sehen die an ihren Kurs gerichteten unter Unterricht → Wünsche & Fragen (nurKurse)
  const ohneGruppe = isNull(lehrerFrage.klasseId);
  const filter =
    klasseId !== null
      ? eq(lehrerFrage.klasseId, klasseId)
      : kursIds === null
        ? undefined
        : nurKurse
          ? kursIds.length
            ? inArray(lehrerFrage.kursId, kursIds)
            : sql`false`
          : or(and(isNull(lehrerFrage.kursId), ohneGruppe), eq(lehrerFrage.userId, ichId), ...(kursIds.length ? [and(inArray(lehrerFrage.kursId, kursIds), ohneGruppe)] : []));
  const zeilen = await db
    .select({ f: lehrerFrage, autor: sql<string | null>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})` })
    .from(lehrerFrage)
    .leftJoin(user, eq(user.id, lehrerFrage.userId))
    .where(and(filter, demo ? eq(user.demoWelt, demo) : isNull(user.demoWelt)))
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
      kursId: f.kursId,
      erstelltAm: f.erstelltAm,
      geklaertAm: f.geklaertAm,
      vonMir: f.userId === ichId,
      autor: mitAutor ? (autor ?? "gelöschter Nutzer") : null,
    };
  });
}

/** Wem gehört die Frage, zu welchem Kurs und welcher Gruppe? (für „geklärt“ und „löschen“) */
export async function frageBesitzer(id: number) {
  const [f] = await db.select({ userId: lehrerFrage.userId, kursId: lehrerFrage.kursId, klasseId: lehrerFrage.klasseId }).from(lehrerFrage).where(eq(lehrerFrage.id, id));
  return f;
}
