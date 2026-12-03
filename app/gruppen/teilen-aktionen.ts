"use server";
/**
 * Server-Funktionen zum Teilen (Etappe 5, Schalter „teilen“, lib/teilen.ts): Themen für Parallelgruppen freigeben,
 * Schulstufe der Gruppe, Weitergabe-Link an den nächsten Jahrgang erstellen und einlösen.
 * Rechte an EINER Stelle: lib/gruppen.ts (gruppePruefen mit dem Recht „teilen“ – nur der Gruppen-Admin).
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pruefeText, pruefeWahr, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { gruppePruefen } from "@/lib/gruppen";
import { seitenUrl } from "@/lib/mail";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { demoSperre, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { gueltigeStufe } from "@/lib/stufen";
import { gruppeStufeSetzen, teilenAn, themaTeilen, weitergabeAnlegen, weitergabeEinloesen, weitergabenLoeschen } from "@/lib/teilen";
import { versuchErlaubt } from "@/lib/versuchsbremse";
import { datumKurz } from "@/lib/zeit";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { gruppenPfadVon, gruppenSeitenNeuLaden } from "@/lib/gruppen-link";

export type TeilenErgebnis = { ok: boolean; text: string; /** nur beim Erstellen: der Link (wird nur jetzt gezeigt) */ link?: string };

/** angemeldet, keine Demo, Schalter an, Fehler als Text zurück */
async function sicher(f: (ich: AktuellerNutzer) => Promise<TeilenErgebnis>): Promise<TeilenErgebnis> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!(await teilenAn(ich))) return { ok: false, text: "Diese Funktion ist (noch) nicht für dich freigeschaltet." };
  try {
    return await f(ich);
  } catch (e) {
    return { ok: false, text: fehlerText(e, "teilen") };
  }
}

const wer = (ich: AktuellerNutzer) => ({ id: ich.id, name: ich.benutzername });

/** Thema für die Parallelgruppen freigeben (an = true) oder die Freigabe zurücknehmen */
export async function themaTeilenAktion(klasseId: number, themaId: string, an: boolean): Promise<TeilenErgebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  themaId = pruefeText(themaId, "themaId", 200);
  an = pruefeWahr(an, "an");
  return sicher(async (ich) => {
    const { g } = await gruppePruefen(ich, klasseId, "teilen");
    await themaTeilen(ich, g, themaId, an);
    await protokollieren(
      "info",
      "stoff",
      `${ich.benutzername} hat ${themaId} ${an ? "für die Parallelgruppen freigegeben" : "nicht mehr für die Parallelgruppen freigegeben"} (Gruppe #${klasseId})`,
      wer(ich),
      await klassenBezug(klasseId),
    );
    gruppenSeitenNeuLaden();
    return { ok: true, text: an ? "Für die Parallelgruppen freigegeben." : "Freigabe zurückgenommen – nur noch eure Gruppe sieht das Thema." };
  });
}

/** Schulstufe der Gruppe festlegen (null = keine) */
export async function gruppeStufeAktion(klasseId: number, stufe: number | null): Promise<TeilenErgebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  stufe = pruefeZahlOderNull(stufe, "stufe");
  const s = gueltigeStufe(stufe);
  if (s === undefined) return { ok: false, text: "Diese Stufe gibt es nicht." };
  return sicher(async (ich) => {
    await gruppePruefen(ich, klasseId, "teilen");
    await gruppeStufeSetzen(klasseId, s);
    gruppenSeitenNeuLaden();
    return { ok: true, text: "Gespeichert." };
  });
}

/** Neuen Weitergabe-Link erstellen – der Link wird nur in dieser Antwort gezeigt */
export async function weitergabeLinkAktion(klasseId: number): Promise<TeilenErgebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  return sicher(async (ich) => {
    await gruppePruefen(ich, klasseId, "teilen");
    if (!versuchErlaubt(`weitergabe:${ich.id}`, 10, 24 * 60)) return { ok: false, text: "Du hast heute schon viele Links erstellt. Morgen geht's weiter." };
    const { token, gueltigBis } = await weitergabeAnlegen(ich, klasseId);
    await protokollieren("info", "klassen", `${ich.benutzername} hat einen Weitergabe-Link für die Gruppe #${klasseId} erstellt`, wer(ich), await klassenBezug(klasseId));
    gruppenSeitenNeuLaden();
    return { ok: true, text: `Link erstellt – gültig bis ${datumKurz(gueltigBis)}, einmal einlösbar.`, link: await seitenUrl(`/gruppen/weitergabe/${token}`) };
  });
}

/** Alle offenen Weitergabe-Links der Gruppe ungültig machen */
export async function weitergabenLoeschenAktion(klasseId: number): Promise<TeilenErgebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  return sicher(async (ich) => {
    await gruppePruefen(ich, klasseId, "teilen");
    await weitergabenLoeschen(klasseId);
    await protokollieren("info", "klassen", `${ich.benutzername} hat die offenen Weitergabe-Links der Gruppe #${klasseId} gelöscht`, wer(ich), await klassenBezug(klasseId));
    gruppenSeitenNeuLaden();
    return { ok: true, text: "Die offenen Links gelten nicht mehr." };
  });
}

/** Link einlösen: neue Gruppe mit einer Kopie der Themen – danach in die neue Gruppe */
export async function weitergabeEinloesenAktion(token: string, name: string, stufe: number | null): Promise<TeilenErgebnis> {
  await funktionPflicht("gruppen");
  token = pruefeText(token, "token", 100);
  name = pruefeText(name, "name", 200);
  stufe = pruefeZahlOderNull(stufe, "stufe");
  const s = gueltigeStufe(stufe);
  if (s === undefined) return { ok: false, text: "Diese Stufe gibt es nicht." };
  const e = await sicher(async (ich) => {
    if (!versuchErlaubt(`gruppe-neu:${ich.id}`, 10, 24 * 60)) throw new NutzerFehler("Du hast heute schon viele Gruppen angelegt. Morgen geht's weiter.");
    const r = await weitergabeEinloesen(ich, token, { name, stufe: s });
    await protokollieren(
      "info",
      "klassen",
      `${ich.benutzername} hat die Gruppe „${r.vonName}“ übernommen: neue Gruppe #${r.klasseId} mit ${r.themen} kopierten Themen`,
      wer(ich),
      await klassenBezug(r.klasseId),
    );
    revalidatePath("/gruppen");
    revalidatePath("/", "layout");
    return { ok: true, text: (await gruppenPfadVon(r.klasseId)) ?? "/gruppen" };
  });
  if (e.ok) redirect(e.text);
  return e;
}
