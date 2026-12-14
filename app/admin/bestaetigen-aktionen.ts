"use server";

/**
 * Pflicht-2FA für große Admin-Aktionen – die Server-Funktionen für den Bestätigen-Dialog (components/GrosseAktion.tsx).
 * Die Regeln stehen in lib/grosse-aktion.ts.
 */
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { bestaetigungStand, mitCodeBestaetigen, mitPasskeyBestaetigen, passkeyAufgabe, type BestaetigenErgebnis, type BestaetigungStand } from "@/lib/grosse-aktion";
import { adminPflicht } from "@/lib/session";

export async function bestaetigungStandAktion(): Promise<BestaetigungStand> {
  const ich = await adminPflicht();
  return bestaetigungStand(ich);
}

export async function mitCodeBestaetigenAktion(code: string): Promise<BestaetigenErgebnis> {
  return mitCodeBestaetigen(String(code ?? ""));
}

export async function passkeyAufgabeAktion() {
  return passkeyAufgabe();
}

export async function mitPasskeyBestaetigenAktion(antwort: AuthenticationResponseJSON): Promise<BestaetigenErgebnis> {
  return mitPasskeyBestaetigen(antwort);
}
