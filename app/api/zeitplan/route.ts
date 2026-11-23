/**
 * Takt für regelmäßige Arbeiten (Mails, Erinnerungen, Aufräumen). Wird alle 5 Minuten vom Server selbst
 * aufgerufen (instrumentation.ts), mit einem geheimen Schlüssel, der aus BETTER_AUTH_SECRET abgeleitet ist.
 * Mit ?nur=jobs (alle 15 Sekunden) nur die Warteschlange abarbeiten (lib/jobs.ts).
 * In proxy.ts ausgenommen, weil es dabei kein Login-Cookie gibt.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { jobsAbarbeiten } from "@/lib/jobs";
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
  // fällige Jobs (Wiederholungen, nach einem Neustart) starten
  await jobsAbarbeiten().catch((e) => console.warn("[jobs] fehlgeschlagen:", e));
  if (new URL(anfrage.url).searchParams.get("nur") === "jobs") return new Response("ok");
  aufraeumenWennFaellig();
  await taktMerken().catch(() => {});
  return new Response("ok");
}
