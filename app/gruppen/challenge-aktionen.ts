"use server";
/**
 * Etappe 5: Server-Funktionen für Challenges (lib/challenges.ts). Jede prüft am Server: angemeldet, keine Demo,
 * Schalter „challenges“, Rechte in der Gruppe (lib/gruppen.ts). Beim „Als Nutzer ansehen“ sperrt lib/session.ts.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { challengeAnlegen, challengeErgebnisSpeichern, challengeLoeschen } from "@/lib/challenges";
import { pruefeFormular, pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { versuchErlaubt } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";

export type ChallengeErgebnis = { ok: boolean; text: string };

async function sicher<T extends ChallengeErgebnis>(f: (ich: Awaited<ReturnType<typeof nutzerPflicht>>) => Promise<T>): Promise<T | ChallengeErgebnis> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  try {
    return await f(ich);
  } catch (e) {
    return { ok: false, text: fehlerText(e, "challenges") };
  }
}

/** „Challenge starten“ (Formular: seite, titel, bis) */
export async function challengeStartenAktion(klasseId: number, _vorher: ChallengeErgebnis | null, formular: FormData): Promise<ChallengeErgebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  pruefeFormular(formular);
  return sicher(async (ich) => {
    if (!versuchErlaubt(`challenge-neu:${ich.id}`, 10, 24 * 60)) return { ok: false, text: "Du hast heute schon viele Challenges gestartet. Morgen geht's weiter." };
    await challengeAnlegen(ich, klasseId, {
      seiteId: Number(formular.get("seite") ?? 0),
      titel: pruefeText(formular.get("titel") ?? "", "titel", 200),
      bis: pruefeText(formular.get("bis") ?? "", "bis", 20),
    });
    revalidatePath(`/gruppen/${klasseId}`);
    return { ok: true, text: "Challenge gestartet." };
  });
}

export async function challengeLoeschenAktion(challengeId: number): Promise<ChallengeErgebnis> {
  await funktionPflicht("gruppen");
  challengeId = pruefeZahl(challengeId, "challengeId");
  return sicher(async (ich) => {
    const klasseId = await challengeLoeschen(ich, challengeId);
    revalidatePath(`/gruppen/${klasseId}`);
    return { ok: true, text: "Challenge gelöscht." };
  });
}

const antwortenSchema = z
  .array(z.object({ blockId: z.string().min(1).max(60), nr: z.number().int().min(0).max(1000), deine: z.string().max(2000), richtig: z.boolean() }))
  .max(1000);

export type AbgabeErgebnis = ChallengeErgebnis & { punkte?: number; max?: number; prozent?: number; bestes?: number; versuche?: number };

/** Probetest im Rahmen einer Challenge abgeben: die Punkte rechnet der Server (lib/challenges.ts probetestWerten) */
export async function challengeAbgebenAktion(challengeId: number, antworten: unknown): Promise<AbgabeErgebnis> {
  await funktionPflicht("gruppen");
  challengeId = pruefeZahl(challengeId, "challengeId");
  const g = antwortenSchema.safeParse(antworten);
  if (!g.success) return { ok: false, text: "Die Antworten konnten nicht gelesen werden." };
  return sicher(async (ich): Promise<AbgabeErgebnis> => {
    if (!versuchErlaubt(`challenge-abgabe:${ich.id}`, 30, 60)) return { ok: false, text: "Zu viele Abgaben. Bitte warte ein bisschen." };
    const r = await challengeErgebnisSpeichern(ich, challengeId, g.data);
    revalidatePath(`/gruppen/${r.klasseId}`);
    return { ok: true, text: "Abgegeben.", punkte: r.punkte, max: r.max, prozent: r.prozent, bestes: r.bestes, versuche: r.versuche };
  });
}
