"use server";
/**
 * Server-Funktionen für Lehrkräfte (Klassen, Schüler, Aufgabenblätter).
 * JEDE Funktion prüft zuerst lehrkraftPflicht() und dann darfKlasse() für genau diese Klasse.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { blattAendern, blattAnlegen, blattLesen, blattLoeschen, frageBeantwortetSetzen, type BlattDaten } from "@/lib/abgaben";
import {
  codeErneuern,
  darfKlasse,
  klasseAendern,
  klasseAnlegen,
  klasseLoeschen,
  lehrkraftHinzufuegen,
  mitgliedEntfernen,
  schuelerAnlegen,
  schuelerPasswortNeu,
} from "@/lib/klassen";
import { lehrkraftPflicht } from "@/lib/session";
import { wienZuDate } from "@/lib/zeit";

export type Ergebnis = { ok: boolean; text: string; passwoerter?: { name: string; passwort: string }[] };

async function klassePruefen(klasseId: number) {
  const ich = await lehrkraftPflicht();
  if (!Number.isInteger(klasseId) || klasseId <= 0 || !(await darfKlasse(ich, klasseId))) {
    throw new Error("Diese Klasse gehört nicht zu dir.");
  }
  return ich;
}

function fehlerText(e: unknown) {
  return e instanceof Error ? e.message : "Unbekannter Fehler";
}

const klassenSchema = z.object({
  name: z.string().trim().min(1, "Bitte gib einen Namen ein (z. B. 7B).").max(40, "Höchstens 40 Zeichen."),
  schuljahr: z.string().trim().max(20, "Schuljahr: höchstens 20 Zeichen."),
});

export async function klasseAnlegenAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  const ich = await lehrkraftPflicht();
  const g = klassenSchema.safeParse({ name: formular.get("name"), schuljahr: formular.get("schuljahr") ?? "" });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const id = await klasseAnlegen(ich, g.data.name, g.data.schuljahr);
  revalidatePath("/unterricht");
  redirect(`/unterricht/${id}`);
}

export async function klasseAendernAktion(klasseId: number, name: string, schuljahr: string): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    const g = klassenSchema.safeParse({ name, schuljahr });
    if (!g.success) return { ok: false, text: g.error.issues[0].message };
    await klasseAendern(klasseId, g.data.name, g.data.schuljahr);
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: "Gespeichert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function klasseLoeschenAktion(klasseId: number): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    await klasseLoeschen(klasseId);
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  revalidatePath("/unterricht");
  redirect("/unterricht");
}

export async function codeErneuernAktion(klasseId: number): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    await codeErneuern(klasseId);
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: "Neuer Code. Der alte gilt nicht mehr." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Mehrere Schüler auf einmal anlegen: ein Benutzername pro Zeile. */
export async function schuelerAnlegenAktion(klasseId: number, eingabe: string): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    const namen = [...new Set(eingabe.split(/[\n,;]+/).map((n) => n.trim().toLowerCase()).filter(Boolean))];
    if (!namen.length) return { ok: false, text: "Bitte mindestens einen Benutzernamen eingeben." };
    if (namen.length > 40) return { ok: false, text: "Höchstens 40 auf einmal." };
    const passwoerter: { name: string; passwort: string }[] = [];
    const fehler: string[] = [];
    for (const n of namen) {
      const e = await schuelerAnlegen(klasseId, n);
      if (e.ok) passwoerter.push({ name: n, passwort: e.passwort });
      else fehler.push(`${n}: ${e.text}`);
    }
    revalidatePath(`/unterricht/${klasseId}`);
    return {
      ok: fehler.length === 0,
      text: [passwoerter.length ? `${passwoerter.length} angelegt. Passwörter jetzt notieren, sie werden nur einmal angezeigt:` : "", ...fehler]
        .filter(Boolean)
        .join("\n"),
      passwoerter,
    };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function passwortNeuAktion(klasseId: number, userId: string): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    const e = await schuelerPasswortNeu(klasseId, userId);
    if (!e.ok) return { ok: false, text: e.text };
    return { ok: true, text: "Neues Passwort (nur jetzt sichtbar!):", passwoerter: [{ name: "", passwort: e.passwort }] };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function mitgliedEntfernenAktion(klasseId: number, userId: string): Promise<Ergebnis> {
  try {
    const ich = await klassePruefen(klasseId);
    if (userId === ich.id) return { ok: false, text: "Dich selbst kannst du nicht entfernen." };
    await mitgliedEntfernen(klasseId, userId);
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: "Aus der Klasse entfernt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function lehrkraftHinzufuegenAktion(klasseId: number, benutzername: string): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    const e = await lehrkraftHinzufuegen(klasseId, benutzername);
    revalidatePath(`/unterricht/${klasseId}`);
    return e;
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

const blattSchema = z.object({
  titel: z.string().trim().min(1, "Bitte gib einen Titel ein.").max(100, "Titel: höchstens 100 Zeichen."),
  eingabe: z.string().trim().min(1, "Bitte gib die Beispiele ein.").max(2000, "Höchstens 2000 Zeichen."),
  frist: z.string().trim().optional(),
  nachFrist: z.enum(["verspaetet", "sperren"]),
  schwelle: z.coerce.number().int().min(1, "Schwelle: 1 bis 100 %.").max(100, "Schwelle: 1 bis 100 %."),
});

/** Blatt anlegen (ohne blattId) oder ändern. */
export async function blattSpeichernAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  const klasseId = Number(formular.get("klasseId"));
  const blattId = Number(formular.get("blattId") || 0);
  let ich;
  try {
    ich = await klassePruefen(klasseId);
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  const g = blattSchema.safeParse({
    titel: formular.get("titel"),
    eingabe: formular.get("eingabe"),
    frist: formular.get("frist") ?? "",
    nachFrist: formular.get("nachFrist"),
    schwelle: formular.get("schwelle"),
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const frist = g.data.frist ? wienZuDate(g.data.frist) : null;
  if (g.data.frist && !frist) return { ok: false, text: "Die Frist ist kein gültiges Datum." };
  const daten: BlattDaten = { titel: g.data.titel, eingabe: g.data.eingabe, frist, nachFrist: g.data.nachFrist, schwelle: g.data.schwelle };

  if (blattId) {
    const blatt = await blattLesen(blattId);
    if (!blatt || blatt.klasseId !== klasseId) return { ok: false, text: "Dieses Blatt gibt es nicht." };
    const e = await blattAendern(blattId, daten);
    revalidatePath(`/unterricht/${klasseId}`);
    revalidatePath(`/unterricht/${klasseId}/blatt/${blattId}`);
    return e;
  }
  const e = await blattAnlegen(klasseId, ich.id, daten);
  if (!e.ok) return { ok: false, text: e.text };
  revalidatePath(`/unterricht/${klasseId}`);
  redirect(`/unterricht/${klasseId}/blatt/${e.id}`);
}

export async function blattLoeschenAktion(klasseId: number, blattId: number): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    const blatt = await blattLesen(blattId);
    if (!blatt || blatt.klasseId !== klasseId) return { ok: false, text: "Dieses Blatt gibt es nicht." };
    await blattLoeschen(blattId);
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  revalidatePath(`/unterricht/${klasseId}`);
  redirect(`/unterricht/${klasseId}`);
}

export async function frageBeantwortetAktion(klasseId: number, blattId: number, userId: string, beispiel: string, wert: boolean): Promise<Ergebnis> {
  try {
    await klassePruefen(klasseId);
    const blatt = await blattLesen(blattId);
    if (!blatt || blatt.klasseId !== klasseId) return { ok: false, text: "Dieses Blatt gibt es nicht." };
    await frageBeantwortetSetzen(blattId, userId, beispiel, wert);
    revalidatePath(`/unterricht/${klasseId}/blatt/${blattId}`);
    return { ok: true, text: wert ? "Als beantwortet markiert." : "Wieder offen." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}
