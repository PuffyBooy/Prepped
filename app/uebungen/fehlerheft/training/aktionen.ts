"use server";
/**
 * Fehler-Training (Schalter „fehler_training“, lib/fehler-training.ts):
 *   trainingAntwortAktion – Ergebnis einer Aufgabe im Training (Leitner, ohne KI, für alle)
 *   aehnlicheAufgabenAktion – „Ähnliche Aufgaben üben“ mit KI: legt ein Übungsset an, das im Hintergrund gebaut wird
 *     (gleiche Prüfungen wie bei KI-Übungen: Plus, Kinderschutz streng, Einwilligung, Budget, Bremse).
 */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { fehlerText } from "@/lib/fehler";
import { trainingErgebnis, trainingSetAnlegen, type TrainingErgebnis } from "@/lib/fehler-training";
import { ABGESCHALTET_TEXT, funktionPflicht } from "@/lib/funktion-pflicht";
import { budgetStand } from "@/lib/ki-bau";
import { lernAktivitaet } from "@/lib/dranbleiben";
import { plusGrund } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { setBauen } from "@/lib/uebungen";
import { bremse, warteText } from "@/lib/versuchsbremse";

/** Eine Aufgabe im Training: richtig → eine Stufe weiter, falsch → Stufe 0, morgen wieder (mit der neuen Antwort) */
export async function trainingAntwortAktion(id: number, richtig: boolean, antwort: { frage: string; deine: string; loesung: string } | null): Promise<TrainingErgebnis | null> {
  await funktionPflicht("fehlerheft");
  await funktionPflicht("fehler_training");
  id = pruefeZahl(id, "id");
  richtig = pruefeWahr(richtig, "richtig");
  const a = antwort ? { frage: pruefeText(antwort.frage, "frage", 4000), deine: pruefeText(antwort.deine, "deine", 2000), loesung: pruefeText(antwort.loesung, "loesung", 4000) } : null;
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) return null;
  const r = await trainingErgebnis(ich.id, id, richtig, a);
  if (r) await lernAktivitaet(ich, { aufgaben: 1 });
  return r;
}

type Ergebnis = { ok: boolean; text: string; id?: number };

/**
 * „Ähnliche Aufgaben üben“: id = ein Eintrag („3 ähnliche Aufgaben“), sonst die fälligen/offenen Fehler eines Fachs
 * (null = das Fach mit den meisten). Fehlt etwas, kommt ein freundlicher Satz – das Wiederholen geht immer ohne KI.
 */
export async function aehnlicheAufgabenAktion(id: number | null, fach: string | null): Promise<Ergebnis> {
  await funktionPflicht("fehlerheft");
  id = id === null ? null : pruefeZahl(id, "id");
  fach = fach === null || fach === "" ? null : pruefeText(fach, "fach", 60);
  const ich = await nutzerPflicht();
  if (!(await schalterAn("fehler_training", ich))) return { ok: false, text: ABGESCHALTET_TEXT };
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const ohneKi = "Das Wiederholen im Fehler-Training geht trotzdem.";
  if (!(await schalterAn("ki_tutor", ich)) || !(await schalterAn("uebungen", ich))) return { ok: false, text: `Die KI-Übungen sind gerade nicht verfügbar. ${ohneKi}` };
  // Kinderschutz (streng): ohne ausdrückliches „mindestens 14“ erst mit Zustimmung der Eltern
  const sperre = await kiSperreStreng(ich);
  if (sperre) return { ok: false, text: `${sperre.text} ${ohneKi}` };
  // eigene Übungen mit KI sind Plus (lib/plaene.ts)
  const plus = await plusGrund(ich, "ki_uebungen");
  if (plus) return { ok: false, text: plus };
  // die eigenen Fehler gehen an den KI-Anbieter: Schüler:innen brauchen die KI-Einwilligung
  if (ich.rolle === "mitglied" && !(await kiEinwilligungLesen(ich.id)).erteilt) return { ok: false, text: `Für Übungen von der KI stimme zuerst im Tutor dem Hinweis zur KI zu. ${ohneKi}` };
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { ok: false, text: `Die KI ist noch nicht eingerichtet. ${ohneKi}` };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const setId = await trainingSetAnlegen(ich, { fach, id });
    after(() => setBauen(ich, setId));
    revalidatePath("/uebungen");
    return { ok: true, text: "Die KI baut ähnliche Aufgaben zu deinen Fehlern …", id: setId };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "uebungsset") };
  }
}
