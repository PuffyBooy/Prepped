"use server";
import { demoGesperrt } from "@/lib/session";
/** Server-Funktionen für Schüler: Klasse beitreten, abhaken, Fragen, Kommentar. Jede ändert nur die eigenen Einträge. */
import { revalidatePath } from "next/cache";
import { abgabeDateiLesen, abgabeDateiLoeschen, abgabeSetzen, abhakenErlaubt, blattLesen, darfBlattSehen, frageSetzen, kommentarSetzen, MAX_FRAGE, MAX_KOMMENTAR } from "@/lib/abgaben";
import { codeEinloesen } from "@/lib/einladungen";
import { beitreten } from "@/lib/klassen";
import { nutzerPflicht } from "@/lib/session";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";
import { headers } from "next/headers";
import { pruefeFormular, pruefeText, pruefeTextOderNull, pruefeWahr, pruefeZahl } from "@/lib/eingaben";

export type Ergebnis = { ok: boolean; text: string; verspaetet?: boolean };

export async function beitretenAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await nutzerPflicht();
  // gegen Durchprobieren von Codes
  if (!versuchErlaubt(`beitreten:${ich.id}`, 10, 15) || !versuchErlaubt(`beitreten-ip:${ipAusHeadern(await headers())}`, 30, 15)) {
    return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
  }
  const code = String(formular.get("code") ?? "");
  // zuerst Zugangscode (kann auch zur Lehrkraft machen), sonst Klassen-Code
  const z = await codeEinloesen(ich, code);
  if (z) {
    revalidatePath("/", "layout");
    return z;
  }
  const k = await beitreten(ich.id, code);
  if (!k) return { ok: false, text: "Diesen Code gibt es nicht. Schau nochmal genau (z. B. ABCD-EFGH)." };
  revalidatePath("/", "layout");
  return { ok: true, text: `Du bist jetzt in der Klasse ${k.name}.` };
}

async function meinBlattPruefen(blattId: number) {
  const ich = await nutzerPflicht();
  const blatt = Number.isInteger(blattId) && blattId > 0 ? await blattLesen(blattId) : null;
  if (!blatt || !(await darfBlattSehen(ich.id, blatt))) throw new Error("Dieses Blatt gibt es für dich nicht.");
  return { ich, blatt };
}

export async function abhakenAktion(blattId: number, beispiel: string, erledigt: boolean): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  blattId = pruefeZahl(blattId, "blattId");
  beispiel = pruefeText(beispiel, "beispiel");
  erledigt = pruefeWahr(erledigt, "erledigt");
  try {
    const { ich, blatt } = await meinBlattPruefen(blattId);
    const e = await abgabeSetzen(ich.id, blatt, String(beispiel), Boolean(erledigt));
    return { ok: e.ok, text: e.text ?? "", verspaetet: e.verspaetet };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : "Hat nicht geklappt." };
  }
}

export async function frageAktion(blattId: number, beispiel: string, text: string | null): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  blattId = pruefeZahl(blattId, "blattId");
  beispiel = pruefeText(beispiel, "beispiel");
  text = pruefeTextOderNull(text, "text");
  try {
    const { ich, blatt } = await meinBlattPruefen(blattId);
    if (text !== null && text.length > MAX_FRAGE) return { ok: false, text: `Höchstens ${MAX_FRAGE} Zeichen.` };
    await frageSetzen(ich.id, blatt, String(beispiel), text === null ? null : String(text));
    return { ok: true, text: text === null ? "Frage zurückgezogen." : "Frage gespeichert." };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : "Hat nicht geklappt." };
  }
}

export async function kommentarAktion(blattId: number, text: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  blattId = pruefeZahl(blattId, "blattId");
  text = pruefeText(text, "text");
  try {
    const { ich } = await meinBlattPruefen(blattId);
    if (text.length > MAX_KOMMENTAR) return { ok: false, text: `Höchstens ${MAX_KOMMENTAR} Zeichen.` };
    await kommentarSetzen(ich.id, blattId, String(text));
    return { ok: true, text: "Kommentar gespeichert." };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : "Hat nicht geklappt." };
  }
}

/** Eigene hochgeladene Datei wieder löschen (solange das Blatt nicht gesperrt ist). */
export async function abgabeDateiEntfernen(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const d = await abgabeDateiLesen(id);
  if (!d || d.userId !== ich.id) return { ok: false, text: "Diese Datei gibt es nicht." };
  const blatt = await blattLesen(d.blattId);
  if (blatt && !abhakenErlaubt(blatt)) return { ok: false, text: "Die Frist ist vorbei, das Blatt ist gesperrt." };
  await abgabeDateiLoeschen(id);
  return { ok: true, text: "Gelöscht." };
}
