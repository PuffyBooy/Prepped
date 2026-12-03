"use server";
/** Etappe 14 „Dranbleiben“: Tagesziel einstellen, Lernplan rückwärts ab einer Prüfung anlegen, abhaken, löschen (lib/dranbleiben.ts). */
import { revalidatePath } from "next/cache";
import { lernplanAnlegen, lernplanLoeschen, lernplanTagAbhaken, tageszielSpeichern } from "@/lib/dranbleiben";
import { istZielArt, ZIEL_ARTEN, type PlanPunkt } from "@/lib/dranbleiben-rechnen";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { prepPunkte } from "@/lib/lernplan";
import { pruefungLesen } from "@/lib/pruefungen";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";

type Ergebnis = { ok: boolean; text: string };

export async function tageszielAktion(art: string, menge: number): Promise<Ergebnis> {
  await funktionPflicht("tagesziel");
  art = pruefeText(art, "art", 20);
  menge = pruefeZahl(menge, "menge");
  const ich = await nutzerPflicht();
  if (!istZielArt(art) || !(ZIEL_ARTEN[art].stufen as readonly number[]).includes(menge)) return { ok: false, text: "Dieses Tagesziel gibt es nicht." };
  await tageszielSpeichern(ich.id, { art, menge });
  revalidatePath("/uebungen/dranbleiben");
  revalidatePath("/");
  return { ok: true, text: `Gespeichert: ${menge} ${ZIEL_ARTEN[art].name} pro Tag.` };
}

/** Lernplan rückwärts: aus einer Prüfung (die die Person sieht) die Lerntage bis dahin mit Themen */
export async function lernplanAktion(pruefungId: string): Promise<Ergebnis> {
  await funktionPflicht("tagesziel");
  pruefungId = pruefeText(pruefungId, "pruefungId", 80);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const p = await pruefungLesen(pruefungId, await inhaltOptionen(ich));
  if (!p) return { ok: false, text: "Diese Prüfung gibt es für dich nicht." };
  // ein Punkt pro Bereich (wie die Checkliste, lib/lernplan.ts); Themen ohne Bereiche als ganzes Thema
  const punkte: PlanPunkt[] = prepPunkte(p);
  for (const t of p.themen) if (!t.nachschlagen && !t.bereiche.length) punkte.push({ id: t.id, titel: t.titel, unter: p.fachName, href: `/${t.fach}/${t.slug}` });
  if (!punkte.length) return { ok: false, text: "Für diese Prüfung sind noch keine Themen eingetragen." };
  const plan = await lernplanAnlegen(ich.id, { pruefungRef: p.id, titel: `${p.art}: ${p.titel}`, fach: p.fach, fachName: p.fachName, datum: p.datum, punkte });
  if (!plan) return { ok: false, text: "Die Prüfung ist heute oder schon vorbei – da gibt es keinen Lerntag mehr." };
  revalidatePath("/uebungen/dranbleiben");
  return { ok: true, text: `Lernplan mit ${plan.tage.length} ${plan.tage.length === 1 ? "Lerntag" : "Lerntagen"} angelegt.` };
}

export async function lernplanAbhakenAktion(pruefungRef: string, datum: string, erledigt: boolean): Promise<Ergebnis> {
  await funktionPflicht("tagesziel");
  pruefungRef = pruefeText(pruefungRef, "pruefungRef", 80);
  datum = pruefeText(datum, "datum", 10);
  erledigt = pruefeWahr(erledigt, "erledigt");
  const ich = await nutzerPflicht();
  const ok = await lernplanTagAbhaken(ich.id, pruefungRef, datum, erledigt);
  revalidatePath("/uebungen/dranbleiben");
  return { ok, text: ok ? "" : "Diesen Lerntag gibt es nicht mehr." };
}

export async function lernplanLoeschenAktion(pruefungRef: string): Promise<Ergebnis> {
  await funktionPflicht("tagesziel");
  pruefungRef = pruefeText(pruefungRef, "pruefungRef", 80);
  const ich = await nutzerPflicht();
  await lernplanLoeschen(ich.id, pruefungRef);
  revalidatePath("/uebungen/dranbleiben");
  return { ok: true, text: "Lernplan gelöscht." };
}
