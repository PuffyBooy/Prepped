"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { elternAblehnen, elternZustimmen } from "@/lib/eltern";
import { pruefeFormular } from "@/lib/eingaben";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

/**
 * Etappe 4: Knöpfe auf /eltern/bestaetigen (ohne Login). Zugestimmt wird nur hier per POST – nicht schon beim Öffnen
 * des Links, denn Mail-Scanner öffnen Links von selbst.
 */
async function entscheiden(formular: FormData, ja: boolean) {
  pruefeFormular(formular);
  const token = String(formular.get("token") ?? "");
  if (!versuchErlaubt(`elternLink:${ipAusHeadern(await headers())}`, 30, 15)) redirect("/eltern/bestaetigen?fertig=bremse");
  const ok = ja ? await elternZustimmen(token) : await elternAblehnen(token);
  redirect(`/eltern/bestaetigen?fertig=${ok ? (ja ? "ja" : "nein") : "fehler"}`);
}

export async function elternStimmenZu(formular: FormData) {
  await entscheiden(formular, true);
}

export async function elternStimmenNichtZu(formular: FormData) {
  await entscheiden(formular, false);
}
