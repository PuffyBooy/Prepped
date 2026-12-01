"use server";
import { pruefeZahl } from "@/lib/eingaben";
import { lehrkraftPflicht } from "@/lib/session";
import { kostenSchaetzung } from "@/lib/stoff-bau";

/** Grobe Kostenschätzung vor dem Start (Admin und Lehrkraft). Rechnet nur, speichert nichts. */
export async function kostenSchaetzungAktion(dateien: { groesse: number; typ: string }[]): Promise<{ vonMikro: number; bisMikro: number }> {
  await lehrkraftPflicht();
  if (!Array.isArray(dateien)) return { vonMikro: 0, bisMikro: 0 };
  const liste = dateien.slice(0, 200).map((d) => ({ groesse: pruefeZahl(d?.groesse, "groesse"), typ: typeof d?.typ === "string" ? d.typ.slice(0, 100) : "" }));
  return kostenSchaetzung(liste);
}
