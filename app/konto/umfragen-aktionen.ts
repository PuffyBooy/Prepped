"use server";
/** Aktives Feedback (lib/umfragen.ts): „Keine kurzen Fragen mehr zeigen“ unter Mein Konto → Benachrichtigungen */
import { revalidatePath } from "next/cache";
import { pruefeWahr } from "@/lib/eingaben";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { umfragenAusSetzen } from "@/lib/umfragen";

export async function umfragenAusAktion(aus: boolean): Promise<{ ok: boolean; text: string }> {
  aus = pruefeWahr(aus, "aus");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  await umfragenAusSetzen(ich.id, aus);
  revalidatePath("/konto", "layout");
  return { ok: true, text: aus ? "Wir fragen dich nicht mehr." : "Ab und zu kommt wieder eine kurze Frage." };
}
