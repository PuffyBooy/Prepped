import "server-only";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { NutzerFehler } from "@/lib/fehler";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { nutzerLesen, type AktuellerNutzer } from "@/lib/session";
import { bremse, ipAusHeadern, zuVieleAnfragen } from "@/lib/versuchsbremse";

/**
 * Gemeinsames für Uploads, die als roher Inhalt kommen (Material, Mitschriften, Abgaben, Teile): Der Körper wird direkt
 * auf die Platte gestreamt und dabei gezählt – nie ganz in den Speicher gelesen. Diese Adressen sind in proxy.ts
 * ausgenommen (der Proxy würde den Upload sonst puffern); was der Proxy sonst für /api/ tut, macht hier vorpruefen().
 */

/** Halbe Uploads (Teile) und Dateien, die gerade ankommen – nach 24 Stunden weggeräumt (lib/teil-upload.ts) */
export const TEILE_ORDNER = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".teile");

/** Pfad für eine Datei, die gerade am Stück ankommt (wird nach der Prüfung an ihren Platz verschoben) */
export async function neueDatei() {
  await fs.mkdir(TEILE_ORDNER, { recursive: true });
  return path.join(/*turbopackIgnore: true*/ TEILE_ORDNER, `neu-${randomUUID()}.bin`);
}

export class UploadFehler extends NutzerFehler {
  constructor(
    public status: number,
    text: string,
  ) {
    super(text);
  }
}

export const BESCHAEFTIGT = "Der Server ist gerade beschäftigt. Bitte in einer Minute nochmal versuchen – es geht dann an derselben Stelle weiter.";

/** Höchstens so viele Uploads gleichzeitig auf die Platte (1 CPU, langsame Platte) – sonst „beschäftigt“ (503) */
const GLEICHZEITIG = 8;
const zaehler = globalThis as unknown as { __preppedUploads?: number };

export const zuGrossText = (mb: number) => `Die Datei ist zu groß (höchstens ${mb} MB).`;

/** Antwort als JSON; spaeter = der Client soll es gleich nochmal versuchen */
export const uploadAntwort = (status: number, x: Record<string, unknown>) => Response.json({ ...x, spaeter: status === 503 || undefined }, { status });

/**
 * Was proxy.ts für /api/ sonst macht, hier für die ausgenommenen Upload-Adressen: Bremse pro IP, Anmeldung,
 * Demo und „Als Nutzer ansehen“ (nur lesen) sperren.
 */
export async function vorpruefen(anfrage: Request): Promise<{ ich: AktuellerNutzer; fehler?: undefined } | { ich?: undefined; fehler: Response }> {
  const warten = bremse("api", ipAusHeadern(anfrage.headers));
  if (warten) return { fehler: zuVieleAnfragen(warten) };
  const ich = await nutzerLesen();
  if (!ich) return { fehler: uploadAntwort(401, { ok: false, text: "Bitte melde dich an." }) };
  if (ich.demo) return { fehler: uploadAntwort(403, { ok: false, text: "In der Demo geht das nicht – an eurer Schule schon." }) };
  if (ich.ansichtVon) return { fehler: uploadAntwort(403, { ok: false, text: "Nur ansehen: Ändern geht hier nicht." }) };
  return { ich };
}

/** UploadFehler → seine Meldung; alles andere → allgemeine Meldung (Details nur im Log) */
export function fehlerAntwort(e: unknown, wo: string, extra: Record<string, unknown> = {}) {
  if (e instanceof UploadFehler) return uploadAntwort(e.status, { ok: false, text: e.message, ...extra });
  console.error(`[${wo}]`, e);
  return uploadAntwort(500, { ok: false, text: "Speichern hat nicht geklappt. Bitte später nochmal versuchen.", ...extra });
}

/**
 * Körper auf die Platte schreiben (Datei ziel, neu oder mit anhaengen am Ende), höchstens max Bytes.
 * Zu groß oder abgebrochen → Fehler, und was dieser Aufruf geschrieben hat, ist wieder weg. Liefert die Zahl der Bytes.
 */
export async function aufPlatte(
  koerper: ReadableStream<Uint8Array>,
  ziel: string,
  max: number,
  o: { zuGross: string; anhaengen?: boolean; jedesStueck?: (stueck: Buffer) => void },
): Promise<number> {
  if ((zaehler.__preppedUploads ?? 0) >= GLEICHZEITIG) throw new UploadFehler(503, BESCHAEFTIGT);
  zaehler.__preppedUploads = (zaehler.__preppedUploads ?? 0) + 1;
  const vorher = o.anhaengen ? ((await fs.stat(ziel).catch(() => null))?.size ?? 0) : 0;
  let n = 0;
  const grenze = new Transform({
    transform(stueck: Buffer, _enc, weiter) {
      n += stueck.length;
      if (n > max) return weiter(new UploadFehler(413, o.zuGross));
      o.jedesStueck?.(stueck);
      weiter(null, stueck);
    },
  });
  try {
    await pipeline(Readable.fromWeb(koerper as import("node:stream/web").ReadableStream), grenze, createWriteStream(ziel, { flags: o.anhaengen ? "a" : "w", mode: 0o600 }));
    return n;
  } catch (e) {
    if (o.anhaengen) await fs.truncate(ziel, vorher).catch(() => {});
    else await fs.rm(ziel, { force: true });
    if (e instanceof UploadFehler) throw e;
    throw new UploadFehler(400, "Der Upload wurde abgebrochen. Bitte nochmal versuchen.");
  } finally {
    zaehler.__preppedUploads = Math.max(0, (zaehler.__preppedUploads ?? 1) - 1);
  }
}

/** Fertige Datei an ihren Platz (aus dem Teile-Ordner); über Dateisystem-Grenzen hinweg kopieren */
export async function verschieben(quelle: string, ziel: string) {
  try {
    await fs.rename(quelle, ziel);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EXDEV") throw e;
    await fs.copyFile(quelle, ziel);
    await fs.rm(quelle, { force: true });
  }
}

/** Dateiname aus der Adresse prüfen: 1–255 Zeichen, ohne Pfad und Steuerzeichen */
export function nameGueltig(name: string) {
  return !!name && name.length <= 255 && !/[\/\\\u0000-\u001F\u007F]/.test(name);
}
