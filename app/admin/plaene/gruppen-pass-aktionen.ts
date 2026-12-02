"use server";
/**
 * Admin → Pläne → Gruppen-Pass (Etappe 5): ab wie vielen Mitgliedern mit bestätigter E-Mail eine Gruppe den Pass hat
 * (lib/gruppen-pass.ts). Prüft zuerst mit adminPflicht(), dass wirklich der Admin aufruft.
 */
import { revalidatePath } from "next/cache";
import { pruefeFormular } from "@/lib/eingaben";
import { GRUPPEN_PASS_MAX, GRUPPEN_PASS_MIN, gruppenPassAbLesen, gruppenPassAbSpeichern } from "@/lib/gruppen-pass";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";

export type PassErgebnis = { ok: boolean; text: string };

export async function gruppenPassAktion(_v: PassErgebnis | null, formular: FormData): Promise<PassErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const n = Number(String(formular.get("ab") ?? "").trim());
  if (!Number.isInteger(n) || n < GRUPPEN_PASS_MIN || n > GRUPPEN_PASS_MAX) return { ok: false, text: `Bitte eine ganze Zahl von ${GRUPPEN_PASS_MIN} bis ${GRUPPEN_PASS_MAX}.` };
  const alt = await gruppenPassAbLesen();
  await gruppenPassAbSpeichern(n);
  if (alt !== n) await protokollieren("info", "plaene", `Gruppen-Pass: ab ${alt} → ab ${n} Mitgliedern`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/plaene");
  return { ok: true, text: "Gespeichert." };
}
