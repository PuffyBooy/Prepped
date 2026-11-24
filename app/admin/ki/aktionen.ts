"use server";

import { revalidatePath } from "next/cache";
import { bedeutungStandLesen, bedeutungStandSchreiben } from "@/lib/bedeutung";
import { pruefeAuswahl } from "@/lib/eingaben";
import { jobEinreihen } from "@/lib/jobs";
import { dollar } from "@/lib/ki-bau";
import { kiPruefungStarten } from "@/lib/ki-pruefung";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { bremse, warteText } from "@/lib/versuchsbremse";

/** Prüflauf: feste Probe-Aufträge an Tutor- und Seitenbau-Modell (lib/ki-pruefung.ts) */
export async function kiPruefungAktion(): Promise<{ ok: boolean; text: string }> {
  const ich = await adminPflicht();
  const warten = bremse("kiTest", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { ok: false, text: "Es ist noch kein API-Key eingetragen." };
  const lauf = await kiPruefungStarten(ich.id);
  const gut = lauf.faelle.filter((f) => f.ok).length;
  const kosten = lauf.faelle.reduce((s, f) => s + f.kostenMikro, 0);
  await protokollieren(gut === lauf.faelle.length ? "info" : "warnung", "ki", `KI-Prüflauf: ${gut} von ${lauf.faelle.length} in Ordnung`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/ki");
  return { ok: gut === lauf.faelle.length, text: `${gut} von ${lauf.faelle.length} in Ordnung · ${dollar(kosten)}` };
}

/** Suche nach Bedeutung ein/aus; beim Einschalten gleich den Index bauen (lib/bedeutung.ts) */
export async function bedeutungAktion(was: "an" | "aus" | "neu"): Promise<{ ok: boolean; text: string }> {
  was = pruefeAuswahl(was, ["an", "aus", "neu"] as const, "was");
  const ich = await adminPflicht();
  const stand = await bedeutungStandLesen();
  if (was === "aus") {
    await bedeutungStandSchreiben({ ...stand, an: false });
  } else {
    await bedeutungStandSchreiben({ ...stand, an: true, fehler: undefined });
    await jobEinreihen("bedeutung", {}, { schluessel: "bedeutung" });
  }
  await protokollieren("info", "einstellungen", `Suche nach Bedeutung: ${was === "aus" ? "aus" : was === "an" ? "an" : "neu aufbauen"}`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/ki");
  return {
    ok: true,
    text: was === "aus" ? "Ausgeschaltet – es gibt nur noch die normale Wortsuche." : "Wird aufgebaut – beim ersten Mal lädt der Server das Modell (ca. 130 MB), das dauert ein paar Minuten.",
  };
}
