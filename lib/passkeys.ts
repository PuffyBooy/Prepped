import "server-only";
import { and, asc, count, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { passkey } from "@/lib/db/schema";

/**
 * Passkeys (Better Auth, @better-auth/passkey): Anlegen, Umbenennen, Entfernen macht der Browser über authClient.passkey.
 * Hier nur Lesen (Konto-Seite), Prüfen fürs Protokoll und das Entfernen durch den Admin.
 */

export type PasskeyZeile = { id: string; name: string; angelegt: string | null };

/** Die Passkeys einer Person, älteste zuerst (für „Mein Konto“) */
export async function passkeysVon(userId: string): Promise<PasskeyZeile[]> {
  const zeilen = await db
    .select({ id: passkey.id, name: passkey.name, angelegt: passkey.createdAt })
    .from(passkey)
    .where(eq(passkey.userId, userId))
    .orderBy(asc(passkey.createdAt));
  return zeilen.map((z) => ({ id: z.id, name: z.name || "Passkey", angelegt: z.angelegt ? z.angelegt.toISOString() : null }));
}

/** Wie viele Passkeys hat die Person? Mit „seit“ nur die, die danach angelegt wurden. */
export async function passkeyAnzahl(userId: string, seit?: Date) {
  const [z] = await db
    .select({ n: count() })
    .from(passkey)
    .where(seit ? and(eq(passkey.userId, userId), gte(passkey.createdAt, seit)) : eq(passkey.userId, userId));
  return z?.n ?? 0;
}

/** Admin: alle Passkeys einer Person löschen (Gerät verloren). Gibt die Anzahl zurück. */
export async function passkeysEntfernen(userId: string) {
  const weg = await db.delete(passkey).where(eq(passkey.userId, userId)).returning({ id: passkey.id });
  return weg.length;
}
