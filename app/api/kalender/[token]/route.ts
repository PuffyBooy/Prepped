/**
 * Kalender-Abo: GET /api/kalender/<token>.ics – ohne Login (Kalender-Apps haben kein Cookie), dafür mit langem,
 * geheimem Token. In proxy.ts ausgenommen. Token neu erstellen: Mein Konto → Kalender-Abo.
 */
import { alsNutzer, alsSystem } from "@/lib/db/rls";
import { kalenderBauen, nutzerZuToken } from "@/lib/kalender";

export const dynamic = "force-dynamic";

export async function GET(_anfrage: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/, "");
  // Token nachschlagen geht nur als System; den Kalender baut die App dann mit den Rechten dieser Person
  const nutzer = await alsSystem(() => nutzerZuToken(token));
  if (!nutzer) return new Response("Diesen Kalender gibt es nicht (mehr).", { status: 404 });
  return new Response(await alsNutzer(nutzer, () => kalenderBauen(nutzer)), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="prepped.ics"',
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
    },
  });
}
