/**
 * Kalender-Abo: GET /api/kalender/<token>.ics – ohne Login (Kalender-Apps haben kein Cookie), dafür mit langem,
 * geheimem Token. In proxy.ts ausgenommen. Token neu erstellen: Mein Konto → Kalender-Abo.
 */
import { alsNutzer, alsSystem } from "@/lib/db/rls";
import { kalenderBauen, nutzerZuToken } from "@/lib/kalender";
import { bremse, ipAusHeadern, zuVieleAnfragen } from "@/lib/versuchsbremse";
import { abgeschaltetAntwort } from "@/lib/funktion-pflicht";
import { schalterAn } from "@/lib/schalter";

export const dynamic = "force-dynamic";

export async function GET(anfrage: Request, { params }: { params: Promise<{ token: string }> }) {
  // ohne Login erreichbar: pro IP begrenzen (Kalender-Apps fragen höchstens alle paar Minuten)
  const warten = bremse("kalender", ipAusHeadern(anfrage.headers));
  if (warten) return zuVieleAnfragen(warten, false);
  const token = (await params).token.replace(/\.ics$/, "");
  // Token nachschlagen geht nur als System; den Kalender baut die App dann mit den Rechten dieser Person
  const nutzer = await alsSystem(() => nutzerZuToken(token));
  if (!nutzer) return new Response("Diesen Kalender gibt es nicht (mehr).", { status: 404 });
  // Feature-Schalter „Prüfungen & Kalender“ (lib/schalter.ts), mit der Person zum Token (Kalender-Apps haben kein Login)
  if (!(await schalterAn("pruefungen", nutzer))) return abgeschaltetAntwort();
  return new Response(await alsNutzer(nutzer, () => kalenderBauen(nutzer)), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="prepped.ics"',
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
    },
  });
}
