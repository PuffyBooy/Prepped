"use server";
/**
 * Etappe 8 · Server-Funktionen „In die Gruppe einladen per Benutzername“ (Schalter „gruppe_einladen_name“).
 * Regeln und Daten: lib/gruppen-anfrage.ts. Wer einladen darf: lib/gruppen.ts (gruppenRechte → einladen).
 */
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { PersonBild } from "@/lib/avatar";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { anfrageBeantworten, anfrageZurueckziehen, einladenSenden, einladenVorschau } from "@/lib/gruppen-anfrage";
import { gruppenPfad } from "@/lib/kurz-id";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

export type AnfrageErgebnis = { ok: boolean; text: string; vorschau?: { benutzername: string; anzeige: string; bild: PersonBild }; ziel?: string };

const BREMSE_TEXT = "Zu viele Namen ausprobiert. Bitte warte 15 Minuten.";

/** Gegen Durchprobieren: pro Person 15 Namen in 15 Minuten, pro Gruppe 30, pro IP 60 (Schul-WLAN) */
async function nachschlagenErlaubt(ichId: string, klasseId: number) {
  return (
    versuchErlaubt(`name-einladen:${ichId}`, 15, 15) &&
    versuchErlaubt(`name-einladen-gruppe:${klasseId}`, 30, 15) &&
    versuchErlaubt(`name-einladen-ip:${ipAusHeadern(await headers())}`, 60, 15)
  );
}

async function sicher(ort: string, f: (ich: Awaited<ReturnType<typeof nutzerPflicht>>) => Promise<AnfrageErgebnis>): Promise<AnfrageErgebnis> {
  await funktionPflicht("gruppe_einladen_name");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  try {
    return await f(ich);
  } catch (e) {
    return { ok: false, text: fehlerText(e, ort) };
  }
}

/** Genauen Namen nachschlagen → Vorschau-Karte (noch keine Einladung) */
export async function einladenVorschauAktion(klasseIdRoh: number, nameRoh: string): Promise<AnfrageErgebnis> {
  const klasseId = pruefeZahl(klasseIdRoh, "klasseId");
  const name = pruefeText(nameRoh, "name", 60);
  return sicher("gruppen-anfrage", async (ich) => {
    if (!(await nachschlagenErlaubt(ich.id, klasseId))) return { ok: false, text: BREMSE_TEXT };
    const v = await einladenVorschau(ich, klasseId, name, await schalterAn("avatar", ich));
    return { ok: true, text: "", vorschau: v };
  });
}

/** „Einladen“ nach der Vorschau: offene Anfrage anlegen */
export async function einladenSendenAktion(klasseIdRoh: number, nameRoh: string): Promise<AnfrageErgebnis> {
  const klasseId = pruefeZahl(klasseIdRoh, "klasseId");
  const name = pruefeText(nameRoh, "name", 60);
  return sicher("gruppen-anfrage", async (ich) => {
    if (!versuchErlaubt(`name-einladen-senden:${ich.id}`, 30, 24 * 60)) return { ok: false, text: "Du hast heute schon viele Einladungen verschickt. Morgen geht's weiter." };
    const r = await einladenSenden(ich, klasseId, name);
    if (r.neu) await protokollieren("info", "klassen", `${ich.benutzername} hat @${r.benutzername} in eine Gruppe eingeladen (#${klasseId})`, { id: ich.id, name: ich.benutzername });
    revalidatePath(`/gruppen/${klasseId}`);
    return { ok: true, text: r.neu ? `Eingeladen: @${r.benutzername} sieht die Einladung im Postfach und kann annehmen.` : `@${r.benutzername} hat schon eine offene Einladung.` };
  });
}

export async function anfrageZurueckziehenAktion(idRoh: number): Promise<AnfrageErgebnis> {
  const id = pruefeZahl(idRoh, "id");
  return sicher("gruppen-anfrage", async (ich) => {
    const klasseId = await anfrageZurueckziehen(ich, id);
    revalidatePath(`/gruppen/${klasseId}`);
    return { ok: true, text: "Einladung zurückgezogen." };
  });
}

/** Die eingeladene Person: annehmen (= Mitglied wie mit Code) oder ablehnen */
export async function anfrageBeantwortenAktion(idRoh: number, annehmenRoh: boolean): Promise<AnfrageErgebnis> {
  const id = pruefeZahl(idRoh, "id");
  const annehmen = pruefeWahr(annehmenRoh, "annehmen");
  return sicher("gruppen-anfrage", async (ich) => {
    const g = await anfrageBeantworten(ich, id, annehmen);
    await protokollieren("info", "klassen", `${ich.benutzername} hat die Einladung in die Gruppe #${g.klasseId} ${annehmen ? "angenommen" : "abgelehnt"}`, { id: ich.id, name: ich.benutzername });
    revalidatePath("/", "layout");
    return annehmen
      ? { ok: true, text: `Du bist jetzt in der Gruppe ${g.gruppe}.`, ziel: gruppenPfad({ name: g.gruppe, kurzId: g.kurzId }) }
      : { ok: true, text: "Einladung abgelehnt." };
  });
}
