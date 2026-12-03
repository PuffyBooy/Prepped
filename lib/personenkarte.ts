import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { account, benutzernameVerlauf, klasse, klassenMitglied, passkey, schule, schulMitglied, user } from "@/lib/db/schema";
import { kurzIdLesen } from "@/lib/kurz-id";
import { istPlatzhalterEmail } from "@/lib/passwort";

/**
 * Etappe 8: Personenkarte im Admin (app/admin/nutzer/[id]): alle Kennungen einer Person, Schulen, Klassen/Gruppen,
 * frühere Benutzernamen – und die Kurzfassung für „Konten zusammenführen“. Nur für den Admin (die Aufrufer prüfen das).
 */

/** Anmeldewege aus der account-Tabelle (Better Auth): provider_id → Text */
export const ANMELDEWEG: Record<string, string> = { credential: "Passwort", google: "Google", microsoft: "Microsoft", apple: "Apple" };

/**
 * Genau eine Person zu einer Kennung: P-ID (auch ohne Vorsatz, Groß/klein egal), #Nummer, @Benutzername, Mail oder
 * interne ID. Anders als die Suche nur genaue Treffer – fürs Zusammenführen soll nichts „ungefähr“ passen. Demo-Konten nie.
 */
export async function personZuKennung(roh: string): Promise<string | null> {
  const t = roh.trim().slice(0, 200);
  if (!t) return null;
  const nr = /^#?(\d{1,9})$/.exec(t);
  const kurz = kurzIdLesen(t);
  const name = t.replace(/^@+/, "").toLowerCase();
  const bed = nr
    ? sql`${user.nummer} = ${Number(nr[1])}`
    : sql`(${user.id} = ${t} or lower(${user.username}) = ${name} or lower(${user.email}) = ${t.toLowerCase()}${
        kurz && (!kurz.art || kurz.art === "P") ? sql` or ${user.kurzId} = ${kurz.id}` : sql``
      })`;
  const zeilen = await db.select({ id: user.id }).from(user).where(and(bed, isNull(user.demoWelt))).limit(2);
  return zeilen.length === 1 ? zeilen[0].id : null;
}

export type Personenkarte = NonNullable<Awaited<ReturnType<typeof personenkarte>>>;

/** Alles für die Karte einer Person (null = gibt es nicht oder Demo-Konto) */
export async function personenkarte(userId: string) {
  const [u] = await db
    .select({
      id: user.id,
      kurzId: user.kurzId,
      nummer: user.nummer,
      benutzername: user.username,
      anzeigeName: user.displayUsername,
      vorname: user.vorname,
      nachname: user.nachname,
      email: user.email,
      emailBestaetigt: user.emailVerified,
      rolle: user.role,
      gesperrt: user.banned,
      tester: user.tester,
      zweiFaktor: user.twoFactorEnabled,
      registriert: user.createdAt,
      letzterLogin: user.lastLoginAt,
      hauptSchuleId: user.hauptSchuleId,
      demo: user.demoWelt,
      eingeladenVon: user.eingeladenVon,
    })
    .from(user)
    .where(eq(user.id, userId));
  if (!u || u.demo !== null) return null;
  const [wege, passkeys, schulen, gruppen, verlauf, einlader] = await Promise.all([
    db.select({ anbieter: account.providerId, seit: account.createdAt }).from(account).where(eq(account.userId, userId)).orderBy(asc(account.createdAt)),
    db.select({ n: sql<number>`count(*)::int` }).from(passkey).where(eq(passkey.userId, userId)),
    db
      .select({ id: schule.id, name: schule.name, ort: schule.ort, kurzId: schule.kurzId, rolle: schulMitglied.rolle, bestaetigt: schulMitglied.bestaetigtAm })
      .from(schulMitglied)
      .innerJoin(schule, eq(schule.id, schulMitglied.schuleId))
      .where(eq(schulMitglied.userId, userId))
      .orderBy(asc(schule.name)),
    db
      .select({ id: klasse.id, name: klasse.name, art: klasse.art, kurzId: klasse.kurzId, schuljahr: klasse.schuljahr, rolle: klassenMitglied.rolle })
      .from(klassenMitglied)
      .innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId))
      .where(eq(klassenMitglied.userId, userId))
      .orderBy(asc(klasse.art), asc(klasse.name)),
    db
      .select({ name: benutzernameVerlauf.name, bis: benutzernameVerlauf.reserviertBis, am: benutzernameVerlauf.erstelltAm })
      .from(benutzernameVerlauf)
      .where(eq(benutzernameVerlauf.userId, userId))
      .orderBy(desc(benutzernameVerlauf.erstelltAm)),
    u.eingeladenVon
      ? db.select({ kurzId: user.kurzId, benutzername: user.username, nummer: user.nummer }).from(user).where(eq(user.id, u.eingeladenVon))
      : Promise.resolve([]),
  ]);
  // Hauptschule ohne Mitgliedschaft (z. B. bei der Registrierung gewählt, noch nicht bestätigt) trotzdem zeigen
  const haupt =
    u.hauptSchuleId && !schulen.some((s) => s.id === u.hauptSchuleId)
      ? (await db.select({ id: schule.id, name: schule.name, ort: schule.ort, kurzId: schule.kurzId }).from(schule).where(eq(schule.id, u.hauptSchuleId)))[0]
      : undefined;
  return {
    ...u,
    name: [u.vorname, u.nachname].filter(Boolean).join(" "),
    benutzername: u.anzeigeName || u.benutzername || "",
    email: istPlatzhalterEmail(u.email) ? null : u.email,
    rolle: u.rolle ?? "mitglied",
    gesperrt: Boolean(u.gesperrt),
    anmeldewege: wege.map((w) => ({ ...w, text: ANMELDEWEG[w.anbieter] ?? w.anbieter })),
    passkeys: passkeys[0]?.n ?? 0,
    schulen: [...schulen.map((s) => ({ ...s, haupt: s.id === u.hauptSchuleId })), ...(haupt ? [{ ...haupt, rolle: null, bestaetigt: null, haupt: true }] : [])],
    gruppen,
    verlauf,
    einlader: einlader[0] ?? null,
  };
}

/** Kurz-ID einer Person (für „Deine ID“ im Konto) */
export async function kurzIdVon(userId: string): Promise<string | null> {
  const [u] = await db.select({ kurzId: user.kurzId }).from(user).where(eq(user.id, userId));
  return u?.kurzId ?? null;
}
