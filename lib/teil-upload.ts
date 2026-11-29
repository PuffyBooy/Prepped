import "server-only";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { abgabeDateiAusDatei, abgabeDateiPruefen } from "@/lib/abgaben";
import { dateiInhaltPasst, FALSCHER_INHALT, KOPF_BYTES } from "@/lib/dateipruefung";
import { aufPlatte, TEILE_ORDNER as ORDNER, UploadFehler, zuGrossText } from "@/lib/hochladen";
import { MATERIAL_TYPEN, materialHochladen } from "@/lib/material";
import { maxDateiMb, maxVideoMb } from "@/lib/material-einstellungen";
import { endung } from "@/lib/mitschriften";
import { mitschriftAngabenPruefen, mitschriftAusDatei, type MitschriftAngaben, type MitschriftRoh } from "@/lib/mitschriften-hochladen";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Hochladen in Teilen, das nach einem Abbruch weitermacht (große Videos und PDFs im Schul-WLAN):
 *   1. anlegen  → Upload-Nummer (gibt es für dieselbe Datei derselben Person schon einen, geht es dort weiter)
 *   2. Teile    → jeweils an die bisherige Länge anhängen (passt die Stelle nicht, sagt der Server, wo er steht);
 *                 nach dem ersten Teil wird schon der Anfang der Datei geprüft (falsche Dateiart → gleich abbrechen)
 *   3. fertig   → die ganze Datei läuft durch dieselbe Prüfung wie ein Upload am Stück und wird erst dann
 *                 Material (materialHochladen), Mitschrift (mitschriftAusDatei) oder Abgabe (abgabeDateiAusDatei).
 * Halbe Uploads liegen in uploads/.teile und werden nach 24 Stunden weggeräumt (lib/aufraeumen.ts).
 */

export const TEIL_MAX = 16 * 1024 * 1024;
const MAX_ALTER_MS = 24 * 3600_000;

export type Zweck = "material" | "mitschrift" | "abgabe";

export type TeilUpload = {
  id: string;
  userId: string;
  /** fehlt bei Uploads von vor dem Update: Material */
  zweck?: Zweck;
  schluessel: string;
  groesse: number;
  dateiname: string;
  // Material
  titel: string;
  themaId: string | null;
  urheberrecht: boolean;
  // Mitschrift: die Angaben aus der Adresse (am Ende nochmal geprüft) bzw. Abgabe: das Blatt
  mitschrift?: MitschriftRoh;
  blattId?: number;
  erstellt: number;
};

export type TeilFertig =
  | { zweck: "material"; materialId: number; dateiname: string; themaId: string | null }
  | { zweck: "mitschrift"; mitschriftId: number; dateiname: string; angaben: MitschriftAngaben }
  | { zweck: "abgabe"; abgabeId: number; dateiname: string };

const datei = (id: string, art: "json" | "bin") => path.join(/*turbopackIgnore: true*/ ORDNER, `${id}.${art}`);
const gueltigeId = (id: string) => /^[0-9a-f-]{36}$/.test(id);
const zweckVon = (u: TeilUpload): Zweck => u.zweck ?? "material";

async function lesen(id: string): Promise<TeilUpload | null> {
  if (!gueltigeId(id)) return null;
  try {
    return JSON.parse(await fs.readFile(datei(id, "json"), "utf8")) as TeilUpload;
  } catch {
    return null;
  }
}
async function laenge(id: string) {
  return (await fs.stat(datei(id, "bin")).catch(() => null))?.size ?? 0;
}

/** Größte erlaubte Datei für diesen Upload (Videos: eigene Grenze; sonst pro Rolle) */
async function grenze(ich: AktuellerNutzer, d: Pick<TeilUpload, "zweck" | "dateiname">) {
  const video = (d.zweck ?? "material") === "material" && MATERIAL_TYPEN[endung(d.dateiname)]?.art === "video";
  return video ? await maxVideoMb() : await maxDateiMb(ich.rolle);
}

/**
 * Anlegen – oder einen angefangenen Upload derselben Datei (gleicher Schlüssel, Größe und Zweck) derselben Person
 * fortsetzen. Dateiart und Angaben für Mitschrift/Abgabe prüft die Route vorher (mitschriftAngabenPruefen, abgabeDateiPruefen).
 */
export async function teilUploadAnlegen(ich: AktuellerNutzer, d: Omit<TeilUpload, "id" | "userId" | "erstellt">) {
  if (zweckVon(d as TeilUpload) === "material" && !MATERIAL_TYPEN[endung(d.dateiname)]) throw new UploadFehler(415, "Dieser Dateityp geht nicht.");
  const mb = await grenze(ich, d);
  if (!Number.isSafeInteger(d.groesse) || d.groesse <= 0) throw new UploadFehler(400, "Die Datei ist leer.");
  if (d.groesse > mb * 1024 * 1024) throw new UploadFehler(413, zuGrossText(mb));
  await fs.mkdir(ORDNER, { recursive: true });
  for (const n of await fs.readdir(ORDNER)) {
    if (!n.endsWith(".json")) continue;
    const u = await lesen(n.slice(0, -5));
    if (
      u &&
      u.userId === ich.id &&
      zweckVon(u) === zweckVon(d as TeilUpload) &&
      u.blattId === d.blattId &&
      u.schluessel === d.schluessel &&
      u.groesse === d.groesse &&
      Date.now() - u.erstellt < MAX_ALTER_MS
    ) {
      return { id: u.id, offset: await laenge(u.id) };
    }
  }
  const u: TeilUpload = { ...d, id: randomUUID(), userId: ich.id, erstellt: Date.now() };
  await fs.writeFile(datei(u.id, "json"), JSON.stringify(u), { mode: 0o600 });
  await fs.writeFile(datei(u.id, "bin"), "", { mode: 0o600 });
  return { id: u.id, offset: 0 };
}

/** Wie weit ist dieser Upload? (null: gibt es nicht oder gehört jemand anderem) */
export async function teilUploadStand(ich: AktuellerNutzer, id: string) {
  const u = await lesen(id);
  if (!u || u.userId !== ich.id) return null;
  return { offset: await laenge(id), groesse: u.groesse };
}

/**
 * Einen Teil anhängen. Stimmt offset nicht mit dem Stand überein (z. B. Teil doppelt geschickt), passiert nichts und der
 * Stand wird zurückgemeldet. Ist danach alles da, wird geprüft und gespeichert. zwecke: was diese Route annimmt.
 */
export async function teilAnhaengen(ich: AktuellerNutzer, id: string, offset: number, koerper: ReadableStream<Uint8Array>, zwecke: Zweck[]) {
  const u = await lesen(id);
  if (!u || u.userId !== ich.id || !zwecke.includes(zweckVon(u))) throw new UploadFehler(404, "Diesen Upload gibt es nicht (mehr). Bitte neu starten.");
  const jetzt = await laenge(id);
  if (offset !== jetzt) return { offset: jetzt, fertig: false as const };
  let neu: number;
  try {
    neu = await aufPlatte(koerper, datei(id, "bin"), Math.min(TEIL_MAX, u.groesse - jetzt), { zuGross: "Der Teil ist zu groß.", anhaengen: true });
  } catch (e) {
    // abgebrochener Teil: aufPlatte ist schon auf den letzten vollständigen Stand zurück (der Teil kommt nochmal)
    if (e instanceof UploadFehler && e.status !== 400) throw e;
    return { offset: jetzt, fertig: false as const };
  }
  const stand = jetzt + neu;
  // erster Teil da: Anfang prüfen, damit eine falsche Datei nicht erst ganz hochgeladen wird
  if (jetzt === 0 && stand >= Math.min(KOPF_BYTES, u.groesse) && !(await dateiInhaltPasst(endung(u.dateiname), datei(id, "bin")).catch(() => false))) {
    await teilUploadLoeschen(id);
    throw new UploadFehler(415, `„${u.dateiname}“: ${FALSCHER_INHALT}`);
  }
  if (stand < u.groesse) return { offset: stand, fertig: false as const };
  try {
    return { offset: stand, fertig: true as const, ...(await uebernehmen(ich, u)) };
  } finally {
    await teilUploadLoeschen(id);
  }
}

/** Alle Teile da: als Material, Mitschrift oder Abgabe übernehmen (mit denselben Prüfungen wie am Stück) */
async function uebernehmen(ich: AktuellerNutzer, u: TeilUpload): Promise<TeilFertig> {
  const bin = datei(u.id, "bin");
  const zweck = zweckVon(u);
  if (zweck === "mitschrift") {
    const angaben = await mitschriftAngabenPruefen(ich, u.dateiname, u.mitschrift ?? { fuer: "", kurs: "", notiz: "" });
    return { zweck, mitschriftId: await mitschriftAusDatei(ich, u.dateiname, angaben, bin, u.groesse), dateiname: u.dateiname, angaben };
  }
  if (zweck === "abgabe") {
    const p = await abgabeDateiPruefen(ich, u.blattId ?? null, u.dateiname);
    return { zweck, abgabeId: await abgabeDateiAusDatei(ich, p.blattId, u.dateiname, bin, u.groesse), dateiname: u.dateiname };
  }
  const materialId = await materialHochladen(ich, Readable.toWeb(createReadStream(bin)) as ReadableStream<Uint8Array>, {
    dateiname: u.dateiname,
    titel: u.titel,
    themaId: u.themaId,
    urheberrecht: u.urheberrecht,
    laenge: u.groesse,
  });
  return { zweck, materialId, dateiname: u.dateiname, themaId: u.themaId };
}

export async function teilUploadLoeschen(id: string) {
  if (!gueltigeId(id)) return;
  await fs.rm(datei(id, "bin"), { force: true });
  await fs.rm(datei(id, "json"), { force: true });
}

/** Aufräumen (stündlich): angefangene Uploads älter als 24 Stunden, liegen gebliebene Uploads am Stück (neu-…) */
export async function teilUploadsAufraeumen() {
  const namen = await fs.readdir(ORDNER).catch(() => [] as string[]);
  for (const n of namen) {
    if (n.startsWith("neu-")) {
      const info = await fs.stat(path.join(/*turbopackIgnore: true*/ ORDNER, n)).catch(() => null);
      if (info && Date.now() - info.mtimeMs > MAX_ALTER_MS) await fs.rm(path.join(/*turbopackIgnore: true*/ ORDNER, n), { force: true });
      continue;
    }
    if (!n.endsWith(".json")) continue;
    const u = await lesen(n.slice(0, -5));
    if (!u || Date.now() - u.erstellt > MAX_ALTER_MS) await teilUploadLoeschen(n.slice(0, -5));
  }
}
