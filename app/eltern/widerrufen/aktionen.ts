"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { elternWiderrufenPerLink } from "@/lib/eltern";
import { pruefeFormular } from "@/lib/eingaben";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

/**
 * Knopf auf /eltern/widerrufen (ohne Login): Eltern nehmen ihre Zustimmung zur KI-Nutzung zurück (lib/eltern.ts).
 * Widerrufen wird nur hier per POST – nicht schon beim Öffnen des Links (Mail-Scanner öffnen Links von selbst).
 */
export async function elternWiderrufenAktion(formular: FormData) {
  pruefeFormular(formular);
  const token = String(formular.get("token") ?? "");
  if (!versuchErlaubt(`elternLink:${ipAusHeadern(await headers())}`, 30, 15)) redirect("/eltern/widerrufen?fertig=bremse");
  const ok = await elternWiderrufenPerLink(token);
  redirect(`/eltern/widerrufen?fertig=${ok ? "ja" : "fehler"}`);
}
