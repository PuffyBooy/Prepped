/**
 * GET /api/unterricht/live – Ausbau interaktiv „Lehrer-Ansicht lebt“ (Schalter „lehrer_live“, lib/lehrer-live.ts):
 * offene Einreichungen und „arbeiten gerade“ je eigenem Kurs. Nur Lehrkräfte und Admin, nur eigene Kurse, nur Zahlen.
 */
import { funktionApiSperre } from "@/lib/funktion-pflicht";
import { einreichungStand, liveStand } from "@/lib/lehrer-live";
import { nutzerLesen } from "@/lib/session";

export async function GET(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return Response.json({ ok: false, text: "Bitte melde dich an." }, { status: 401 });
  if (ich.rolle !== "lehrkraft" && ich.rolle !== "admin") return Response.json({ ok: false, text: "Nur für Lehrkräfte." }, { status: 403 });
  const sperre = await funktionApiSperre("lehrer_live");
  if (sperre) return sperre;
  const nurEinreichungen = new URL(anfrage.url).searchParams.get("nur") === "einreichungen";
  const stand = nurEinreichungen ? { ...(await einreichungStand(ich)), kurse: {} } : await liveStand(ich);
  return Response.json({ ok: true, ...stand }, { headers: { "Cache-Control": "no-store" } });
}
