"use server";

import { revalidatePath } from "next/cache";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { schluesselwechselAnfordern } from "@/lib/sicherheit";
import { serverStatusLesen } from "@/lib/system";

type Ergebnis = { ok: boolean; text: string };

/** Neuer Hauptschlüssel – die Arbeit macht scripts/schluessel-wechseln.sh am Server (über server-pflege.sh) */
export async function schluesselWechselnAktion(bestaetigung: string): Promise<Ergebnis> {
  const ich = await adminPflicht();
  if (String(bestaetigung).trim().toUpperCase() !== "WECHSELN") return { ok: false, text: "Zum Bestätigen bitte WECHSELN eintippen." };
  if (!(await serverStatusLesen())) return { ok: false, text: "Der Server meldet sich nicht – der Wechsel läuft über das automatische Update (README)." };
  await schluesselwechselAnfordern();
  await protokollieren("warnung", "system", "Neuer Hauptschlüssel angefordert", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/sicherheit");
  return { ok: true, text: "Angefordert – in den nächsten 2 Minuten. Danach sind alle abgemeldet (auch du) und melden sich neu an." };
}
