"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { pruefeFormular } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";
import { kasseFuerEltern, kundenportalFuerEltern } from "@/lib/zahlung-dienst";

/**
 * Bezahlen für Plus: Knöpfe auf /eltern/plus und /eltern/plus/verwalten (ohne Login). Kasse und Kundenportal öffnen
 * sich nur per POST über den Knopf – nie schon beim Öffnen des Links (Mail-Scanner öffnen Links von selbst).
 */
const tokenAus = (formular: FormData) => String(formular.get("token") ?? "").slice(0, 200);
const zurueck = (pfad: string, token: string, fehler: string) => `${pfad}?t=${encodeURIComponent(token)}&fehler=${fehler}`;

/** „Weiter zur Kasse“: beide Häkchen (FAGG § 18) Pflicht, dann zur Stripe-Kasse */
export async function elternKasseStarten(formular: FormData) {
  pruefeFormular(formular);
  const token = tokenAus(formular);
  const sofortBeginnen = formular.get("sofortBeginnen") === "ja";
  const widerrufVerzicht = formular.get("widerrufVerzicht") === "ja";
  if (!versuchErlaubt(`elternPlus:${ipAusHeadern(await headers())}`, 30, 15)) redirect(zurueck("/eltern/plus", token, "bremse"));
  if (!sofortBeginnen || !widerrufVerzicht) redirect(zurueck("/eltern/plus", token, "haken"));
  let url: string | null = null;
  try {
    const r = await kasseFuerEltern(token, { sofortBeginnen, widerrufVerzicht });
    if (r.ok) url = r.url;
  } catch (e) {
    fehlerText(e, "eltern-plus-kasse");
  }
  // redirect() außerhalb von try (wirft absichtlich)
  redirect(url ?? zurueck("/eltern/plus", token, "kasse"));
}

/** „Zum Kundenportal“ auf /eltern/plus/verwalten */
export async function elternPortalOeffnen(formular: FormData) {
  pruefeFormular(formular);
  const token = tokenAus(formular);
  if (!versuchErlaubt(`elternPlus:${ipAusHeadern(await headers())}`, 30, 15)) redirect(zurueck("/eltern/plus/verwalten", token, "bremse"));
  let url: string | null = null;
  try {
    const r = await kundenportalFuerEltern(token);
    if (r.ok) url = r.url;
  } catch (e) {
    fehlerText(e, "eltern-plus-portal");
  }
  redirect(url ?? zurueck("/eltern/plus/verwalten", token, "portal"));
}
