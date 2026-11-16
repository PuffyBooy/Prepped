import "server-only";
import { and, desc, eq, inArray, like, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tutorChat, tutorNachricht } from "@/lib/db/schema";

/**
 * Gespeicherte Tutor-Gespräche. Jede Funktion bekommt die userId und liest/ändert
 * nur Gespräche dieser Person. Fotos werden nie gespeichert, nur der Vermerk „mit Foto“.
 */

/** Nach so vielen Tagen ohne neue Nachricht wird ein Gespräch gelöscht. */
export const CHAT_AUFBEWAHRUNG_TAGE = 180;

export type ChatKurz = { id: number; bereich: string; titel: string; aktualisiertAm: Date; anzahl: number };
export type ChatNachricht = { rolle: "user" | "assistant"; text: string; mitFoto: boolean };

/** Titel aus der ersten Frage: kurz und ohne Zeilenumbrüche. */
export function chatTitel(frage: string) {
  const t = frage.replace(/\s+/g, " ").trim();
  return t.length > 70 ? t.slice(0, 67) + " …" : t || "Foto";
}

/** Gibt die id zurück, wenn das Gespräch dieser Person gehört, sonst null. */
export async function eigenerChat(userId: string, chatId: number): Promise<number | null> {
  const [c] = await db
    .select({ id: tutorChat.id })
    .from(tutorChat)
    .where(and(eq(tutorChat.id, chatId), eq(tutorChat.userId, userId)));
  return c?.id ?? null;
}

export async function chatAnlegen(userId: string, bereich: string, ersteFrage: string): Promise<number> {
  // Bei der Gelegenheit alte Gespräche aller Personen aufräumen (schnell dank Index)
  await db.delete(tutorChat).where(lt(tutorChat.aktualisiertAm, sql`now() - make_interval(days => ${CHAT_AUFBEWAHRUNG_TAGE})`));
  const [neu] = await db.insert(tutorChat).values({ userId, bereich, titel: chatTitel(ersteFrage) }).returning({ id: tutorChat.id });
  return neu.id;
}

export async function nachrichtenSpeichern(chatId: number, nachrichten: ChatNachricht[]) {
  const echte = nachrichten.filter((n) => n.text.trim() || n.mitFoto);
  if (!echte.length) return;
  await db.insert(tutorNachricht).values(echte.map((n) => ({ chatId, rolle: n.rolle, text: n.text.slice(0, 20_000), mitFoto: n.mitFoto })));
  await db.update(tutorChat).set({ aktualisiertAm: new Date() }).where(eq(tutorChat.id, chatId));
}

/** Eigene Gespräche, neueste zuerst. Mit thema ("fach/thema") nur die zu diesem Thema. */
export async function chatsLesen(userId: string, { thema, max = 100 }: { thema?: string; max?: number } = {}): Promise<ChatKurz[]> {
  const bedingung = thema
    ? and(eq(tutorChat.userId, userId), like(tutorChat.bereich, `${thema.replace(/[%_\\]/g, "")}/%`))
    : eq(tutorChat.userId, userId);
  const zeilen = await db
    .select({
      id: tutorChat.id,
      bereich: tutorChat.bereich,
      titel: tutorChat.titel,
      aktualisiertAm: tutorChat.aktualisiertAm,
      // Spalten ausdrücklich mit Tabellennamen: Drizzle schreibt sonst nur "id", und das wäre
      // in der Unterabfrage die id der Nachricht statt die des Gesprächs (falsche Anzahl).
      anzahl: sql<number>`(select count(*)::int from "tutor_nachricht" n where n."chat_id" = "tutor_chat"."id")`,
    })
    .from(tutorChat)
    .where(bedingung)
    .orderBy(desc(tutorChat.aktualisiertAm))
    .limit(max);
  return zeilen;
}

/** Ein eigenes Gespräch mit allen Nachrichten (oder null). */
export async function chatLesen(userId: string, chatId: number): Promise<(ChatKurz & { nachrichten: ChatNachricht[] }) | null> {
  const [c] = await db
    .select()
    .from(tutorChat)
    .where(and(eq(tutorChat.id, chatId), eq(tutorChat.userId, userId)));
  if (!c) return null;
  const nachrichten = await db
    .select({ rolle: tutorNachricht.rolle, text: tutorNachricht.text, mitFoto: tutorNachricht.mitFoto })
    .from(tutorNachricht)
    .where(eq(tutorNachricht.chatId, c.id))
    .orderBy(tutorNachricht.id);
  return {
    id: c.id,
    bereich: c.bereich,
    titel: c.titel,
    aktualisiertAm: c.aktualisiertAm,
    anzahl: nachrichten.length,
    nachrichten: nachrichten.map((n) => ({ rolle: n.rolle === "assistant" ? "assistant" : "user", text: n.text, mitFoto: n.mitFoto })),
  };
}

export async function chatsLoeschen(userId: string, ids: number[] | "alle") {
  if (ids === "alle") await db.delete(tutorChat).where(eq(tutorChat.userId, userId));
  else if (ids.length) await db.delete(tutorChat).where(and(eq(tutorChat.userId, userId), inArray(tutorChat.id, ids)));
}
