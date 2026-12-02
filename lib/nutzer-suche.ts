import "server-only";
import { and, asc, inArray, isNull, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, user } from "@/lib/db/schema";
import { istPlatzhalterEmail } from "@/lib/passwort";

/** „Vorname Nachname“, sonst der Benutzername – für alle Listen */
export const anzeigeNameSql = sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username}, ${user.name})`;

export type NutzerTreffer = { id: string; name: string; benutzername: string; nummer: number; email: string; rolle: string; klassen: string[]; gesperrt: boolean };

/**
 * Nutzer suchen (für Lehrkräfte und Admin beim Hinzufügen): nach Vorname, Nachname, Benutzername, E-Mail oder #Nummer.
 * art „schueler“ findet nur Schüler-Accounts, „lehrkraft“ nur Lehrkräfte und Admins, „alle“ alle (Admin-Suche).
 * ohne = schon dabei (ausblenden). grenze = höchstens so viele Treffer; auchGesperrte = gesperrte Accounts mit finden.
 */
export async function nutzerSuchen(
  suche: string,
  art: "schueler" | "lehrkraft" | "alle",
  ohne: string[] = [],
  { mitEmail = false, grenze = 12, auchGesperrte = false }: { mitEmail?: boolean; grenze?: number; auchGesperrte?: boolean } = {},
): Promise<NutzerTreffer[]> {
  const q = suche.trim().toLowerCase().slice(0, 60);
  if (q.length < 2 && !/^#?\d+$/.test(q)) return [];
  const bedingungen: SQL[] = [];
  const nr = /^#?(\d{1,9})$/.exec(q);
  if (nr) bedingungen.push(sql`${user.nummer} = ${Number(nr[1])}`);
  // jedes Wort muss irgendwo vorkommen: „anna hu“ findet Anna Huber
  const woerter = q.replace(/^#/, "").split(/\s+/).filter(Boolean).slice(0, 4);
  const muster = (w: string) => `%${w.replace(/[\\%_]/g, (z) => `\\${z}`)}%`;
  bedingungen.push(
    and(
      ...woerter.map(
        (w) => sql`(${user.vorname} ilike ${muster(w)} or ${user.nachname} ilike ${muster(w)} or ${user.username} ilike ${muster(w)}${
          mitEmail ? sql` or ${user.email} ilike ${muster(w)}` : sql``
        })`,
      ),
    )!,
  );
  // Ohne mitEmail (Lehrkräfte) nur die ganze Adresse: Teil-Suchen in E-Mails würden Adressen Stück für Stück verraten
  if (!mitEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)) bedingungen.push(sql`lower(${user.email}) = ${q}`);
  const rollen = art === "schueler" ? ["mitglied"] : art === "lehrkraft" ? ["lehrkraft", "admin"] : ["mitglied", "lehrkraft", "admin"];
  const zeilen = await db
    .select({ id: user.id, name: anzeigeNameSql, benutzername: user.username, nummer: user.nummer, email: user.email, rolle: user.role, gesperrt: user.banned })
    .from(user)
    .where(
      and(
        or(...bedingungen),
        inArray(user.role, rollen),
        auchGesperrte ? undefined : sql`coalesce(${user.banned}, false) = false`,
        isNull(user.demoWelt), // Demo-Accounts nie anbieten
        ohne.length ? notInArray(user.id, ohne) : undefined,
      ),
    )
    .orderBy(asc(user.nachname), asc(user.vorname), asc(user.username))
    .limit(Math.max(1, Math.min(100, grenze)));
  if (!zeilen.length) return [];
  const kl = await db
    .select({ userId: klassenMitglied.userId, name: klasse.name })
    .from(klassenMitglied)
    .innerJoin(klasse, sql`${klasse.id} = ${klassenMitglied.klasseId}`)
    .where(inArray(
      klassenMitglied.userId,
      zeilen.map((z) => z.id),
    ));
  return zeilen.map((z) => ({
    ...z,
    benutzername: z.benutzername ?? "",
    rolle: z.rolle ?? "mitglied",
    gesperrt: Boolean(z.gesperrt),
    // E-Mail-Adresse nur für den Admin; Lehrkräfte sehen Name, Benutzername, Nummer und Klassen
    email: mitEmail && !istPlatzhalterEmail(z.email) ? z.email : "",
    klassen: kl.filter((k) => k.userId === z.id).map((k) => k.name).sort(),
  }));
}
