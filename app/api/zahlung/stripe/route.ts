/**
 * Webhook von Stripe (Bezahlen für Plus, docs/bezahlen.md): POST /api/zahlung/stripe
 *
 * Ohne Login, aber nur mit gültiger Signatur (Header Stripe-Signature, HMAC-SHA256 mit STRIPE_WEBHOOK_SECRET über den
 * unveränderten Text – darum wird der Rohtext gelesen, nicht JSON). Antworten:
 *   200 erledigt, schon verarbeitet oder nicht gebraucht (unbekannte Ereignisse)
 *   400 Signatur falsch/zu alt oder kein gültiges Ereignis
 *   404 Stripe hier nicht eingerichtet (kein Webhook-Geheimnis)
 *   500 vorübergehender Fehler (Stripe versucht es später nochmal)
 * Verarbeitung: lib/zahlung-stripe.ts → stripeWebhook. In proxy.ts ausgenommen (kein Login, keine Bremse pro IP –
 * Stripe schickt viele Meldungen von wenigen Adressen).
 */
import { stripeWebhook } from "@/lib/zahlung-stripe";
import { stripeKonfig } from "@/lib/zahlung-stripe-rein";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** größte Meldung, die wir annehmen (Stripe-Ereignisse sind wenige KB groß) */
const MAX_BYTES = 512 * 1024;

function antwort(status: number, text: string) {
  return Response.json({ ok: status === 200, text }, { status, headers: { "cache-control": "no-store" } });
}

export async function POST(anfrage: Request) {
  if (!stripeKonfig().webhookGeheimnis) return antwort(404, "nicht eingerichtet");
  const laenge = Number(anfrage.headers.get("content-length") ?? "0");
  if (laenge > MAX_BYTES) return antwort(413, "zu groß");
  const roh = await anfrage.text();
  if (roh.length > MAX_BYTES) return antwort(413, "zu groß");
  const r = await stripeWebhook(roh, anfrage.headers.get("stripe-signature"));
  return antwort(r.status, r.text);
}
