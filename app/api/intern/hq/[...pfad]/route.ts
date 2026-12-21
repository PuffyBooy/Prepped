/**
 * Schnittstelle zum HQ (team.prepped.at): Lesen und Aktionen unter /api/intern/hq/… – Vertrag in lib/hq/vertrag.ts,
 * Erklärung und Datenschutz-Regeln in docs/hq-schnittstelle.md. Alles Wichtige steht in lib/hq/zugriff.ts.
 *
 * Nur vom Server selbst erreichbar (Eingang sperrt /api/intern/* von außen, das HQ ruft http://127.0.0.1:3020 auf),
 * mit `Authorization: Bearer <HQ-Schlüssel>` (Admin → Sicherheit). In proxy.ts ausgenommen: kein Login-Cookie.
 */
import { hqBehandeln } from "@/lib/hq/zugriff";

export const dynamic = "force-dynamic";

type Teile = { params: Promise<{ pfad: string[] }> };

export async function GET(anfrage: Request, { params }: Teile) {
  return hqBehandeln(anfrage, (await params).pfad, "GET");
}

export async function POST(anfrage: Request, { params }: Teile) {
  return hqBehandeln(anfrage, (await params).pfad, "POST");
}
