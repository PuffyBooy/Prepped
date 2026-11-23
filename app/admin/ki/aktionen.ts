"use server";

import { revalidatePath } from "next/cache";
import { dollar } from "@/lib/ki-bau";
import { kiPruefungStarten } from "@/lib/ki-pruefung";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { bremse, warteText } from "@/lib/versuchsbremse";

/** Prüflauf: feste Probe-Aufträge an Tutor- und Seitenbau-Modell (lib/ki-pruefung.ts) */
export async function kiPruefungAktion(): Promise<{ ok: boolean; text: string }> {
  const ich = await adminPflicht();
  const warten = bremse("kiTest", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { ok: false, text: "Es ist noch kein API-Key eingetragen." };
  const lauf = await kiPruefungStarten(ich.id);
  const gut = lauf.faelle.filter((f) => f.ok).length;
  const kosten = lauf.faelle.reduce((s, f) => s + f.kostenMikro, 0);
  await protokollieren(gut === lauf.faelle.length ? "info" : "warnung", "ki", `KI-Prüflauf: ${gut} von ${lauf.faelle.length} in Ordnung`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/ki");
  return { ok: gut === lauf.faelle.length, text: `${gut} von ${lauf.faelle.length} in Ordnung · ${dollar(kosten)}` };
}
