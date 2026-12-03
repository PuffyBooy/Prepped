"use server";
/**
 * Server-Funktionen für Admin → Personen → Namen prüfen (lib/namen-admin.ts). Jede prüft zuerst adminPflicht();
 * protokolliert wird in lib/namen-admin.ts (Bereich „Konten“, mit der Person als ziel_id).
 */
import { revalidatePath } from "next/cache";
import { pruefeText } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { benutzernameZuruecksetzen, klarnameZuruecksetzen, nameAlsOkMarkieren } from "@/lib/namen-admin";
import { adminPflicht } from "@/lib/session";

export type Ergebnis = { ok: boolean; text: string };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

function neuLaden() {
  revalidatePath("/admin/namen");
  revalidatePath("/admin/nutzer");
}

export async function benutzernameZuruecksetzenAktion(userId: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  try {
    const ich = await adminPflicht();
    const r = await benutzernameZuruecksetzen(userId, wer(ich));
    neuLaden();
    return { ok: true, text: `Heißt jetzt @${r.neu}.${r.mail ? " Die Person bekommt eine Mail." : ""}` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

export async function klarnameZuruecksetzenAktion(userId: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  try {
    const ich = await adminPflicht();
    const r = await klarnameZuruecksetzen(userId, wer(ich));
    neuLaden();
    const was = r.felder.length === 2 ? "Vor- und Nachname" : r.felder[0] === "vorname" ? "Vorname" : "Nachname";
    return { ok: true, text: `${was} geleert – wird beim nächsten Besuch neu abgefragt.${r.mail ? " Die Person bekommt eine Mail." : ""}` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

export async function nameOkAktion(userId: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  try {
    const ich = await adminPflicht();
    await nameAlsOkMarkieren(userId, wer(ich));
    neuLaden();
    return { ok: true, text: "Als passend markiert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
