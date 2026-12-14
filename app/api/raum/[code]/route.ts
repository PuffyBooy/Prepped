/**
 * GET /api/raum/<code> – „Gemeinsam lernen“ (Schalter „gemeinsam_lernen“, lib/lernraum.ts): der Stand des Lernraums für
 * die angemeldete Person (alle 2,5 s, nur bei sichtbarem Tab – app/r/[code]/Raum.tsx). Wer nicht drin ist, sieht nur den
 * eigenen Stand (klopft, abgelehnt …) und den Vornamen des Erstellers. ?v=<version>: unverändert → { gleich: true }.
 */
import { funktionApiSperre } from "@/lib/funktion-pflicht";
import { raumVollSicht } from "@/lib/lernraum-spiel";
import { codeNormalisieren } from "@/lib/lernraum-teile";
import { nutzerLesen } from "@/lib/session";
import { bremse, zuVieleAnfragen } from "@/lib/versuchsbremse";

export const dynamic = "force-dynamic";

export async function GET(anfrage: Request, { params }: { params: Promise<{ code: string }> }) {
  const ich = await nutzerLesen();
  if (!ich) return Response.json({ ok: false, text: "Bitte melde dich an." }, { status: 401 });
  const sperre = await funktionApiSperre("gemeinsam_lernen");
  if (sperre) return sperre;
  const warten = bremse("lernraumAbfrage", ich.id);
  if (warten) return zuVieleAnfragen(warten);
  const code = codeNormalisieren((await params).code);
  const sicht = code ? await raumVollSicht(ich, code) : null;
  if (!sicht) return Response.json({ ok: false, text: "Diesen Raum gibt es nicht (mehr)." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const v = Number(new URL(anfrage.url).searchParams.get("v"));
  // Probetest: die Uhr schaltet die Phase weiter, auch ohne neue Version – darum dort immer den ganzen Stand
  if (v === sicht.version && sicht.modus !== "probe") return Response.json({ ok: true, gleich: true }, { headers: { "Cache-Control": "no-store" } });
  return Response.json({ ok: true, sicht }, { headers: { "Cache-Control": "no-store" } });
}
