"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { stufenVon } from "@/lib/einladen-programm";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { BILD_FARBEN } from "@/lib/konto-bereiche";
import { nutzerPflicht } from "@/lib/session";

/** Etappe 9: Farbe des Profilrahmens wählen – erst ab Stufe 3 („Profilfarben“), nur Farben aus BILD_FARBEN */
export async function rahmenSetzen(farbe: string): Promise<{ ok: boolean; text: string }> {
  await funktionPflicht("einladen_programm");
  const ich = await nutzerPflicht();
  if (typeof farbe !== "string" || !Object.hasOwn(BILD_FARBEN, farbe)) return { ok: false, text: "Diese Farbe gibt es nicht." };
  if (!(await stufenVon(ich.id)).includes(3)) return { ok: false, text: "Die Rahmenfarbe schaltest du mit 3 echten Einladungen frei." };
  await db.update(user).set({ profilRahmen: farbe }).where(eq(user.id, ich.id));
  revalidatePath("/freunde");
  return { ok: true, text: "Gespeichert." };
}
