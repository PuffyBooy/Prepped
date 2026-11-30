import "server-only";
import { and, count, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user, wunsch, wunschStimme } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";

/**
 * Stoff-Wünsche: Mitglieder schreiben rein, was auf der Seite noch fehlt.
 * Andere können mit „Ich auch“ zustimmen. Ein Wunsch zu einem Fach geht an den Kurs des Schülers in diesem Fach:
 * die Lehrkräfte des Kurses sehen und beantworten ihn (mit Namen), der Admin sieht alle.
 * Schüler sehen nur Wünsche ihrer Kurse und allgemeine Wünsche, ohne Namen.
 */

export const WUNSCH_MAX_PRO_TAG = 5;

export const wunschSchema = z.object({
  text: z
    .string()
    .trim()
    .min(5, "Schreib bitte etwas mehr (mindestens 5 Zeichen).")
    .max(500, "Höchstens 500 Zeichen."),
  // "" = allgemein, "chemie" = ganzes Fach, "chemie/alkene" = ein Thema
  fuer: z.string().regex(/^([a-z0-9-]+(\/[a-z0-9-]+)?)?$/, "Ungültige Auswahl."),
});

export type Wunsch = {
  id: number;
  fach: string | null;
  thema: string | null;
  /** z. B. „Chemie · Kohlenwasserstoffe“ oder „Allgemein“ */
  wofuer: string;
  /** Link zum Fach/Thema, falls es das (noch) gibt */
  link: string | null;
  text: string;
  status: "offen" | "erledigt";
  antwort: string;
  kursId: number | null;
  erstelltAm: Date;
  erledigtAm: Date | null;
  stimmen: number;
  ichAuch: boolean;
  vonMir: boolean;
  /** Nur für den Admin befüllt */
  autor: string | null;
};

/** Auswahl „Wofür?“ fürs Formular: allgemein, jedes Fach und jedes Thema. */
export async function wunschZiele(auchUnsichtbare = false) {
  const faecher = await faecherLesen({ auchUnsichtbare });
  return faecher.map((f) => ({
    wert: f.slug,
    name: f.name,
    themen: f.themen.map((t) => ({ wert: `${f.slug}/${t.slug}`, name: t.titel })),
  }));
}

/** Prüft "fach" bzw. "fach/thema" gegen die echten Inhalte. Liefert null, wenn es das nicht gibt. */
export async function zielPruefen(fuer: string, auchUnsichtbare = false): Promise<{ fach: string | null; thema: string | null } | null> {
  if (!fuer) return { fach: null, thema: null };
  const [fach, thema] = fuer.split("/");
  const f = (await faecherLesen({ auchUnsichtbare })).find((x) => x.slug === fach);
  if (!f) return null;
  if (thema && !f.themen.some((t) => t.slug === thema)) return null;
  return { fach, thema: thema ?? null };
}

/** Wie viele Wünsche hat jemand in den letzten 24 Stunden geschickt? (gegen Spam) */
export async function wuenscheHeute(userId: string) {
  const [z] = await db
    .select({ n: count() })
    .from(wunsch)
    .where(and(eq(wunsch.userId, userId), gt(wunsch.erstelltAm, sql`now() - interval '24 hours'`)));
  return z?.n ?? 0;
}

/** Alle Wünsche, offene zuerst nach Stimmen sortiert. Mit mitAutor (nur Admin) steht der Name dabei. */
export async function wuenscheLesen(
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
): Promise<Wunsch[]> {
  // kursIds = null: alle; sonst Wünsche dieser Kurse, allgemeine (ohne Kurs) und eigene. nurKurse: nur diese Kurse.
  // Einträge aus einer Gruppe stehen in der allgemeinen Liste nur bei der Person selbst (und beim Admin) –
  // Lehrkräfte sehen die an ihren Kurs gerichteten unter Unterricht → Wünsche & Fragen (nurKurse)
  const ohneGruppe = isNull(wunsch.klasseId);
  const filter =
    klasseId !== null
      ? eq(wunsch.klasseId, klasseId)
      : kursIds === null
        ? undefined
        : nurKurse
          ? kursIds.length
            ? inArray(wunsch.kursId, kursIds)
            : sql`false`
          : or(and(isNull(wunsch.kursId), ohneGruppe), eq(wunsch.userId, ichId), ...(kursIds.length ? [and(inArray(wunsch.kursId, kursIds), ohneGruppe)] : []));
  const stimmen = db
    .select({ wunschId: wunschStimme.wunschId, n: count().as("n") })
    .from(wunschStimme)
    .groupBy(wunschStimme.wunschId)
    .as("stimmen");
  const meine = db
    .select({ wunschId: wunschStimme.wunschId })
    .from(wunschStimme)
    .where(eq(wunschStimme.userId, ichId))
    .as("meine");

  const zeilen = await db
    .select({
      w: wunsch,
      stimmen: sql<number>`coalesce(${stimmen.n}, 0)`.mapWith(Number),
      ichAuch: sql<boolean>`${meine.wunschId} is not null`,
      autor: sql<string | null>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})`,
    })
    .from(wunsch)
    .leftJoin(stimmen, eq(stimmen.wunschId, wunsch.id))
    .leftJoin(meine, eq(meine.wunschId, wunsch.id))
    .leftJoin(user, eq(user.id, wunsch.userId))
    .where(and(filter, demo ? eq(user.demoWelt, demo) : isNull(user.demoWelt)))
    .orderBy(desc(sql`coalesce(${stimmen.n}, 0)`), desc(wunsch.erstelltAm));

  // Namen von Fach/Thema aus den Inhalten holen (auch unsichtbare, damit nichts „verschwindet“)
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  const name = (fach: string | null, thema: string | null) => {
    if (!fach) return { wofuer: "Allgemein", link: null };
    const f = faecher.find((x) => x.slug === fach);
    const t = thema ? f?.themen.find((x) => x.slug === thema) : undefined;
    const fachName = f?.name ?? fach;
    if (!thema) return { wofuer: fachName, link: f ? `/${fach}` : null };
    return { wofuer: `${fachName} · ${t?.titel ?? thema}`, link: t ? `/${fach}/${thema}` : null };
  };

  return zeilen.map(({ w, stimmen: n, ichAuch, autor }) => ({
    id: w.id,
    fach: w.fach,
    thema: w.thema,
    ...name(w.fach, w.thema),
    text: w.text,
    status: w.status === "erledigt" ? "erledigt" : "offen",
    antwort: w.antwort,
    kursId: w.kursId,
    erstelltAm: w.erstelltAm,
    erledigtAm: w.erledigtAm,
    stimmen: n,
    ichAuch: Boolean(ichAuch),
    vonMir: w.userId === ichId,
    autor: mitAutor ? (autor ?? "gelöschter Nutzer") : null,
  }));
}

/** Anzahl offener Wünsche (für den Admin-Bereich). */
export async function offeneWuensche() {
  const [z] = await db.select({ n: count() }).from(wunsch).where(eq(wunsch.status, "offen"));
  return z?.n ?? 0;
}
