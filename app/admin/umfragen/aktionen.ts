"use server";
/**
 * Server-Funktionen für Admin → Postfach → Umfragen (lib/umfragen.ts). Jede prüft zuerst adminPflicht().
 */
import { revalidatePath } from "next/cache";
import { pruefeText, pruefeWahr } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { stellenAus, stellenAusSetzen } from "@/lib/umfragen";
import { istUmfrageStelle, stelleInfo } from "@/lib/umfragen-stellen";

export type Ergebnis = { ok: boolean; text: string };

/** Eine Stelle an- oder abschalten (einstellung „umfragen_stellen_aus“) */
export async function umfrageStelleAktion(stelle: string, an: boolean): Promise<Ergebnis> {
  stelle = pruefeText(stelle, "stelle", 40);
  an = pruefeWahr(an, "an");
  try {
    const ich = await adminPflicht();
    if (!istUmfrageStelle(stelle)) return { ok: false, text: "Diese Stelle gibt es nicht." };
    const aus = await stellenAus();
    if (an) aus.delete(stelle);
    else aus.add(stelle);
    await stellenAusSetzen([...aus]);
    const name = stelleInfo(stelle).name;
    await protokollieren("info", "schalter", `Umfrage-Stelle „${name}“ ${an ? "eingeschaltet" : "abgeschaltet"}`, { id: ich.id, name: ich.benutzername });
    revalidatePath("/admin/umfragen");
    return { ok: true, text: `„${name}“ ist jetzt ${an ? "an" : "aus"}.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
