"use server";

import { revalidatePath } from "next/cache";
import { pruefeFormular } from "@/lib/eingaben";
import { GESAMT, jobEinstellungenSpeichern, MINUTEN, STANDARD_MINUTEN } from "@/lib/job-einstellungen";
import { JOB_ARTEN, type JobArt } from "@/lib/jobs";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";

type Ergebnis = { ok: boolean; text: string };

/** Admin → Hintergrund: wie viele Jobs gleichzeitig, Zeitlimit je Art */
export async function jobEinstellungenAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  pruefeFormular(f);
  const ich = await adminPflicht();
  const g = String(f.get("gesamt") ?? "");
  const gesamt = g === "" ? null : Number(g);
  if (gesamt !== null && (!Number.isInteger(gesamt) || gesamt < GESAMT.min || gesamt > GESAMT.max))
    return { ok: false, text: `Gleichzeitig: ${GESAMT.min} bis ${GESAMT.max}.` };
  const minuten: Partial<Record<JobArt, number>> = {};
  for (const a of Object.keys(STANDARD_MINUTEN) as JobArt[]) {
    const w = Number(String(f.get(`min-${a}`) ?? "").replace(",", "."));
    if (!Number.isFinite(w) || w < MINUTEN.min || w > MINUTEN.max) return { ok: false, text: `${JOB_ARTEN[a].name}: Zeitlimit ${MINUTEN.min} bis ${MINUTEN.max} Minuten.` };
    minuten[a] = Math.round(w);
  }
  await jobEinstellungenSpeichern({ gesamt, minuten });
  await protokollieren("info", "einstellungen", `Hintergrund: gleichzeitig ${gesamt ?? "Vorgabe"}, Zeitlimits gespeichert`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/jobs");
  return { ok: true, text: "Gespeichert. Gilt ab dem nächsten Job (nach höchstens 5 Sekunden)." };
}
