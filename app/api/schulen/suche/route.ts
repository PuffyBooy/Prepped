/**
 * Schule suchen (GET /api/schulen/suche?q=…) – für die Schulwahl beim Registrieren und im Konto (components/SchulWahl.tsx).
 * Ohne Login erreichbar (proxy.ts OEFFENTLICH); die Bremse pro IP für /api/ steht in proxy.ts.
 * Antwort: höchstens 15 Schulen, nur das Nötigste (keine Codes, keine Mail-Domains).
 */
import { schulenSuchen } from "@/lib/schulen";

export async function GET(anfrage: Request) {
  const q = (new URL(anfrage.url).searchParams.get("q") ?? "").slice(0, 100);
  const treffer = await schulenSuchen(q, 15);
  const schulen = treffer.map((s) => ({ id: s.id, slug: s.slug, name: s.name, ort: s.ort, plz: s.plz, strasse: s.strasse, schultyp: s.schultyp, offiziell: s.offiziell }));
  return Response.json(
    { schulen },
    { headers: { "cache-control": "private, max-age=60", "x-robots-tag": "noindex" } },
  );
}
