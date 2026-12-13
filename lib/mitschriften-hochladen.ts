import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { dateiInhaltPasst, FALSCHER_INHALT } from "@/lib/dateipruefung";
import { idAusText } from "@/lib/eingaben";
import { lehrkraefteBenachrichtigen } from "@/lib/einreichungen";
import { aufPlatte, nameGueltig, neueDatei, UploadFehler, verschieben, zuGrossText } from "@/lib/hochladen";
import { kursIdsDesSchuelers, kurseDerLehrkraft } from "@/lib/kurse";
import { NutzerFehler } from "@/lib/fehler";
import { gruppePruefen } from "@/lib/gruppen";
import { fragenZielPruefen } from "@/lib/lehrerfragen";
import { adminBenachrichtigen } from "@/lib/mail";
import { maxDateiMb } from "@/lib/material-einstellungen";
import { endung, ERLAUBT, ERLAUBT_TEXT, hochgeladenHeute, MAX_PRO_TAG, mitschriftEintragen, UPLOAD_ORDNER } from "@/lib/mitschriften";
import type { AktuellerNutzer } from "@/lib/session";
import { gruppenSeitenNeuLaden } from "@/lib/gruppen-link";

/**
 * Mitschrift hochladen – am Stück (app/api/hochladen/mitschrift) oder in Teilen (app/api/hochladen/teile):
 *   1. angabenPruefen: Name, Dateiart, Fach/Thema, Kurs, Tageslimit (vor dem ersten Byte)
 *   2. aus dem Datenstrom auf die Platte (gezählt, nie ganz im Speicher) bzw. die fertige Teil-Datei übernehmen
 *   3. Inhalt prüfen (lib/dateipruefung.ts), eintragen, Lehrkraft/Admin benachrichtigen
 */

/** Rohe Angaben aus der Adresse (so bleiben sie auch für einen Upload in Teilen gespeichert) */
export type MitschriftRoh = {
  fuer: string;
  kurs: string;
  notiz: string;
  /** id einer Gruppe/Klasse, in der die Datei geteilt wird ("" = privat) */
  gruppe?: string;
  /** "1" = Schüler:in bestätigt beim Teilen in einer Gruppe: eigene Mitschrift, keine Kopie aus Schulbuch & Co. */
  eigen?: string;
};

/**
 * Urheberrecht (§ 42 Abs 5, § 18a UrhG): Originale aus Schulbüchern, Arbeitsheften oder Verlags-Arbeitsblättern dürfen
 * Schüler:innen nicht mit einer Gruppe/Klasse teilen – nur Eigenes. Darum beim Teilen die Bestätigung „eigen“.
 * Lehrkräfte teilen in ihrer eigenen Klasse im Rahmen von § 42g UrhG (ohne diese Bestätigung).
 */
export const NUR_EIGENES_TEILEN =
  "Teilen in der Gruppe geht nur mit eigenen Mitschriften. Bitte bestätige, dass die Datei keine Fotos oder Kopien aus Schulbüchern, Arbeitsheften oder fremden Arbeitsblättern enthält – solche Unterlagen lädst du besser unter „+ Hochladen“ nur für dich hoch.";
export type MitschriftAngaben = { fach: string | null; thema: string | null; notiz: string; kursId: number | null; klasseId?: number | null };

export async function mitschriftAngabenPruefen(ich: AktuellerNutzer, name: string, roh: MitschriftRoh): Promise<MitschriftAngaben> {
  if (!nameGueltig(name)) throw new UploadFehler(400, "Ungültiger Dateiname.");
  if (!ERLAUBT[endung(name)]) throw new UploadFehler(415, `„${name}“: Diese Dateiart geht nicht. Erlaubt: ${ERLAUBT_TEXT}.`);
  const ziel = await fragenZielPruefen(roh.fuer, ich.rolle === "admin");
  if (!ziel) throw new UploadFehler(400, "Dieses Fach oder Thema gibt es nicht.");
  const kursId = roh.kurs ? idAusText(roh.kurs) : null;
  if (roh.kurs && !kursId) throw new UploadFehler(400, "Diesen Kurs gibt es für dich nicht.");
  if (kursId) {
    const erlaubt = ich.rolle === "mitglied" ? await kursIdsDesSchuelers(ich.id) : (await kurseDerLehrkraft(ich)).map((k) => k.id);
    if (!erlaubt.includes(kursId)) throw new UploadFehler(400, "Diesen Kurs gibt es für dich nicht.");
  }
  // in einer Gruppe teilen: nur, wer dort beitragen darf (lib/gruppen.ts)
  const klasseId = roh.gruppe ? idAusText(roh.gruppe) : null;
  if (roh.gruppe) {
    try {
      await gruppePruefen(ich, klasseId ?? 0, "beitragen");
    } catch (e) {
      throw new UploadFehler(403, e instanceof NutzerFehler ? e.message : "Diese Gruppe gibt es nicht.");
    }
    if (ich.rolle === "mitglied" && roh.eigen !== "1") throw new UploadFehler(400, NUR_EIGENES_TEILEN);
  }
  if ((await hochgeladenHeute(ich.id)) >= MAX_PRO_TAG) throw new UploadFehler(429, `Du hast heute schon ${MAX_PRO_TAG} Dateien hochgeladen. Morgen geht's weiter.`);
  return { ...ziel, notiz: roh.notiz.trim().slice(0, 500), kursId, klasseId };
}

/** Größte Mitschrift in Bytes für diese Person (Admin → Material & Videos) */
export async function mitschriftMax(ich: AktuellerNutzer) {
  const mb = await maxDateiMb(ich.rolle);
  return { mb, bytes: mb * 1024 * 1024 };
}

/** Am Stück: Körper direkt auf die Platte, dann übernehmen */
export async function mitschriftAusStrom(ich: AktuellerNutzer, name: string, a: MitschriftAngaben, koerper: ReadableStream<Uint8Array>, laenge?: number) {
  const max = await mitschriftMax(ich);
  if (laenge && laenge > max.bytes) throw new UploadFehler(413, `„${name}“: ${zuGrossText(max.mb)}`);
  const pfad = await neueDatei();
  const groesse = await aufPlatte(koerper, pfad, max.bytes, { zuGross: `„${name}“: ${zuGrossText(max.mb)}` });
  return mitschriftAusDatei(ich, name, a, pfad, groesse);
}

/** Eine fertige Datei auf der Platte (Strom oder alle Teile) prüfen und als Mitschrift eintragen. Die Quelle ist danach weg. */
export async function mitschriftAusDatei(ich: AktuellerNutzer, name: string, a: MitschriftAngaben, quelle: string, groesse: number) {
  const ext = endung(name);
  try {
    if (groesse === 0) throw new UploadFehler(400, "Bitte eine Datei auswählen (diese ist leer).");
    // Inhalt prüfen, nicht nur die Endung (lib/dateipruefung.ts)
    if (!(await dateiInhaltPasst(ext, quelle).catch(() => false))) throw new UploadFehler(415, `„${name}“: ${FALSCHER_INHALT}`);
  } catch (e) {
    await fs.rm(quelle, { force: true });
    throw e;
  }
  const intern = `${randomUUID()}.${ext}`;
  const ziel = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, intern);
  await verschieben(quelle, ziel);
  try {
    return await mitschriftEintragen(ich.id, { ...a, dateiname: name, intern, groesse });
  } catch (e) {
    await fs.rm(ziel, { force: true });
    throw e;
  }
}

/** Nach dem Speichern: Listen neu laden, Lehrkräfte des Kurses bzw. den Admin benachrichtigen → Text für den Client */
export function mitschriftNachher(ich: AktuellerNutzer, name: string, a: MitschriftAngaben) {
  revalidatePath("/mitschriften");
  if (a.klasseId) gruppenSeitenNeuLaden();
  revalidatePath("/admin/mitschriften");
  revalidatePath("/unterricht/einreichungen");
  after(() =>
    a.kursId
      ? lehrkraefteBenachrichtigen(a.kursId, ich.benutzername, name, a.notiz)
      : adminBenachrichtigen(
          "mitschrift",
          `Neue Mitschrift von ${ich.benutzername}`,
          `${ich.benutzername} hat „${name}“ hochgeladen${a.notiz ? `:\n\n${a.notiz}` : "."}`,
          { text: "Mitschriften ansehen", pfad: "/admin/mitschriften" },
        ),
  );
  return `„${name}“ ist angekommen. Danke!`;
}
