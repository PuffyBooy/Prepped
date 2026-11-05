/**
 * Server-Route für den KI-Tutor: POST /api/tutor
 *
 * Der Browser schickt die Frage hierher, NICHT direkt an Anthropic.
 * So bleibt der API-Key auf dem Server und wir können das Tageslimit prüfen.
 * Die Antwort wird Stück für Stück zurückgeschickt (Streaming), damit man
 * sie schon lesen kann, während sie noch entsteht.
 */
import Anthropic from "@anthropic-ai/sdk";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { tutorFrage } from "@/lib/db/schema";
import { tageslimitLesen } from "@/lib/einstellungen";
import { bereichLesen } from "@/lib/inhalte";
import { nutzerLesen } from "@/lib/session";
import { bereichHinweis, MAX_FRAGE_LAENGE, MAX_NACHRICHTEN, systemPrompt, themaMaterialLesen, tutorEinstellungen } from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";

const anfrageSchema = z.object({
  // "fach/thema/bereich"
  bereich: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/),
  verlauf: z
    .array(
      z.object({
        rolle: z.enum(["user", "assistant"]),
        text: z.string().min(1).max(8000),
      }),
    )
    .min(1),
});

function fehler(status: number, nachricht: string, extra: Record<string, unknown> = {}) {
  return Response.json({ fehler: nachricht, ...extra }, { status });
}

export async function POST(anfrage: Request) {
  const nutzer = await nutzerLesen();
  if (!nutzer) return fehler(401, "Bitte melde dich an.");

  if (!tutorEinstellungen.apiKeyVorhanden) {
    return fehler(503, "Der Tutor ist noch nicht eingerichtet (es fehlt der API-Key in der .env).");
  }

  const geprueft = anfrageSchema.safeParse(await anfrage.json().catch(() => null));
  if (!geprueft.success) return fehler(400, "Ungültige Anfrage.");

  const [fachSlug, themaSlug, bereichSlug] = geprueft.data.bereich.split("/");
  const gefunden = await bereichLesen(fachSlug, themaSlug, bereichSlug, { auchUnsichtbare: nutzer.rolle === "admin" });
  if (!gefunden) return fehler(404, "Diesen Bereich gibt es nicht.");
  const { thema, bereich } = gefunden;

  // Nur die letzten Nachrichten mitschicken, und das Gespräch muss mit einer Frage beginnen und enden.
  let verlauf = geprueft.data.verlauf.slice(-MAX_NACHRICHTEN);
  while (verlauf.length && verlauf[0].rolle !== "user") verlauf = verlauf.slice(1);
  const letzte = verlauf.at(-1);
  if (!letzte || letzte.rolle !== "user") return fehler(400, "Die letzte Nachricht muss eine Frage sein.");
  if (letzte.text.length > MAX_FRAGE_LAENGE) {
    return fehler(400, `Deine Frage ist zu lang (höchstens ${MAX_FRAGE_LAENGE} Zeichen).`);
  }

  // Tageslimit prüfen und die Frage gleich eintragen. Die Sperre (advisory lock)
  // sorgt dafür, dass zwei gleichzeitige Fragen das Limit nicht austricksen können.
  const limit = await tageslimitLesen();
  const tag = heuteInWien();
  const ergebnis = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${nutzer.id}))`);
    const [zeile] = await tx
      .select({ anzahl: sql<number>`count(*)::int` })
      .from(tutorFrage)
      .where(and(eq(tutorFrage.userId, nutzer.id), eq(tutorFrage.tag, tag)));
    const bisher = zeile?.anzahl ?? 0;
    if (bisher >= limit) return { erlaubt: false as const, bisher };
    const [neu] = await tx
      .insert(tutorFrage)
      .values({ userId: nutzer.id, themaId: bereich.id, tag })
      .returning({ id: tutorFrage.id });
    return { erlaubt: true as const, bisher: bisher + 1, id: neu.id };
  });

  if (!ergebnis.erlaubt) {
    return fehler(429, `Du hast heute schon alle ${limit} Fragen gestellt. Morgen geht es weiter!`, {
      uebrig: 0,
      limit,
    });
  }

  const system = systemPrompt(thema, await themaMaterialLesen(thema));
  const client = new Anthropic(); // liest ANTHROPIC_API_KEY aus der Umgebung
  const encoder = new TextEncoder();
  const frageId = ergebnis.id;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let etwasGesendet = false;
      try {
        const antwort = client.messages.stream(
          {
            model: tutorEinstellungen.modell,
            max_tokens: tutorEinstellungen.maxTokens,
            output_config: { effort: tutorEinstellungen.effort },
            // Der Systemprompt mit dem Seitentext ist bei jeder Frage zum selben Thema gleich.
            // cache_control lässt Anthropic ihn zwischenspeichern: das spart Kosten und Zeit.
            system: [
              { type: "text", text: system, cache_control: { type: "ephemeral" } },
              { type: "text", text: bereichHinweis(bereich) },
            ],
            messages: verlauf.map((n) => ({ role: n.rolle, content: n.text })),
          },
          { signal: anfrage.signal },
        );

        antwort.on("text", (stueck) => {
          etwasGesendet = true;
          controller.enqueue(encoder.encode(stueck));
        });

        const fertig = await antwort.finalMessage();
        const u = fertig.usage;
        await db
          .update(tutorFrage)
          .set({
            inputTokens: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
            outputTokens: u.output_tokens,
          })
          .where(eq(tutorFrage.id, frageId));

        if (fertig.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n(Die Antwort war zu lang und wurde abgeschnitten. Frag gern nach dem Rest.)"));
        } else if (fertig.stop_reason === "refusal") {
          controller.enqueue(encoder.encode("\n\n(Darauf kann ich leider nicht antworten. Stell die Frage bitte anders.)"));
        }
      } catch (e) {
        // Fehlgeschlagene Fragen zählen nicht zum Tageslimit.
        if (!etwasGesendet) await db.delete(tutorFrage).where(eq(tutorFrage.id, frageId));
        if (!anfrage.signal.aborted) {
          console.error("[tutor] Fehler bei der Anthropic-Anfrage:", e);
          let text = "Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.";
          if (e instanceof Anthropic.RateLimitError) text = "Der Tutor ist gerade überlastet. Versuch es in einer Minute nochmal.";
          else if (e instanceof Anthropic.AuthenticationError) text = "Der API-Key des Tutors stimmt nicht. Bitte dem Admin Bescheid sagen.";
          controller.enqueue(encoder.encode(`${etwasGesendet ? "\n\n" : ""}⚠ ${text}`));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      // sagt nginx, dass die Antwort sofort weitergereicht werden soll (Streaming)
      "X-Accel-Buffering": "no",
      "X-Fragen-Uebrig": String(Math.max(0, limit - ergebnis.bisher)),
      "X-Fragen-Limit": String(limit),
    },
  });
}
