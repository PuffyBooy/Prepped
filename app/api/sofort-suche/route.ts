/**
 * Sofort-Suche (Schalter „mitdenken“, Idee 11): GET /api/sofort-suche?q=… – Treffer schon beim Tippen für die Schnellsuche
 * (components/nav/Befehle.tsx) und das Feld auf /suche (components/mitdenken/SofortSuche.tsx). Was gefunden wird und wer
 * was sehen darf: lib/sofort-suche.ts. Ohne Login 401 (proxy.ts), Schalter aus 403, zu viele Anfragen 429.
 * Antwort: { q, begriffe, gruppen: [{ id, name, eintraege: [{ titel, unter, href }] }], tutor }, je Gruppe höchstens 5 Treffer.
 */
import { EingabeFehler, pruefeText } from "@/lib/eingaben";
import { abgeschaltetAntwort } from "@/lib/funktion-pflicht";
import { schalterAn } from "@/lib/schalter";
import { nutzerLesen } from "@/lib/session";
import { sofortSuchen } from "@/lib/sofort-suche";
import { bremse, zuVieleAnfragen } from "@/lib/versuchsbremse";

const KOPF = { "cache-control": "private, no-store", "x-robots-tag": "noindex" };

export async function GET(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return Response.json({ fehler: "Nicht eingeloggt" }, { status: 401 });
  if (!(await schalterAn("mitdenken", ich))) return abgeschaltetAntwort();
  let q: string;
  try {
    q = pruefeText(new URL(anfrage.url).searchParams.get("q") ?? "", "Suchbegriff", 100).trim();
  } catch (e) {
    if (e instanceof EingabeFehler) return Response.json({ fehler: "Suchbegriff zu lang" }, { status: 400 });
    throw e;
  }
  if (q.length < 2) return Response.json({ q, begriffe: [], gruppen: [], tutor: false }, { headers: KOPF });
  const warten = bremse("sofortSuche", ich.id);
  if (warten) return zuVieleAnfragen(warten);
  return Response.json(await sofortSuchen(q, ich), { headers: KOPF });
}
