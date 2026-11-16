"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { kiEinwilligungErteilen, kiEinwilligungWiderrufen } from "@/lib/einwilligung";
import { kontoLoeschen } from "@/lib/meine-daten";
import { nutzerPflicht } from "@/lib/session";

/** Einwilligung in den KI-Tutor geben (aus dem Tutor-Fenster heraus). */
export async function kiEinwilligen(): Promise<{ ok: true }> {
  const ich = await nutzerPflicht();
  await kiEinwilligungErteilen(ich.id);
  return { ok: true };
}

/** Einwilligung widerrufen (Mein Konto). Danach fragt der Tutor wieder nach. */
export async function kiWiderrufen(): Promise<{ ok: true }> {
  const ich = await nutzerPflicht();
  await kiEinwilligungWiderrufen(ich.id);
  revalidatePath("/konto");
  return { ok: true };
}

/** Eigenes Konto endgültig löschen. Zur Sicherheit muss man den eigenen Benutzernamen eintippen. */
export async function kontoEndgueltigLoeschen(bestaetigung: string): Promise<{ ok: boolean; text: string }> {
  const ich = await nutzerPflicht();
  if (ich.rolle === "admin") return { ok: false, text: "Das Admin-Konto kann sich nicht selbst löschen (sonst gäbe es keinen Admin mehr)." };
  if (bestaetigung.trim().toLowerCase() !== ich.benutzername.toLowerCase()) {
    return { ok: false, text: "Bitte tippe zur Bestätigung genau deinen Benutzernamen ein." };
  }
  await kontoLoeschen(ich.id);
  // Login-Cookies entfernen (die Sitzung in der Datenbank ist mit dem Konto schon weg)
  const glas = await cookies();
  for (const c of glas.getAll()) if (c.name.includes("better-auth")) glas.delete(c.name);
  return { ok: true, text: "Dein Konto und deine Daten sind gelöscht." };
}
