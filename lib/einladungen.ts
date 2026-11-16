import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einladung, klasse, klassenMitglied, user } from "@/lib/db/schema";

/**
 * Einladungslinks: /einladung/<token>.
 * Wer den Link hat, kann sich OHNE Klassen-Code registrieren und bekommt die Rolle (z. B. Lehrkraft)
 * und – falls gesetzt – gleich die Klasse. Links laufen ab, lassen sich widerrufen und
 * haben eine Höchstzahl an Nutzungen (0 = beliebig oft bis zum Ablauf).
 */

export const EINLADUNG_ROLLEN = { lehrkraft: "Lehrkraft", mitglied: "Schüler" } as const;
export type EinladungRolle = keyof typeof EINLADUNG_ROLLEN;
export type Einladung = typeof einladung.$inferSelect;
export type EinladungStatus = "gueltig" | "abgelaufen" | "aufgebraucht" | "widerrufen";

export const STATUS_TEXT: Record<EinladungStatus, string> = {
  gueltig: "gültig",
  abgelaufen: "abgelaufen",
  aufgebraucht: "aufgebraucht",
  widerrufen: "widerrufen",
};

export function einladungStatus(e: Pick<Einladung, "widerrufen" | "gueltigBis" | "maxNutzungen" | "nutzungen">, jetzt = new Date()): EinladungStatus {
  if (e.widerrufen) return "widerrufen";
  if (e.gueltigBis <= jetzt) return "abgelaufen";
  if (e.maxNutzungen > 0 && e.nutzungen >= e.maxNutzungen) return "aufgebraucht";
  return "gueltig";
}

export function einladungPfad(token: string) {
  return `/einladung/${token}`;
}

export async function einladungAnlegen(d: {
  rolle: EinladungRolle;
  klasseId: number | null;
  email: string | null;
  notiz: string;
  maxNutzungen: number;
  tage: number;
  von: string;
}): Promise<Einladung> {
  const [neu] = await db
    .insert(einladung)
    .values({
      token: randomBytes(18).toString("base64url"),
      rolle: d.rolle,
      klasseId: d.klasseId,
      email: d.email,
      notiz: d.notiz,
      maxNutzungen: d.maxNutzungen,
      gueltigBis: new Date(Date.now() + d.tage * 24 * 60 * 60 * 1000),
      erstelltVon: d.von,
    })
    .returning();
  return neu;
}

export async function einladungenLesen() {
  return db
    .select({ e: einladung, klasseName: klasse.name })
    .from(einladung)
    .leftJoin(klasse, eq(klasse.id, einladung.klasseId))
    .orderBy(desc(einladung.erstelltAm));
}

/** Zum Anzeigen der Einladungsseite: Einladung + Klassenname, oder null wenn der Token unbekannt ist. */
export async function einladungZuToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const [z] = await db
    .select({ e: einladung, klasseName: klasse.name })
    .from(einladung)
    .leftJoin(klasse, eq(klasse.id, einladung.klasseId))
    .where(eq(einladung.token, token));
  return z ? { ...z, status: einladungStatus(z.e) } : null;
}

/**
 * Eine Nutzung reservieren (in EINEM Schritt in der Datenbank, damit ein Link mit 1 Nutzung
 * nicht von zwei Leuten gleichzeitig eingelöst werden kann). null = nicht (mehr) gültig.
 */
export async function nutzungReservieren(token: string): Promise<Einladung | null> {
  const [e] = await db
    .update(einladung)
    .set({ nutzungen: sql`${einladung.nutzungen} + 1`, zuletztGenutzt: new Date() })
    .where(
      and(
        eq(einladung.token, token),
        eq(einladung.widerrufen, false),
        sql`${einladung.gueltigBis} > now()`,
        sql`(${einladung.maxNutzungen} = 0 or ${einladung.nutzungen} < ${einladung.maxNutzungen})`,
      ),
    )
    .returning();
  return e ?? null;
}

/** Falls das Registrieren danach scheitert: die Nutzung zurückgeben. */
export async function nutzungZurueckgeben(id: number) {
  await db
    .update(einladung)
    .set({ nutzungen: sql`greatest(${einladung.nutzungen} - 1, 0)` })
    .where(eq(einladung.id, id));
}

/**
 * Rolle und Klasse aus der Einladung vergeben. Die Rolle wird nur ERHÖHT (Schüler → Lehrkraft),
 * nie verringert – ein Admin bleibt Admin.
 */
export async function einladungAnwenden(userId: string, e: Pick<Einladung, "rolle" | "klasseId">) {
  if (e.rolle === "lehrkraft") {
    await db.update(user).set({ role: "lehrkraft", updatedAt: new Date() }).where(and(eq(user.id, userId), eq(user.role, "mitglied")));
  }
  if (e.klasseId) {
    const rolleInKlasse = e.rolle === "lehrkraft" ? "lehrkraft" : "schueler";
    await db
      .insert(klassenMitglied)
      .values({ klasseId: e.klasseId, userId, rolle: rolleInKlasse })
      .onConflictDoUpdate({ target: [klassenMitglied.klasseId, klassenMitglied.userId], set: { rolle: rolleInKlasse } });
  }
}

export async function einladungWiderrufen(id: number) {
  await db.update(einladung).set({ widerrufen: true }).where(eq(einladung.id, id));
}

export async function einladungLoeschen(id: number) {
  await db.delete(einladung).where(eq(einladung.id, id));
}

/** Wie viele Einladungen gerade gültig sind (für die Admin-Übersicht). */
export async function gueltigeEinladungen() {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(einladung)
    .where(
      and(
        eq(einladung.widerrufen, false),
        sql`${einladung.gueltigBis} > now()`,
        sql`(${einladung.maxNutzungen} = 0 or ${einladung.nutzungen} < ${einladung.maxNutzungen})`,
      ),
    );
  return z?.n ?? 0;
}
