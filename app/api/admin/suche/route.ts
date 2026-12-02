/**
 * Etappe 3c: Live-Suche im Admin (GET /api/admin/suche?q=…) – für das Suchfeld oben auf jeder Admin-Seite
 * (app/admin/AdminSuche.tsx) und für Strg+K beim Admin (components/nav/Befehle.tsx).
 * Nur der Admin (nicht beim „Als Nutzer ansehen“); sonst 403, ohne Login 401 (proxy.ts).
 * Antwort: { gruppen: [{ id, name, eintraege: [{ titel, unter, href, aktionen? }] }] }, je Gruppe höchstens 8 Treffer.
 */
import { adminSuchen } from "@/lib/admin-suche";
import { nutzerLesen } from "@/lib/session";

export async function GET(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return Response.json({ fehler: "Nicht eingeloggt" }, { status: 401 });
  if (ich.rolle !== "admin" || ich.ansichtVon) return Response.json({ fehler: "Nicht erlaubt" }, { status: 403 });
  const q = (new URL(anfrage.url).searchParams.get("q") ?? "").slice(0, 80);
  const gruppen = await adminSuchen(q, 8);
  return Response.json({ gruppen }, { headers: { "cache-control": "private, no-store", "x-robots-tag": "noindex" } });
}
