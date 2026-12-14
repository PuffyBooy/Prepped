"use server";
/** Ausbau interaktiv · Klassen-Puls (lib/klassen-puls.ts): im Konto ein- und ausschalten – aus = nicht sehen UND nicht mitgezählt */
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { pruefeWahr } from "@/lib/eingaben";
import { demoSperre, nutzerPflicht } from "@/lib/session";

export async function klassenPulsSetzen(an: boolean): Promise<{ ok: boolean; text: string }> {
  an = pruefeWahr(an, "an");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  await db.update(user).set({ klassenPulsAus: !an }).where(eq(user.id, ich.id));
  revalidatePath("/konto", "layout");
  revalidatePath("/");
  revalidatePath("/gruppen", "layout");
  return { ok: true, text: an ? "Der Klassen-Puls ist wieder an – du zählst auch wieder mit." : "Klassen-Puls aus: Du siehst ihn nicht mehr und wirst auch nicht mitgezählt." };
}
