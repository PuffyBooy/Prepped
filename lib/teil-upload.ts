import "server-only";
import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { MATERIAL_TYPEN, materialHochladen, UploadFehler } from "@/lib/material";
import { maxDateiMb, maxVideoMb } from "@/lib/material-einstellungen";
import { endung, UPLOAD_ORDNER } from "@/lib/mitschriften";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Hochladen in Teilen, das nach einem Abbruch weitermacht (große Videos im Schul-WLAN):
 *   1. anlegen  → Upload-Nummer (gibt es für dieselbe Datei derselben Person schon einen, geht es dort weiter)
 *   2. Teile    → jeweils an die bisherige Länge anhängen (passt die Stelle nicht, sagt der Server, wo er steht)
 *   3. fertig   → die ganze Datei läuft durch dieselbe Prüfung wie ein normaler Upload (materialHochladen:
 *                 Dateiart, Größe, Inhalt) und wird erst dann Material.
 * Halbe Uploads liegen in uploads/.teile und werden nach 24 Stunden weggeräumt (lib/aufraeumen.ts).
 */

const ORDNER = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".teile");
export const TEIL_MAX = 16 * 1024 * 1024;
const MAX_ALTER_MS = 24 * 3600_000;

export type TeilUpload = {
  id: string;
  userId: string;
  schluessel: string;
  groesse: number;
  dateiname: string;
  titel: string;
  themaId: string | null;
  urheberrecht: boolean;
  erstellt: number;
};

const datei = (id: string, art: "json" | "bin") => path.join(/*turbopackIgnore: true*/ ORDNER, `${id}.${art}`);
const gueltigeId = (id: string) => /^[0-9a-f-]{36}$/.test(id);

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

/** Anlegen – oder einen angefangenen Upload derselben Datei (gleicher Schlüssel und Größe) derselben Person fortsetzen */
export async function teilUploadAnlegen(ich: AktuellerNutzer, d: Omit<TeilUpload, "id" | "userId" | "erstellt">) {
  const info = MATERIAL_TYPEN[endung(d.dateiname)];
  if (!info) throw new UploadFehler(415, "Dieser Dateityp geht nicht.");
  const max = (info.art === "video" ? await maxVideoMb() : await maxDateiMb()) * 1024 * 1024;
  if (!Number.isSafeInteger(d.groesse) || d.groesse <= 0) throw new UploadFehler(400, "Die Datei ist leer.");
  if (d.groesse > max) throw new UploadFehler(413, `Die Datei ist zu groß (höchstens ${Math.round(max / 1048576)} MB).`);
  await fs.mkdir(ORDNER, { recursive: true });
  for (const n of await fs.readdir(ORDNER)) {
    if (!n.endsWith(".json")) continue;
    const u = await lesen(n.slice(0, -5));
    if (u && u.userId === ich.id && u.schluessel === d.schluessel && u.groesse === d.groesse && Date.now() - u.erstellt < MAX_ALTER_MS) {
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
 * Stand wird zurückgemeldet. Ist danach alles da, wird geprüft und gespeichert → Material-ID.
 */
export async function teilAnhaengen(ich: AktuellerNutzer, id: string, offset: number, koerper: ReadableStream<Uint8Array>) {
  const u = await lesen(id);
  if (!u || u.userId !== ich.id) throw new UploadFehler(404, "Diesen Upload gibt es nicht (mehr). Bitte neu starten.");
  const jetzt = await laenge(id);
  if (offset !== jetzt) return { offset: jetzt, fertig: false as const };
  let neu = 0;
  const grenze = new Transform({
    transform(stueck: Buffer, _enc, weiter) {
      neu += stueck.length;
      if (neu > TEIL_MAX || jetzt + neu > u.groesse) weiter(new UploadFehler(413, "Der Teil ist zu groß."));
      else weiter(null, stueck);
    },
  });
  try {
    await pipeline(Readable.fromWeb(koerper as import("node:stream/web").ReadableStream), grenze, createWriteStream(datei(id, "bin"), { flags: "a" }));
  } catch (e) {
    // abgebrochener Teil: auf den letzten vollständigen Stand zurück (der Teil kommt nochmal)
    await fs.truncate(datei(id, "bin"), jetzt).catch(() => {});
    if (e instanceof UploadFehler) throw e;
    return { offset: jetzt, fertig: false as const };
  }
  const stand = jetzt + neu;
  if (stand < u.groesse) return { offset: stand, fertig: false as const };
  try {
    const materialId = await materialHochladen(ich, Readable.toWeb(createReadStream(datei(id, "bin"))) as ReadableStream<Uint8Array>, {
      dateiname: u.dateiname,
      titel: u.titel,
      themaId: u.themaId,
      urheberrecht: u.urheberrecht,
      laenge: u.groesse,
    });
    return { offset: stand, fertig: true as const, materialId, dateiname: u.dateiname, themaId: u.themaId };
  } finally {
    await teilUploadLoeschen(id);
  }
}

export async function teilUploadLoeschen(id: string) {
  if (!gueltigeId(id)) return;
  await fs.rm(datei(id, "bin"), { force: true });
  await fs.rm(datei(id, "json"), { force: true });
}

/** Aufräumen (stündlich): angefangene Uploads älter als 24 Stunden */
export async function teilUploadsAufraeumen() {
  const namen = await fs.readdir(ORDNER).catch(() => [] as string[]);
  for (const n of namen) {
    if (!n.endsWith(".json")) continue;
    const u = await lesen(n.slice(0, -5));
    if (!u || Date.now() - u.erstellt > MAX_ALTER_MS) await teilUploadLoeschen(n.slice(0, -5));
  }
}
