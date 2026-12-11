import { headers } from "next/headers";
import { indexnowSchluessel } from "@/lib/indexnow";
import { gesperrt, hostAus } from "@/lib/suchmaschinen";

/**
 * /indexnow.txt: Schlüsseldatei für IndexNow (lib/indexnow.ts) – die Suchmaschine prüft damit, dass Meldungen von
 * uns kommen. Inhalt = nur der Schlüssel. Ohne Login abrufbar (Matcher-Ausschluss in proxy.ts).
 * Auf gesperrten Adressen (Schul-Installation, Testsysteme, SUCHMASCHINEN=aus) gibt es die Datei nicht.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  if (gesperrt(hostAus(await headers()))) return new Response("Nicht gefunden", { status: 404 });
  return new Response(indexnowSchluessel(), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
