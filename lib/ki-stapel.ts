import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { SpaeterNachsehen, type JobKontext } from "@/lib/jobs";

/**
 * KI zum halben Preis über die Batch-Schnittstelle („Stapel“) – für Arbeit, die nicht eilt (Mitschriften abschreiben).
 * Anthropic arbeitet den Stapel meist in Minuten ab, garantiert sind 24 Stunden.
 *
 * Ablauf in einem Job der Warteschlange (lib/jobs.ts):
 *   1. Lauf: Anfrage als Stapel abschicken, Nummer in den Job-Daten merken → SpaeterNachsehen (in 2 Minuten wieder)
 *   2. Lauf …: fertig? → Antwort zurückgeben. Noch nicht? → wieder SpaeterNachsehen (Abstand wächst bis 15 Minuten)
 * Geht beim Stapel etwas schief (abgelaufen, Fehler, nach 26 Stunden nicht fertig), wird direkt gefragt – zum normalen Preis.
 */

type Params = Anthropic.MessageCreateParamsNonStreaming;
export type StapelErgebnis = { antwort: Anthropic.Message; stapel: boolean };
type Merker = { id: string; seit: number };

const MAX_WARTEN_MS = 26 * 3600_000;
/** erster Blick nach dem Abschicken (in den Browser-Tests kürzer: KI_STAPEL_PAUSE_MS) */
const ERSTER_BLICK_MS = Number(process.env.KI_STAPEL_PAUSE_MS) || 2 * 60_000;

export async function stapelOderDirekt(
  client: Anthropic,
  params: Params,
  opt: { aktiv: boolean; k?: JobKontext; daten?: Record<string, unknown>; schluessel?: string },
): Promise<StapelErgebnis> {
  const direkt = async () => ({ antwort: await client.messages.stream(params).finalMessage(), stapel: false });
  if (!opt.aktiv || !opt.k || !opt.daten) return direkt();
  const feld = opt.schluessel ?? "stapel";
  const m = opt.daten[feld] as Merker | null | undefined;

  if (!m?.id) {
    const b = await client.messages.batches.create({ requests: [{ custom_id: "a", params }] });
    throw new SpaeterNachsehen("Wartet auf die KI (Stapel, halber Preis) …", ERSTER_BLICK_MS, { [feld]: { id: b.id, seit: Date.now() } satisfies Merker });
  }

  const b = await client.messages.batches.retrieve(m.id);
  const gewartet = Date.now() - m.seit;
  if (b.processing_status !== "ended") {
    if (gewartet > MAX_WARTEN_MS) {
      await client.messages.batches.cancel(m.id).catch(() => {});
      return direkt();
    }
    // erst oft, dann seltener nachsehen: 2 … 15 Minuten
    const ms = Math.min(15 * 60_000, Math.max(ERSTER_BLICK_MS, gewartet / 4));
    throw new SpaeterNachsehen("Wartet auf die KI (Stapel, halber Preis) …", ms);
  }
  for await (const r of await client.messages.batches.results(m.id)) {
    if (r.custom_id !== "a") continue;
    if (r.result.type === "succeeded") return { antwort: r.result.message, stapel: true };
    break;
  }
  // abgelaufen, abgebrochen oder Fehler: direkt fragen
  return direkt();
}
