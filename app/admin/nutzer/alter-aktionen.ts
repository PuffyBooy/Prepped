"use server";
/**
 * Admin → Personen: Altersangabe „unter 14“ auf „mindestens 14“ ändern (lib/eltern.ts mind14AdminSetzen). Schüler:innen
 * können das selbst nur nach der Zustimmung der Eltern – sonst ließe sich die Eltern-Sperre mit einem Klick aufheben.
 * Gedacht für Rückmeldungen der Schule oder der Eltern (z. B. Tippfehler bei der Registrierung). Mit Protokoll.
 */
import { revalidatePath } from "next/cache";
import { pruefeText, pruefeWahr } from "@/lib/eingaben";
import { mind14AdminSetzen } from "@/lib/eltern";
import { fehlerText } from "@/lib/fehler";
import { adminPflicht } from "@/lib/session";

export async function alterSetzenAktion(userId: string, mind14: boolean): Promise<{ ok: boolean; text: string }> {
  userId = pruefeText(userId, "userId");
  mind14 = pruefeWahr(mind14, "mind14");
  try {
    const ich = await adminPflicht();
    if (!(await mind14AdminSetzen(ich, userId, mind14))) return { ok: false, text: "Das geht nur bei Schüler:innen." };
    revalidatePath("/admin/nutzer");
    return { ok: true, text: mind14 ? "Auf „mindestens 14“ gesetzt." : "Auf „unter 14“ gesetzt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
