import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tutorFrage } from "@/lib/db/schema";
import { tageslimitFuer } from "@/lib/einstellungen";
import { bremseFuer } from "@/lib/kostenbremse";
import { heuteInWien } from "@/lib/zeit";

/**
 * Tageslimit der KI-Fragen pro Person (Tutor, Rückmeldung zu „In eigenen Worten“ …).
 * Eine Frage wird VOR dem KI-Aufruf gebucht; die Sperre (advisory lock) verhindert, dass zwei gleichzeitige Anfragen
 * das Limit austricksen. Schlägt der Aufruf fehl, wird sie wieder storniert.
 */
export async function frageBuchen(
  userId: string,
  themaId: string,
): Promise<{ erlaubt: false; bisher: number; limit: number; grund?: string } | { erlaubt: true; bisher: number; limit: number; id: number }> {
  const limit = await tageslimitFuer(userId);
  const tag = heuteInWien();
  const ergebnis = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
    const [zeile] = await tx
      .select({ anzahl: sql<number>`count(*)::int` })
      .from(tutorFrage)
      .where(and(eq(tutorFrage.userId, userId), eq(tutorFrage.tag, tag)));
    const bisher = zeile?.anzahl ?? 0;
    if (bisher >= limit) return { erlaubt: false as const, bisher, limit };
    const [neu] = await tx.insert(tutorFrage).values({ userId, themaId, tag }).returning({ id: tutorFrage.id });
    return { erlaubt: true as const, bisher: bisher + 1, limit, id: neu.id };
  });
  if (ergebnis.erlaubt) return ergebnis;
  // Kostenbremse (lib/kostenbremse.ts): freundlicher Satz statt „alle Fragen gestellt“, wenn gerade gedrosselt wird
  const b = await bremseFuer(userId);
  return b.gedrosselt ? { ...ergebnis, grund: `${b.grund} Bis dahin gibt es ${b.drosselFragen === 1 ? "eine Tutor-Frage" : `${b.drosselFragen} Tutor-Fragen`} pro Tag.` } : ergebnis;
}

/** Fehlgeschlagene Anfragen zählen nicht zum Tageslimit */
export async function frageStornieren(id: number) {
  await db.delete(tutorFrage).where(eq(tutorFrage.id, id));
}

/** Verbrauchte Tokens zur gebuchten Frage notieren (für die Kosten-Übersicht im Admin) */
export async function frageTokens(id: number, u: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }) {
  await db
    .update(tutorFrage)
    .set({ inputTokens: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), outputTokens: u.output_tokens })
    .where(eq(tutorFrage.id, id));
}
