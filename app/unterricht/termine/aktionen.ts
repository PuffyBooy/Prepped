"use server";
import { demoGesperrt } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fachNamen } from "@/lib/inhalte";
import { darfKurs, kursLesen, type KursKurz } from "@/lib/kurse";
import { ARTEN } from "@/lib/pruefungen";
import { protokollieren } from "@/lib/protokoll";
import { lehrkraftPflicht } from "@/lib/session";
import { termineAnlegen } from "@/lib/termine-import";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const listeSchema = z
  .array(
    z.object({
      kursId: z.number().int().positive(),
      art: z.enum(ARTEN),
      titel: z.string().trim().min(1).max(80),
      datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      notiz: z.string().trim().max(300),
      // Klasse laut Plan (z. B. „8a“): hat der Kurs mehrere Klassen, gilt der Termin nur für diese
      klasse: z.string().trim().max(40).optional(),
    }),
  )
  .min(1)
  .max(200);

export async function termineUebernehmen(liste: unknown): Promise<{ ok: boolean; text: string }> {
  await funktionPflicht("termine");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const g = listeSchema.safeParse(liste);
  if (!g.success) return { ok: false, text: "Bitte bei jedem gewählten Termin einen Kurs, ein Datum und einen Titel angeben." };
  const namen = await fachNamen();
  const kurse = new Map<number, KursKurz>();
  for (const t of g.data) {
    if (kurse.has(t.kursId)) continue;
    const k = (await darfKurs(ich, t.kursId)) ? await kursLesen(t.kursId, namen) : null;
    if (!k) return { ok: false, text: "Einer der Kurse gehört nicht zu dir." };
    kurse.set(t.kursId, k);
  }
  const neu = await termineAnlegen(
    ich,
    g.data.map((t) => ({ ...t, kurs: kurse.get(t.kursId)! })),
  );
  await protokollieren("info", "klassen", `${neu} Prüfungstermine aus dem Schularbeitsplan übernommen`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/unterricht/termine");
  for (const id of kurse.keys()) revalidatePath(`/unterricht/kurs/${id}`);
  revalidatePath("/pruefungen");
  return { ok: true, text: neu === g.data.length ? `${neu} Termine übernommen.` : `${neu} Termine übernommen, ${g.data.length - neu} gab es schon.` };
}
