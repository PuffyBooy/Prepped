import { NextResponse } from "next/server";
import { gruppeMitRechten } from "@/lib/gruppen";
import { gruppenIdAusPfad } from "@/lib/gruppen-link";
import { gruppenPfad, gruppenPfadLesen } from "@/lib/kurz-id";
import { nutzerLesen } from "@/lib/session";

/** Weiterleitung mit relativer Adresse (wie app/e/[code]/route.ts) */
function weiter(ziel: string) {
  return new NextResponse(null, { status: 307, headers: { Location: ziel, "Cache-Control": "no-store" } });
}

/**
 * Etappe 8: Kurzlink /g/<kurzid> (auch /g/<name>-<kurzid>, Groß/klein egal) → aktuelle Gruppenseite
 * /gruppen/<name>-<kurzid> (lib/gruppen-link.ts). Den Namen bekommt nur, wer die Gruppe sehen darf; alle anderen landen
 * auf /gruppen/<kurzid> und sehen dort „nicht gefunden“. Ohne Anmeldung schickt der Proxy vorher zum Login (mit Rückweg).
 * Nur Kurz-IDs – alte Zahlen gibt es hier nicht (die wären erratbar).
 */
export async function GET(_anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const teil = (await params).id;
  const p = gruppenPfadLesen(teil);
  if (!p || !("kurzId" in p)) return weiter("/gruppen");
  const [ich, id] = await Promise.all([nutzerLesen(), gruppenIdAusPfad(teil)]);
  const z = ich && id ? await gruppeMitRechten(ich, id) : null;
  return weiter(z ? gruppenPfad(z.g) : `/gruppen/${p.kurzId.toLowerCase()}`);
}
