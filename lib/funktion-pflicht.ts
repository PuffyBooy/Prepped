import "server-only";
import { schalterAn, type SchalterSchluessel } from "@/lib/schalter";
import { nutzerLesen } from "@/lib/session";

/**
 * Feature-Schalter (lib/schalter.ts) für Seiten, API-Routen und Server-Funktionen prüfen – mit der angemeldeten Person.
 *   Seiten:            layout.tsx im Ordner mit <NurWennAn schalter="…"> (components/Abgeschaltet.tsx)
 *   API-Routen:        const sperre = await funktionApiSperre("…"); if (sperre) return sperre;  (403 mit { fehler, text })
 *   Server-Funktionen: await funktionPflicht("…");  (wirft einen Fehler mit dem Text unten)
 * Admins dürfen alles, außer bei „Aus“ (wie schalterAn).
 */

export const ABGESCHALTET_TEXT = "Diese Funktion ist gerade abgeschaltet. Bitte versuch es später nochmal.";

/** Ist die Funktion für die angemeldete Person (oder ohne Login) an? */
export async function funktionAn(schluessel: SchalterSchluessel): Promise<boolean> {
  return schalterAn(schluessel, await nutzerLesen());
}

/** Für Server-Funktionen: wirft einen Fehler, wenn die Funktion aus ist */
export async function funktionPflicht(schluessel: SchalterSchluessel): Promise<void> {
  if (!(await funktionAn(schluessel))) throw new Error(ABGESCHALTET_TEXT);
}

/** Antwort 403 für API-Routen (fehler und text, damit jede Oberfläche den Satz zeigt; kein 503, sonst versuchen Uploads es nochmal) */
export function abgeschaltetAntwort(): Response {
  return Response.json({ ok: false, fehler: ABGESCHALTET_TEXT, text: ABGESCHALTET_TEXT }, { status: 403 });
}

/** Für API-Routen: Antwort 403, wenn die Funktion aus ist – sonst null */
export async function funktionApiSperre(schluessel: SchalterSchluessel): Promise<Response | null> {
  return (await funktionAn(schluessel)) ? null : abgeschaltetAntwort();
}
