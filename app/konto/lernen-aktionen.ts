"use server";
/** Etappe 5 · „Wer lernt was“: im Konto ein- und ausschalten, ob die eigenen Gruppen sehen, welche Themen man lernt */
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { pruefeWahr } from "@/lib/eingaben";
import { demoSperre, nutzerPflicht } from "@/lib/session";

export async function lernenZeigenSetzen(an: boolean): Promise<{ ok: boolean; text: string }> {
  an = pruefeWahr(an, "an");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  await db.update(user).set({ lernenZeigen: an }).where(eq(user.id, ich.id));
  revalidatePath("/konto", "layout");
  revalidatePath("/gruppen", "layout");
  return { ok: true, text: an ? "Deine Gruppen sehen wieder, welche Themen du lernst." : "Deine Gruppen sehen nicht mehr, was du lernst." };
}
