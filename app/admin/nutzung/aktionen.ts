"use server";
/**
 * Admin → Nutzung: Einstellungen der KI-Kostenbremse (lib/kostenbremse.ts). Prüft zuerst mit adminPflicht().
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { pruefeFormular } from "@/lib/eingaben";
import { BREMSE_GRENZEN, bremseEinstellungSpeichern, pruefen } from "@/lib/kostenbremse";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";

export type BremseErgebnis = { ok: boolean; text: string };

const zahlFeld = (name: string, [min, max]: readonly [number, number], ganz: boolean) => {
  const basis = z.coerce.number({ message: `${name}: bitte eine Zahl.` }).min(min, `${name}: mindestens ${min}.`).max(max, `${name}: höchstens ${max}.`);
  return ganz ? basis.int(`${name}: bitte eine ganze Zahl.`) : basis;
};

const schema = z.object({
  an: z.boolean(),
  budgetDollar: zahlFeld("Budget", BREMSE_GRENZEN.budgetDollar, false),
  warnProzent: zahlFeld("Warnschwelle", BREMSE_GRENZEN.warnProzent, true),
  drosselFragen: zahlFeld("Tutor-Fragen bei Drosselung", BREMSE_GRENZEN.drosselFragen, true),
  uploadsPausieren: z.boolean(),
});

export async function bremseSpeichern(_v: BremseErgebnis | null, formular: FormData): Promise<BremseErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = schema.safeParse({
    an: formular.get("an") === "on",
    budgetDollar: String(formular.get("budgetDollar") ?? "").replace(",", "."),
    warnProzent: formular.get("warnProzent"),
    drosselFragen: formular.get("drosselFragen"),
    uploadsPausieren: formular.get("uploadsPausieren") === "on",
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const e = { ...g.data, budgetDollar: Math.round(g.data.budgetDollar * 100) / 100 };
  await bremseEinstellungSpeichern(e);
  // gleich neu bewerten (ki_budget, Mails), statt bis zum nächsten Zeitplan zu warten
  await pruefen().catch((err) => console.warn("[kostenbremse] Prüfung fehlgeschlagen:", err));
  await protokollieren(
    "info",
    "plaene",
    `Kostenbremse: ${e.an ? "an" : "aus"}, Budget ${e.budgetDollar} $, Warnung ab ${e.warnProzent} %, ${e.drosselFragen} Fragen bei Drosselung, Uploads ${e.uploadsPausieren ? "pausieren" : "weiter"}`,
    { id: ich.id, name: ich.benutzername },
  );
  revalidatePath("/admin/nutzung");
  return { ok: true, text: "Kostenbremse gespeichert." };
}
