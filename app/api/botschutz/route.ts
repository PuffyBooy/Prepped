/** Neue Aufgabe für den Bot-Schutz öffentlicher Formulare (lib/botschutz.ts). Ohne Login; zählt zum API-Limit pro IP. */
import { aufgabeErstellen } from "@/lib/botschutz";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ aufgabe: aufgabeErstellen() }, { headers: { "Cache-Control": "no-store" } });
}
