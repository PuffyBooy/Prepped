import "server-only";
import { nutzungAktiv, nutzungKennung } from "@/lib/nutzung";

/**
 * Nutzungsanalyse (PostHog) beim Löschen eines Kontos mitlöschen: die Person samt Ereignissen und Sitzungsaufzeichnungen.
 * Nur wenn POSTHOG_PERSONAL_KEY (Persönlicher API-Schlüssel mit Recht „person:write“) und POSTHOG_PROJEKT (Projekt-ID) gesetzt sind.
 * Fehlen die beiden, aber die Messung läuft (POSTHOG_KEY), steht eine Warnung mit der Kennung im Server-Log.
 * Best effort: wirft nie, damit das Löschen des Kontos selbst nie daran scheitert.
 *
 * API (Stand 12/2026, posthog.com/docs/api/persons): POST /api/projects/:projekt/persons/bulk_delete/ mit
 * `distinct_ids` – findet die Person direkt über unsere Kennung (kein vorheriges Suchen nötig). PostHog löscht
 * asynchron (Antwort 202) und nur Ereignisse, die vor der Anfrage erfasst wurden.
 */
export async function nutzungDatenLoeschen(userId: string): Promise<void> {
  try {
    const key = process.env.POSTHOG_PERSONAL_KEY;
    const projekt = process.env.POSTHOG_PROJEKT;
    if (!key || !projekt) {
      // Messung läuft, aber Löschen ist nicht eingerichtet: laut lauter Hinweis (docs/posthog.md), damit es auffällt –
      // die Daten der Person bleiben sonst bis zum Ablauf der Aufbewahrung (12 Monate) bei PostHog
      if (nutzungAktiv())
        console.warn(
          `PostHog: Konto gelöscht, aber POSTHOG_PERSONAL_KEY/POSTHOG_PROJEKT fehlen – Daten der Person (Kennung ${nutzungKennung(userId)}) bitte in PostHog von Hand löschen (docs/posthog.md)`,
        );
      return;
    }
    const host = (process.env.POSTHOG_APP_HOST || "https://eu.posthog.com").replace(/\/+$/, "");
    const r = await fetch(`${host}/api/projects/${encodeURIComponent(projekt)}/persons/bulk_delete/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ distinct_ids: [nutzungKennung(userId)], delete_events: true, delete_recordings: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) console.warn(`PostHog: Person konnte nicht gelöscht werden (HTTP ${r.status})`);
  } catch (e) {
    console.warn("PostHog: Person konnte nicht gelöscht werden", e instanceof Error ? e.message : e);
  }
}
