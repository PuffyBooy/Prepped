/**
 * Takt für regelmäßige Arbeiten (Mails, Erinnerungen, Aufräumen). Wird alle 5 Minuten vom Server selbst
 * aufgerufen (instrumentation.ts), mit einem geheimen Schlüssel, der aus BETTER_AUTH_SECRET abgeleitet ist.
 * In proxy.ts ausgenommen, weil es dabei kein Login-Cookie gibt.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { taktMerken } from "@/lib/system";

export const dynamic = "force-dynamic";

function zeitplanSchluessel() {
  return createHash("sha256").update(`prepped-zeitplan:${process.env.BETTER_AUTH_SECRET ?? ""}`).digest("hex");
}

export async function GET(anfrage: Request) {
  const erwartet = Buffer.from(zeitplanSchluessel());
  const bekommen = Buffer.from(anfrage.headers.get("x-zeitplan") ?? "");
  if (!process.env.BETTER_AUTH_SECRET || bekommen.length !== erwartet.length || !timingSafeEqual(bekommen, erwartet)) {
    return new Response("Nicht erlaubt", { status: 403 });
  }
  aufraeumenWennFaellig();
  await taktMerken().catch(() => {});
  return new Response("ok");
}
