import "server-only";
import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { blockierung, gruppenAnfrage, klassenMitglied, user } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";

/**
 * Kinderschutz: Personen blockieren und Kontakt unter 14 begrenzen – EINE Stelle für alle Aktionen, in denen eine Person
 * eine andere erreicht (Einladen per Name in lib/gruppen-anfrage.ts, Mini-Profil in lib/profil.ts, Einladungen im Postfach).
 *
 * Blockieren (Tabelle blockierung, A blockiert B):
 *   - keine Einladungen per Name zwischen A und B (in beide Richtungen – gleiche Antwort wie „nicht gefunden“)
 *   - B sieht das Mini-Profil von A nicht (A sieht B weiter, um die Blockierung aufzuheben)
 *   - offene Einladungen zwischen beiden werden beim Blockieren zurückgezogen; Einladungen von B sieht A nicht mehr
 *   - Liste „Blockiert“ im Konto (/konto/profil#blockiert) mit „Aufheben“
 *   Freundschaften, Direktnachrichten oder persönliche Challenges gibt es in Prepped nicht – kommt so etwas dazu, muss es
 *   kontaktErlaubt() hier fragen.
 *
 * Unter 14 (user.mind14 = false): Einladen per Name von oder an so eine Person nur, wenn beide schon gemeinsam in einer
 * Klasse, einem Kurs mit Lehrkraft oder einer Gruppe sind (klassen_mitglied). Sonst bleibt der Weg über den Code der Gruppe,
 * den man sich im echten Leben gibt.
 */

/** Höchstens so viele Blockierungen pro Person (gegen Missbrauch als Speicher) */
export const BLOCKIEREN_MAX = 500;

/** Hat a die Person b blockiert ODER b die Person a? */
export async function blockiertZwischen(a: string, b: string): Promise<boolean> {
  if (a === b) return false;
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(blockierung)
    .where(or(and(eq(blockierung.userId, a), eq(blockierung.blockiertId, b)), and(eq(blockierung.userId, b), eq(blockierung.blockiertId, a))));
  return (z?.n ?? 0) > 0;
}

/** Hat „von“ die Person „ziel“ blockiert? */
export async function hatBlockiert(von: string, ziel: string): Promise<boolean> {
  const [z] = await db
    .select({ id: blockierung.blockiertId })
    .from(blockierung)
    .where(and(eq(blockierung.userId, von), eq(blockierung.blockiertId, ziel)));
  return Boolean(z);
}

/** ids aller Personen, die ich blockiert habe */
export async function blockierteIds(userId: string): Promise<Set<string>> {
  const zeilen = await db.select({ id: blockierung.blockiertId }).from(blockierung).where(eq(blockierung.userId, userId));
  return new Set(zeilen.map((z) => z.id));
}

export type Blockierte = { id: string; benutzername: string; name: string; seit: Date };

/** Für das Konto: wen ich blockiert habe, neueste zuerst */
export async function meineBlockierten(userId: string): Promise<Blockierte[]> {
  const zeilen = await db
    .select({
      id: user.id,
      benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username}, '')`,
      vorname: user.vorname,
      nachname: user.nachname,
      seit: blockierung.erstelltAm,
    })
    .from(blockierung)
    .innerJoin(user, eq(user.id, blockierung.blockiertId))
    .where(eq(blockierung.userId, userId))
    .orderBy(desc(blockierung.erstelltAm));
  return zeilen.map((z) => ({ id: z.id, benutzername: z.benutzername, name: [z.vorname, z.nachname.trim() ? `${z.nachname.trim()[0]}.` : ""].filter(Boolean).join(" ") || z.benutzername, seit: z.seit }));
}

/**
 * Blockieren: Zeile anlegen und offene Einladungen zwischen beiden zurückziehen. Wirft NutzerFehler bei sich selbst,
 * unbekannter Person (auch Demo-/echte Welt getrennt) und zu vielen Blockierungen. Gibt zurück, ob es neu war.
 */
export async function blockieren(ich: { id: string; demo: number | null }, zielId: string): Promise<boolean> {
  if (zielId === ich.id) throw new NutzerFehler("Dich selbst kannst du nicht blockieren.");
  const [z] = await db.select({ demo: user.demoWelt, rolle: user.role }).from(user).where(eq(user.id, zielId));
  if (!z || (z.demo ?? null) !== (ich.demo ?? null)) throw new NutzerFehler("Diese Person gibt es nicht.");
  if (z.rolle === "admin") throw new NutzerFehler("Das Prepped-Team kannst du nicht blockieren. Schreib uns, wenn etwas nicht passt.");
  const [anzahl] = await db.select({ n: sql<number>`count(*)::int` }).from(blockierung).where(eq(blockierung.userId, ich.id));
  if ((anzahl?.n ?? 0) >= BLOCKIEREN_MAX) throw new NutzerFehler("Du hast schon sehr viele Personen blockiert. Heb zuerst ein paar Blockierungen auf.");
  return db.transaction(async (tx) => {
    const neu = await tx.insert(blockierung).values({ userId: ich.id, blockiertId: zielId }).onConflictDoNothing().returning({ id: blockierung.blockiertId });
    // offene Einladungen per Name zwischen beiden (egal wer wen) fallen weg
    await tx
      .update(gruppenAnfrage)
      .set({ status: "zurueckgezogen", beantwortetAm: new Date() })
      .where(
        and(
          eq(gruppenAnfrage.status, "offen"),
          or(and(eq(gruppenAnfrage.userId, ich.id), eq(gruppenAnfrage.vonId, zielId)), and(eq(gruppenAnfrage.userId, zielId), eq(gruppenAnfrage.vonId, ich.id))),
        ),
      );
    return neu.length > 0;
  });
}

/** Blockierung aufheben (nur die eigene) */
export async function entblocken(ichId: string, zielId: string): Promise<boolean> {
  const weg = await db
    .delete(blockierung)
    .where(and(eq(blockierung.userId, ichId), eq(blockierung.blockiertId, zielId)))
    .returning({ id: blockierung.blockiertId });
  return weg.length > 0;
}

/** Sind beide schon gemeinsam in einer Klasse, einem Kurs (Klasse mit Lehrkraft) oder einer Gruppe? */
export async function gemeinsamDabei(a: string, b: string): Promise<boolean> {
  const vonB = db.select({ id: klassenMitglied.klasseId }).from(klassenMitglied).where(eq(klassenMitglied.userId, b));
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(klassenMitglied)
    .where(and(eq(klassenMitglied.userId, a), inArray(klassenMitglied.klasseId, vonB)));
  return (z?.n ?? 0) > 0;
}

/** Schüler:innen ohne ausdrückliches „mindestens 14“ (mind14 false oder noch nicht beantwortet) zählen als „unter 14“ – wie überall im Kinderschutz. */
export async function unter14(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const zeilen = await db
    .select({ id: user.id })
    .from(user)
    .where(and(inArray(user.id, [...new Set(ids)]), eq(user.role, "mitglied"), sql`${user.mind14} is not true`));
  return new Set(zeilen.map((z) => z.id));
}

export type KontaktErgebnis = { ok: true } | { ok: false; grund: "blockiert" | "unter14_ich" | "unter14_ziel" };

/**
 * Darf „ich“ die Person „ziel“ von sich aus erreichen (Einladung per Name und alles, was später an Kontakt dazukommt)?
 *   blockiert     – eine der beiden hat die andere blockiert
 *   unter14_ich   – ich bin unter 14 und wir sind noch nirgends gemeinsam
 *   unter14_ziel  – die Person ist unter 14 und wir sind noch nirgends gemeinsam
 * Die Aufrufer zeigen bei „blockiert“ und „unter14_ziel“ dieselbe Antwort wie „nicht gefunden“ (verrät weder Blockierung
 * noch Alter), bei „unter14_ich“ einen Hinweis.
 */
export async function kontaktErlaubt(ichId: string, zielId: string): Promise<KontaktErgebnis> {
  if (await blockiertZwischen(ichId, zielId)) return { ok: false, grund: "blockiert" };
  const kinder = await unter14([ichId, zielId]);
  if (kinder.size && !(await gemeinsamDabei(ichId, zielId))) return { ok: false, grund: kinder.has(ichId) ? "unter14_ich" : "unter14_ziel" };
  return { ok: true };
}

/** Hinweis für Personen unter 14, die jemanden Fremden einladen wollen */
export const UNTER14_HINWEIS = "Unter 14 kannst du per Name nur Leute einladen, mit denen du schon in einer Klasse oder Gruppe bist. Gib sonst den Code der Gruppe weiter.";
