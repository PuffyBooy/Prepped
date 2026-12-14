"use server";
/**
 * Aktionen für „Heute“ – Ausbau interaktives Lernen:
 *   revancheAntwortAktion – Kurz-Revanche (Schalter „fehler_revanche“): gleiche Leitner-Speicherung wie das Fehler-Training
 *     (lib/fehler-training.ts trainingErgebnis), auch wenn „fehler_training“ aus ist
 *   planZurueckAktion / planPasstAktion – Lernplan hat ausgelassene Tage verteilt (Schalter „plan_anpassen“, lib/dranbleiben.ts)
 */
import { revalidatePath } from "next/cache";
import { lernAktivitaet, planAnpassungGesehen, planAnpassungZurueck } from "@/lib/dranbleiben";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { trainingErgebnis, type TrainingErgebnis } from "@/lib/fehler-training";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { demoSperre, nutzerPflicht } from "@/lib/session";

export async function revancheAntwortAktion(id: number, richtig: boolean, antwort: { frage: string; deine: string; loesung: string } | null): Promise<TrainingErgebnis | null> {
  await funktionPflicht("fehlerheft");
  await funktionPflicht("fehler_revanche");
  id = pruefeZahl(id, "id");
  richtig = pruefeWahr(richtig, "richtig");
  const a = antwort ? { frage: pruefeText(antwort.frage, "frage", 4000), deine: pruefeText(antwort.deine, "deine", 2000), loesung: pruefeText(antwort.loesung, "loesung", 4000) } : null;
  const ich = await nutzerPflicht();
  if (ich.ansichtVon || ich.rolle !== "mitglied") return null;
  const r = await trainingErgebnis(ich.id, id, richtig, a);
  if (r) await lernAktivitaet(ich, { aufgaben: 1 });
  return r;
}

type Ergebnis = { ok: boolean; text: string };

export async function planZurueckAktion(pruefungRef: string): Promise<Ergebnis> {
  await funktionPflicht("plan_anpassen");
  pruefungRef = pruefeText(pruefungRef, "pruefungRef", 80);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "" };
  const ok = await planAnpassungZurueck(ich.id, pruefungRef);
  revalidatePath("/uebungen/dranbleiben");
  revalidatePath("/");
  return { ok, text: ok ? "" : "Diesen Lernplan gibt es nicht mehr." };
}

export async function planPasstAktion(pruefungRef: string): Promise<Ergebnis> {
  await funktionPflicht("plan_anpassen");
  pruefungRef = pruefeText(pruefungRef, "pruefungRef", 80);
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) return { ok: false, text: "" };
  const ok = await planAnpassungGesehen(ich.id, pruefungRef);
  revalidatePath("/uebungen/dranbleiben");
  revalidatePath("/");
  return { ok, text: "" };
}
