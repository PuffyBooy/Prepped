import "server-only";
import { and, desc, eq, inArray, like, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tutorChat, tutorNachricht } from "@/lib/db/schema";
import { teileKuerzen, teileLesen, type Karte, type Teil } from "@/lib/tutor-teile";

/**
 * Gespeicherte Tutor-Gespräche. Jede Funktion bekommt die userId und liest/ändert
 * nur Gespräche dieser Person. Fotos werden nie gespeichert, nur der Vermerk „mit Foto“.
 */


export type ChatKurz = { id: number; bereich: string; titel: string; aktualisiertAm: Date; anzahl: number };
/** teile: Antwort mit Werkzeugen (Text, ✓-Zeilen, Karten – lib/tutor-teile.ts), sonst nur text */
export type ChatNachricht = { rolle: "user" | "assistant"; text: string; mitFoto: boolean; teile?: Teil[] | null };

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
  // Alte Gespräche löscht lib/aufraeumen.ts (Frist im Admin einstellbar)
  const [neu] = await db.insert(tutorChat).values({ userId, bereich, titel: chatTitel(ersteFrage) }).returning({ id: tutorChat.id });
  return neu.id;
}

export async function nachrichtenSpeichern(chatId: number, nachrichten: ChatNachricht[]) {
  const echte = nachrichten.filter((n) => n.text.trim() || n.mitFoto || n.teile?.length);
  if (!echte.length) return;
  await db
    .insert(tutorNachricht)
    .values(echte.map((n) => ({ chatId, rolle: n.rolle, text: n.text.slice(0, 20_000), mitFoto: n.mitFoto, teile: n.teile?.some((t) => t.typ !== "text") ? teileKuerzen(n.teile) : null })));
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
    .select({ rolle: tutorNachricht.rolle, text: tutorNachricht.text, mitFoto: tutorNachricht.mitFoto, teile: tutorNachricht.teile })
    .from(tutorNachricht)
    .where(eq(tutorNachricht.chatId, c.id))
    .orderBy(tutorNachricht.id);
  return {
    id: c.id,
    bereich: c.bereich,
    titel: c.titel,
    aktualisiertAm: c.aktualisiertAm,
    anzahl: nachrichten.length,
    nachrichten: nachrichten.map((n) => ({ rolle: n.rolle === "assistant" ? "assistant" : "user", text: n.text, mitFoto: n.mitFoto, teile: teileLesen(n.teile) })),
  };
}

export async function chatsLoeschen(userId: string, ids: number[] | "alle") {
  if (ids === "alle") await db.delete(tutorChat).where(eq(tutorChat.userId, userId));
  else if (ids.length) await db.delete(tutorChat).where(and(eq(tutorChat.userId, userId), inArray(tutorChat.id, ids)));
}

/**
 * Eine Karte in einem eigenen gespeicherten Gespräch ändern (z. B. „abhaken?“ → erledigt). `aendern` bekommt die
 * gespeicherte Karte und gibt die neue zurück (oder null = nichts ändern). Gibt die neue Karte zurück, sonst null.
 */
export async function karteAendern<K extends Karte>(
  userId: string,
  chatId: number,
  karteId: string,
  aendern: (k: Karte) => Promise<K | null>,
): Promise<K | null> {
  if (!(await eigenerChat(userId, chatId))) return null;
  const zeilen = await db
    .select({ id: tutorNachricht.id, teile: tutorNachricht.teile })
    .from(tutorNachricht)
    .where(and(eq(tutorNachricht.chatId, chatId), sql`${tutorNachricht.teile} is not null`))
    .orderBy(desc(tutorNachricht.id))
    .limit(200);
  const finden = (roh: unknown) => {
    const teile = teileLesen(roh);
    const i = teile?.findIndex((t) => t.typ === "karte" && "id" in t.karte && t.karte.id === karteId) ?? -1;
    return teile && i >= 0 ? { teile, i } : null;
  };
  const z = zeilen.find((x) => finden(x.teile));
  if (!z) return null;
  // Lesen, ändern, schreiben in einer Transaktion mit gesperrter Zeile: zwei schnelle Klicks auf „Ja“ (oder zwei Tabs)
  // finden so nicht beide die Karte noch „offen“ vor. db.transaction setzt Rolle und Person für RLS (lib/db/index.ts).
  return db.transaction(async (tx) => {
    const [zeile] = await tx.select({ teile: tutorNachricht.teile }).from(tutorNachricht).where(eq(tutorNachricht.id, z.id)).for("update");
    const g = zeile ? finden(zeile.teile) : null;
    if (!g) return null;
    const alt = g.teile[g.i];
    if (alt.typ !== "karte") return null;
    const neu = await aendern(alt.karte);
    if (!neu) return null;
    g.teile[g.i] = { typ: "karte", karte: neu };
    await tx.update(tutorNachricht).set({ teile: g.teile }).where(eq(tutorNachricht.id, z.id));
    return neu;
  });
}
