"use server";
/** Schalter „schulform“ (lib/schulform.ts): Schulform im Konto wählen – „“ = automatisch aus der Schule bzw. „weiß nicht“ */
import { revalidatePath } from "next/cache";
import { schalterAn } from "@/lib/schalter";
import { istSchulform } from "@/lib/schulform";
import { schulformMerken } from "@/lib/schulform-server";
import { demoSperre, nutzerPflicht } from "@/lib/session";

export async function schulformSetzen(roh: string): Promise<{ ok: boolean; text: string }> {
  if (roh !== "" && !istSchulform(roh)) return { ok: false, text: "Diese Schulform gibt es nicht." };
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon || !(await schalterAn("schulform", ich))) return { ok: false, text: "Die Schulform ist hier nicht verfügbar." };
  await schulformMerken(ich.id, roh === "" ? null : roh);
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}
