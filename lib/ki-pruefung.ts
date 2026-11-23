import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { kostenMikro, seitenbauProbe } from "@/lib/ki-bau";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";

/**
 * Prüflauf (Admin → KI): feste, kleine Probe-Aufträge an die eingestellten Modelle. Zeigt nach einem Modellwechsel oder
 * einem Update, ob Tutor und Seitenbau noch brauchbare Antworten liefern. Läuft nur auf Knopfdruck (kostet ein paar Cent).
 */
export type PruefFall = { name: string; modell: string; ok: boolean; text: string; ms: number; kostenMikro: number };
export type PruefLauf = { zeit: string; faelle: PruefFall[] };
const SCHLUESSEL = "ki_pruefung";

export async function kiPruefungLesen(): Promise<PruefLauf | null> {
  try {
    const roh = await lesen(SCHLUESSEL);
    return roh ? (JSON.parse(roh) as PruefLauf) : null;
  } catch {
    return null;
  }
}

async function fall(name: string, modell: string, f: () => Promise<{ ok: boolean; text: string; kosten: number }>): Promise<PruefFall> {
  const start = Date.now();
  try {
    const r = await f();
    return { name, modell, ok: r.ok, text: r.text, ms: Date.now() - start, kostenMikro: r.kosten };
  } catch (e) {
    return { name, modell, ok: false, text: (e instanceof Error ? e.message : String(e)).slice(0, 200), ms: Date.now() - start, kostenMikro: 0 };
  }
}

export async function kiPruefungStarten(userId: string): Promise<PruefLauf> {
  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 5 * 60_000 });
  const buchen = async (modell: string, usage: Anthropic.Usage | Anthropic.Beta.BetaUsage) => {
    const k = kostenMikro(modell, usage);
    await db.insert(kiNutzung).values({ userId, zweck: "ki_pruefung", modell, eingabeTokens: usage.input_tokens, ausgabeTokens: usage.output_tokens, kostenMikro: k });
    return k;
  };
  const faelle = [
    await fall("Tutor antwortet auf Deutsch, kurz", e.modell, async () => {
      const a = await client.messages
        .stream({
          model: e.modell,
          max_tokens: Math.min(e.maxTokens, 1500),
          system: "Du bist der Lern-Tutor einer österreichischen Lernplattform. Antworte auf Deutsch, kurz und freundlich.",
          messages: [{ role: "user", content: "Was ist die Ableitung von x²? Bitte in höchstens zwei Sätzen." }],
          output_config: { effort: e.effort },
        })
        .finalMessage();
      const text = a.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      const kosten = await buchen(a.model, a.usage);
      if (a.stop_reason !== "end_turn") return { ok: false, text: `Ende: ${a.stop_reason}`, kosten };
      if (!text) return { ok: false, text: "Leere Antwort.", kosten };
      if (text.length > 1200) return { ok: false, text: `Zu lang (${text.length} Zeichen).`, kosten };
      return { ok: true, text: `„${text.slice(0, 90)}${text.length > 90 ? "…" : ""}“`, kosten };
    }),
    await fall("Seitenbau liefert eine gültige Seite", e.modellSeiten, async () => {
      const r = await seitenbauProbe(client, e.modellSeiten, "low");
      return { ok: r.ok, text: r.text, kosten: await buchen(r.antwort.model, r.antwort.usage) };
    }),
  ];
  const lauf: PruefLauf = { zeit: new Date().toISOString(), faelle };
  await schreiben(SCHLUESSEL, JSON.stringify(lauf));
  return lauf;
}
