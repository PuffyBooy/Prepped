import "server-only";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kursMitteilung, user } from "@/lib/db/schema";
import { abgemeldet, empfaenger } from "@/lib/erinnerungen";
import { kursLesen, kursSchueler } from "@/lib/kurse";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailBauen, mitEn, roh } from "@/lib/mail-vorlagen";

/**
 * Mitteilungen pro Kurs: Die Lehrkraft schreibt eine kurze Nachricht an alle Schüler eines Kurses
 * („Morgen Taschenrechner mitnehmen“). Sie steht im Postfach, auf der Fach-Seite und bei „Meine Kurse“, auf Wunsch auch per Mail.
 */

export const MITTEILUNG_TAGE = 21;
const nameSql = sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username}, ${user.name})`;

export type Mitteilung = { id: number; kursId: number; text: string; von: string; perMail: boolean; erstelltAm: Date };

export async function mitteilungenLesen(kursIds: number[], tage = MITTEILUNG_TAGE): Promise<Mitteilung[]> {
  if (!kursIds.length) return [];
  const z = await db
    .select({ id: kursMitteilung.id, kursId: kursMitteilung.kursId, text: kursMitteilung.text, von: nameSql, perMail: kursMitteilung.perMail, erstelltAm: kursMitteilung.erstelltAm })
    .from(kursMitteilung)
    .leftJoin(user, eq(user.id, kursMitteilung.vonId))
    .where(and(inArray(kursMitteilung.kursId, kursIds), gte(kursMitteilung.erstelltAm, sql`now() - make_interval(days => ${tage})`)))
    .orderBy(desc(kursMitteilung.erstelltAm))
    .limit(50);
  return z.map((m) => ({ ...m, von: m.von ?? "Lehrkraft" }));
}

export async function mitteilungAnlegen(kursId: number, von: { id: string; benutzername: string }, text: string, perMail: boolean) {
  const [neu] = await db.insert(kursMitteilung).values({ kursId, text, vonId: von.id, perMail }).returning({ id: kursMitteilung.id });
  let mails = 0;
  if (perMail) {
    const k = await kursLesen(kursId);
    const ids = (await kursSchueler(kursId)).map((s) => s.userId);
    const aus = await abgemeldet("mitteilung", ids);
    const url = await seitenUrl("/");
    const abmelden = await seitenUrl("/konto/benachrichtigungen#erinnerungen");
    for (const u of await empfaenger(ids.filter((id) => !aus.has(id)))) {
      const ok = await mailEinreihen(
        u.email,
        mitEn(
          mailBauen({
          betreff: `${k?.anzeige ?? "Dein Kurs"}: ${text.length > 60 ? text.slice(0, 57) + "…" : text}`,
          vorschau: text.slice(0, 120),
          ueberzeile: k?.anzeige ? `Mitteilung · ${k.anzeige}` : "Mitteilung",
          titel: `Neues aus ${k?.anzeige ?? "deinem Kurs"}.`,
          nachricht: { label: `${von.benutzername} schreibt`, text: roh(text), gross: text.length <= 140 },
          knopf: ["In Prepped öffnen", url],
          linkZeigen: false,
          abmelden,
          abmeldenText: "Mitteilungen per Mail abbestellen",
          grund: `Du bekommst diese Mail, weil du ${k?.anzeige ? `im Kurs ${k.anzeige}` : "in diesem Kurs"} bist.`,
          }),
          {
            sprache: "en",
            betreff: `${k?.anzeige ?? "Your course"}: ${text.length > 60 ? text.slice(0, 57) + "…" : text}`,
            vorschau: text.slice(0, 120),
            ueberzeile: k?.anzeige ? `Announcement · ${k.anzeige}` : "Announcement",
            titel: `News from ${k?.anzeige ?? "your course"}.`,
            nachricht: { label: `${von.benutzername} writes`, text: roh(text), gross: text.length <= 140 },
            knopf: ["Open in Prepped", url],
            linkZeigen: false,
            abmelden,
            abmeldenText: "Unsubscribe from announcements by email",
            grund: `You're getting this email because you're in ${k?.anzeige ? `the course ${k.anzeige}` : "this course"}.`,
          },
        ),
        "mitteilung",
      );
      if (ok) mails++;
    }
  }
  return { id: neu.id, mails };
}

export async function mitteilungLesen(id: number) {
  const [m] = await db.select().from(kursMitteilung).where(eq(kursMitteilung.id, id));
  return m ?? null;
}

export async function mitteilungLoeschen(id: number) {
  await db.delete(kursMitteilung).where(eq(kursMitteilung.id, id));
}
