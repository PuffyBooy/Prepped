"use server";
/** Schalter „wochenziel“ (lib/wochenziel.ts): Lerntage pro Woche im Konto wählen (3, 4 oder 5) */
import { revalidatePath } from "next/cache";
import { wochenZielSpeichern } from "@/lib/dranbleiben-heute";
import { pruefeAuswahl } from "@/lib/eingaben";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { WOCHEN_ZIELE } from "@/lib/wochenziel";

export async function wochenZielSetzen(roh: number): Promise<{ ok: boolean; text: string }> {
  const ziel = pruefeAuswahl(roh, WOCHEN_ZIELE, "Wochenziel");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon || !(await schalterAn("wochenziel", ich))) return { ok: false, text: "Das Wochenziel ist hier nicht verfügbar." };
  await wochenZielSpeichern(ich.id, ziel);
  revalidatePath("/");
  revalidatePath("/konto/darstellung");
  return { ok: true, text: "Gespeichert." };
}
