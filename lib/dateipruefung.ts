import "server-only";
import fs from "node:fs/promises";

/**
 * Prüft den INHALT einer hochgeladenen Datei, nicht nur ihre Endung: Die ersten Bytes jeder Dateiart haben eine feste
 * Signatur („Magic Bytes“). Eine umbenannte Datei (z. B. eine HTML-Seite oder ein Programm als „bild.jpg“) wird so
 * abgelehnt, bevor sie gespeichert bleibt.
 *
 * Für jede Endung, die irgendwo hochgeladen werden darf, steht hier, womit die Datei beginnen muss.
 */

type Pruefer = (k: Buffer) => boolean;

const beginnt = (bytes: number[], ab = 0): Pruefer => (k) => k.length >= ab + bytes.length && bytes.every((b, i) => k[ab + i] === b);
const ascii = (text: string, ab = 0): Pruefer => beginnt([...Buffer.from(text, "latin1")], ab);
const eines = (...p: Pruefer[]): Pruefer => (k) => p.some((f) => f(k));

// PDF: „%PDF“ muss laut Norm in den ersten 1024 Bytes stehen (meist ganz am Anfang)
const PDF: Pruefer = (k) => k.subarray(0, 1024).includes("%PDF", 0, "latin1");
const JPEG = beginnt([0xff, 0xd8, 0xff]);
const PNG = beginnt([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const GIF = eines(ascii("GIF87a"), ascii("GIF89a"));
const WEBP: Pruefer = (k) => ascii("RIFF")(k) && ascii("WEBP", 8)(k);
/** ISO-Medienformat (MP4, MOV, M4A, HEIC): ab Byte 4 steht „ftyp“, danach die Marke. */
const ftyp = (marken: string[]): Pruefer => (k) => ascii("ftyp", 4)(k) && marken.includes(k.subarray(8, 12).toString("latin1"));
const HEIC = ftyp(["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1", "heif"]);
const MP4 = ftyp(["isom", "iso2", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "dash", "M4V ", "M4VP", "mmp4", "f4v ", "3gp4", "3gp5", "3g2a", "qt  "]);
const MOV: Pruefer = eines(ftyp(["qt  "]), ascii("moov", 4), ascii("mdat", 4), ascii("wide", 4), ascii("free", 4));
const M4A = ftyp(["M4A ", "M4B ", "mp42", "isom"]);
const WEBM = beginnt([0x1a, 0x45, 0xdf, 0xa3]);
const MP3: Pruefer = eines(ascii("ID3"), (k) => k.length >= 2 && k[0] === 0xff && (k[1] & 0xe0) === 0xe0);
/** ZIP-Container: DOCX, PPTX, XLSX, ODT, GoodNotes */
const ZIP = beginnt([0x50, 0x4b, 0x03, 0x04]);
/** altes Office-Format (DOC): OLE-Container */
const OLE = beginnt([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
/** Text: gültiges UTF-8 ohne Null-Bytes (keine versteckte Binärdatei) */
const TEXT: Pruefer = (k) => {
  if (k.includes(0)) return false;
  // am Ende kann ein Zeichen abgeschnitten sein (nur der Anfang wird gelesen): bis zu 3 Bytes nicht mitprüfen
  for (let cut = 0; cut <= 3; cut++) {
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(k.subarray(0, k.length - cut));
      return true;
    } catch {}
  }
  return false;
};

/**
 * Code-Dateien (Informatik an HTL/HAK): reiner Text, wie .txt geprüft (UTF-8, keine Null-Bytes). Sie werden nur als
 * Text gelesen (Material für die KI), nie ausgeführt und nie als HTML/Skript ausgeliefert (app/api/material/[id]:
 * text/plain, nosniff, Download). Sprache je Endung für den Markdown-Zaun (lib/material.ts textAuslesen).
 * .html, .xml und .js bleiben bewusst gesperrt: Browser könnten sie als Seite oder Skript deuten (Tests p31, p66).
 */
export const CODE_ENDUNGEN: Record<string, string> = {
  py: "python",
  ts: "typescript",
  java: "java",
  cs: "csharp",
  c: "c",
  cpp: "cpp",
  h: "c",
  sql: "sql",
  css: "css",
  json: "json",
};

const SIGNATUREN: Record<string, Pruefer> = {
  pdf: PDF,
  jpg: JPEG,
  jpeg: JPEG,
  png: PNG,
  gif: GIF,
  webp: WEBP,
  heic: HEIC,
  heif: HEIC,
  mp4: MP4,
  m4v: MP4,
  mov: eines(MOV, MP4),
  m4a: M4A,
  webm: WEBM,
  mp3: MP3,
  docx: ZIP,
  pptx: ZIP,
  xlsx: ZIP,
  odt: ZIP,
  goodnotes: ZIP,
  doc: OLE,
  txt: TEXT,
  md: TEXT,
  csv: TEXT,
  ...Object.fromEntries(Object.keys(CODE_ENDUNGEN).map((e) => [e, TEXT])),
};

/** So viele Bytes vom Anfang reichen für jede Prüfung. */
export const KOPF_BYTES = 4096;

/** Passt der Anfang der Datei zur Endung? Unbekannte Endung → nein. */
export function inhaltPasst(endung: string, kopf: Buffer | Uint8Array): boolean {
  const p = SIGNATUREN[endung.toLowerCase()];
  return !!p && p(Buffer.from(kopf.buffer, kopf.byteOffset, Math.min(kopf.byteLength, KOPF_BYTES)));
}

/** Für bereits gespeicherte Dateien (Material wird gestreamt): Anfang von der Platte lesen und prüfen. */
export async function dateiInhaltPasst(endung: string, pfad: string): Promise<boolean> {
  const h = await fs.open(pfad, "r");
  try {
    const b = Buffer.alloc(KOPF_BYTES);
    const { bytesRead } = await h.read(b, 0, KOPF_BYTES, 0);
    return inhaltPasst(endung, b.subarray(0, bytesRead));
  } finally {
    await h.close();
  }
}

/** Für File-Objekte aus Formularen (Abgaben, Mitschriften, Schularbeitsplan). */
export async function fileInhaltPasst(endung: string, datei: Blob): Promise<boolean> {
  return inhaltPasst(endung, Buffer.from(await datei.slice(0, KOPF_BYTES).arrayBuffer()));
}

export const FALSCHER_INHALT = "Der Inhalt passt nicht zur Dateiendung. Bitte die Originaldatei hochladen (nicht umbenennen).";
