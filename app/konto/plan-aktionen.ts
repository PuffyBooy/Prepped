"use server";
/** Plus-Code einlösen (über das eine Code-Feld unter Konto → Schule & Klassen) (lib/plaene.ts codeEinloesen) */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { pruefeText } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { codeEinloesen } from "@/lib/plaene";
import { datumDeutsch } from "@/lib/plaene-katalog";
import { protokollieren } from "@/lib/protokoll";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { bremse, ipAusHeadern, warteText } from "@/lib/versuchsbremse";

export async function planCodeEinloesen(code: string): Promise<{ ok: boolean; text: string }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  code = pruefeText(code, "code", 40);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Beim „Als Nutzer ansehen“ kann kein Code eingelöst werden." };
  // Versuchsbremse gegen Durchprobieren: pro Person und pro IP (zählt jeden Versuch)
  const warten = Math.max(bremse("planCode", ich.id), bremse("planCodeIp", ipAusHeadern(await headers())));
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const r = await codeEinloesen(ich.id, code);
    if (!r.ok) return { ok: false, text: r.fehler };
    await protokollieren("info", "konten", `${ich.benutzername} hat einen Code eingelöst (${r.plan} bis ${r.bis})`, { id: ich.id, name: ich.benutzername });
    revalidatePath("/", "layout");
    return { ok: true, text: `Eingelöst! Du hast jetzt ${r.plan} bis ${datumDeutsch(r.bis)}.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "plan-code") };
  }
}
