import "server-only";
import { and, asc, eq, inArray, isNull, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { benutzernameVerlauf, klasse, klassenMitglied, user } from "@/lib/db/schema";
import { kurzIdLesen } from "@/lib/kurz-id";
import { istPlatzhalterEmail } from "@/lib/passwort";

/** „Vorname Nachname“, sonst der Benutzername – für alle Listen */
export const anzeigeNameSql = sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username}, ${user.name})`;

export type NutzerTreffer = { id: string; name: string; benutzername: string; nummer: number; kurzId: string; email: string; rolle: string; klassen: string[]; gesperrt: boolean };

/**
 * Die Such-Bedingung (für nutzerSuchen und die Personen-Liste im Admin): #Nummer, Kurz-ID (P-…), Wörter in Vorname,
 * Nachname, Benutzername (mitEmail: auch E-Mail und frühere Benutzernamen). null = Eingabe zu kurz.
 */
export function nutzerSuchBedingung(suche: string, mitEmail: boolean): SQL | null {
  const q = suche.trim().toLowerCase().slice(0, 60);
  if (q.length < 2 && !/^#?\d+$/.test(q)) return null;
  const bedingungen: SQL[] = [];
  const nr = /^#?(\d{1,9})$/.exec(q);
  if (nr) bedingungen.push(sql`${user.nummer} = ${Number(nr[1])}`);
  // „#1042“ meint genau diese Nummer
  if (nr && q.startsWith("#")) return bedingungen[0];
  // Kurz-ID: genau, ohne Groß/klein (nur P-… oder ohne Vorsatz)
  const kurz = kurzIdLesen(q);
  if (kurz && (!kurz.art || kurz.art === "P")) bedingungen.push(sql`${user.kurzId} = ${kurz.id}`);
  // jedes Wort muss irgendwo vorkommen: „anna hu“ findet Anna Huber; „@lena.maier“ wie „lena.maier“
  const woerter = q.replace(/^#/, "").split(/\s+/).map((w) => w.replace(/^@+/, "")).filter(Boolean).slice(0, 4);
  if (!woerter.length) return null;
  const muster = (w: string) => `%${w.replace(/[\\%_]/g, (z) => `\\${z}`)}%`;
  bedingungen.push(
    and(
      ...woerter.map(
        (w) => sql`(${user.vorname} ilike ${muster(w)} or ${user.nachname} ilike ${muster(w)} or ${user.username} ilike ${muster(w)}${
          mitEmail
            ? sql` or ${user.email} ilike ${muster(w)} or exists (select 1 from ${benutzernameVerlauf} v where v.user_id = ${user.id} and v.name ilike ${muster(w)})`
            : sql``
        })`,
      ),
    )!,
  );
  // Ohne mitEmail (Lehrkräfte) nur die ganze Adresse: Teil-Suchen in E-Mails würden Adressen Stück für Stück verraten
  if (!mitEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)) bedingungen.push(sql`lower(${user.email}) = ${q}`);
  return or(...bedingungen)!;
}

/**
 * Nutzer suchen (für Lehrkräfte und Admin beim Hinzufügen): nach Vorname, Nachname, Benutzername, E-Mail oder #Nummer.
 * Etappe 8: auch über die Kurz-ID (P-7K2M9X, auch „p 7k2m9x“ oder ohne Vorsatz) und „@benutzername“ (das @ zählt nicht);
 * der Admin (mitEmail) findet Personen auch über frühere Benutzernamen (benutzername_verlauf).
 * art „schueler“ findet nur Schüler-Accounts, „lehrkraft“ nur Lehrkräfte und Admins, „alle“ alle (Admin-Suche).
 * ohne = schon dabei (ausblenden). grenze = höchstens so viele Treffer; auchGesperrte = gesperrte Accounts mit finden.
 *
 * Kinderschutz (Audit K3/SEC-02): fuerLehrkraft = id einer Lehrkraft. Dann findet die Suche Schüler:innen NUR im eigenen
 * Umfeld dieser Lehrkraft (lehrkraftUmfeldSql) – keine plattformweite Suche nach Kindern. Die Klassenliste in den
 * Treffern zeigt dann nur Klassen (keine selbst angelegten Gruppen der Schüler:innen).
 */
export async function nutzerSuchen(
  suche: string,
  art: "schueler" | "lehrkraft" | "alle",
  ohne: string[] = [],
  {
    mitEmail = false,
    grenze = 12,
    auchGesperrte = false,
    fuerLehrkraft,
  }: { mitEmail?: boolean; grenze?: number; auchGesperrte?: boolean; fuerLehrkraft?: string } = {},
): Promise<NutzerTreffer[]> {
  const bed = nutzerSuchBedingung(suche, mitEmail);
  if (!bed) return [];
  const rollen = art === "schueler" ? ["mitglied"] : art === "lehrkraft" ? ["lehrkraft", "admin"] : ["mitglied", "lehrkraft", "admin"];
  const umfeld = fuerLehrkraft && art !== "lehrkraft";
  const abfrage = () => db
    .select({ id: user.id, name: anzeigeNameSql, benutzername: user.username, nummer: user.nummer, kurzId: user.kurzId, email: user.email, rolle: user.role, gesperrt: user.banned })
    .from(user)
    .where(
      and(
        bed,
        inArray(user.role, rollen),
        auchGesperrte ? undefined : sql`coalesce(${user.banned}, false) = false`,
        isNull(user.demoWelt), // Demo-Accounts nie anbieten
        ohne.length ? notInArray(user.id, ohne) : undefined,
        // Lehrkräfte finden Schüler:innen nur in ihrem Umfeld (Lehrkräfte selbst weiter plattformweit)
        umfeld ? lehrkraftUmfeldSql(fuerLehrkraft) : undefined,
      ),
    )
    .orderBy(asc(user.nachname), asc(user.vorname), asc(user.username))
    .limit(Math.max(1, Math.min(100, grenze)));
  // Die Umfeld-Bedingung liest schul_mitglied-Zeilen ANDERER Personen (die gefundene Schülerin). Die RLS-Regel dort
  // zeigt einer Lehrkraft nur die eigene Zeile – mit Rolle und Person liefe der Schul-Teil nie an. Darum als System:
  // wer gefunden werden darf, entscheidet allein lehrkraftUmfeldSql (drizzle/0046_schulen.sql, lib/db/rls.ts).
  const zeilen = umfeld ? await alsSystem(async () => abfrage()) : await abfrage();
  if (!zeilen.length) return [];
  const kl = await db
    .select({ userId: klassenMitglied.userId, name: klasse.name })
    .from(klassenMitglied)
    .innerJoin(klasse, sql`${klasse.id} = ${klassenMitglied.klasseId}`)
    .where(and(
      inArray(
        klassenMitglied.userId,
        zeilen.map((z) => z.id),
      ),
      fuerLehrkraft ? eq(klasse.art, "klasse") : undefined,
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

/**
 * Wen eine Lehrkraft beim Suchen finden darf (Kinderschutz, Audit K3/SEC-02), als SQL-Bedingung auf "user":
 *   1. Personen, die schon in einer ihrer Klassen sind (eigene Klasse als Lehrkraft oder Klasse eines eigenen Kurses), oder
 *   2. Personen an einer ihrer Schulen – aber nur, wenn die Lehrkraft dort als Lehrkraft/Schul-Admin BESTÄTIGT ist
 *      (Mail-Domain, Schul-Code oder Admin). Eine bloß selbst angegebene Schule reicht nicht.
 * Alles andere bleibt unsichtbar. Aufnehmen geht trotzdem nur mit Zustimmung der Person (lib/klassen.ts schuelerAnlegen).
 * Liest schul_mitglied fremder Personen: nur in einer Abfrage mit alsSystem() verwenden (RLS, siehe nutzerSuchen).
 */
export function lehrkraftUmfeldSql(lehrkraftId: string): SQL {
  return sql`(
    exists (
      select 1 from klassen_mitglied um
      where um.user_id = ${user.id}
        and um.klasse_id in (
          select km.klasse_id from klassen_mitglied km where km.user_id = ${lehrkraftId} and km.rolle = 'lehrkraft'
          union
          select kk.klasse_id from kurs_klasse kk join kurs_lehrkraft kl on kl.kurs_id = kk.kurs_id where kl.user_id = ${lehrkraftId}
        )
    )
    or exists (
      select 1 from schul_mitglied us
      join schul_mitglied ls on ls.schule_id = us.schule_id
      where us.user_id = ${user.id}
        and ls.user_id = ${lehrkraftId}
        and ls.rolle in ('lehrkraft', 'schul_admin')
        and ls.bestaetigt_am is not null
    )
  )`;
}
