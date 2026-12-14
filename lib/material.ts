import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { and, desc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material, user } from "@/lib/db/schema";
import { bereichLesen } from "@/lib/inhalte";
import { endung, sichererName, UPLOAD_ORDNER } from "@/lib/mitschriften";
import type { AktuellerNutzer } from "@/lib/session";
import { seitenMitMaterial } from "@/lib/stoff";
import { inhaltOptionen } from "@/lib/zugang";
import { CODE_ENDUNGEN, dateiInhaltPasst, FALSCHER_INHALT } from "@/lib/dateipruefung";
import { UploadFehler } from "@/lib/hochladen";
import { maxDateiMb, maxVideoMb } from "@/lib/material-einstellungen";
import { transkriptStand } from "@/lib/zeitmarken";
import { auszugStand, brauchtAuszug } from "@/lib/pdf-grenzen";
import { videoLinkLesen } from "@/lib/bloecke";

/**
 * Material der Lehrkräfte: Dateien (PDF, Fotos, Word, PowerPoint, GoodNotes, Text), Videos und Video-Links.
 * Liegt im Upload-Ordner unter material/. Schüler bekommen eine Datei nur, wenn sie auf einer Seite verwendet
 * wird, die sie sehen dürfen.
 */

export const MATERIAL_ORDNER = path.join(UPLOAD_ORDNER, "material");
/** Grenzen im Admin-Panel (lib/material-einstellungen.ts): Videos maxVideoMb, andere Dateien maxDateiMb(rolle) */
export { maxDateiMb, maxVideoMb };

export const MATERIAL_TYPEN: Record<string, { typ: string; art: "datei" | "video"; bild?: boolean; ki?: "pdf" | "bild" | "text" | "goodnotes" }> = {
  pdf: { typ: "application/pdf", art: "datei", ki: "pdf" },
  jpg: { typ: "image/jpeg", art: "datei", bild: true, ki: "bild" },
  jpeg: { typ: "image/jpeg", art: "datei", bild: true, ki: "bild" },
  png: { typ: "image/png", art: "datei", bild: true, ki: "bild" },
  webp: { typ: "image/webp", art: "datei", bild: true, ki: "bild" },
  gif: { typ: "image/gif", art: "datei", bild: true, ki: "bild" },
  heic: { typ: "image/heic", art: "datei", ki: "bild" }, // iPhone-Fotos: für die KI zu JPEG (lib/heic.ts)
  heif: { typ: "image/heif", art: "datei", ki: "bild" },
  docx: { typ: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", art: "datei", ki: "text" },
  doc: { typ: "application/msword", art: "datei" },
  odt: { typ: "application/vnd.oasis.opendocument.text", art: "datei", ki: "text" },
  pptx: { typ: "application/vnd.openxmlformats-officedocument.presentationml.presentation", art: "datei", ki: "text" },
  xlsx: { typ: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", art: "datei" },
  goodnotes: { typ: "application/octet-stream", art: "datei", ki: "goodnotes" },
  txt: { typ: "text/plain; charset=utf-8", art: "datei", ki: "text" },
  md: { typ: "text/plain; charset=utf-8", art: "datei", ki: "text" },
  // Code-Dateien: immer als Text (text/plain), nie ausgeführt oder als HTML ausgeliefert (lib/dateipruefung.ts CODE_ENDUNGEN)
  ...Object.fromEntries(Object.keys(CODE_ENDUNGEN).map((e) => [e, { typ: "text/plain; charset=utf-8", art: "datei" as const, ki: "text" as const }])),
  mp4: { typ: "video/mp4", art: "video" },
  m4v: { typ: "video/mp4", art: "video" },
  webm: { typ: "video/webm", art: "video" },
  mov: { typ: "video/quicktime", art: "video" },
  mp3: { typ: "audio/mpeg", art: "datei" },
  m4a: { typ: "audio/mp4", art: "datei" },
};
export const MATERIAL_TYPEN_TEXT = "PDF, Fotos, Word, PowerPoint, GoodNotes, Text, Code (Python, Java, C#, JavaScript, SQL …), Videos (MP4, MOV, WebM)";
export const MATERIAL_ACCEPT = Object.keys(MATERIAL_TYPEN)
  .map((e) => "." + e)
  .join(",");

export type MaterialZeile = typeof material.$inferSelect;

export function materialPfad(m: { datei: string }) {
  return path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, path.basename(m.datei));
}

export { UploadFehler };

/**
 * Speichert einen Upload direkt aus dem Datenstrom (auch große Videos, ohne alles in den Speicher zu laden).
 * Wird es zu groß, bricht der Upload ab und die halbe Datei wird gelöscht.
 */
export async function materialHochladen(
  ich: AktuellerNutzer,
  koerper: ReadableStream<Uint8Array>,
  d: { dateiname: string; titel: string; themaId: string | null; urheberrecht: boolean; laenge?: number },
) {
  const ext = endung(d.dateiname);
  const info = MATERIAL_TYPEN[ext];
  if (!info) throw new UploadFehler(415, `Dieser Dateityp geht nicht. Erlaubt: ${MATERIAL_TYPEN_TEXT}.`);
  if (!d.urheberrecht) throw new UploadFehler(400, "Bitte bestätige, dass du das Material verwenden darfst.");
  const maxMb = info.art === "video" ? await maxVideoMb() : await maxDateiMb(ich.rolle);
  const max = maxMb * 1024 * 1024;
  const zuGross =
    info.art === "video"
      ? `Das Video ist zu groß (höchstens ${maxMb} MB). Die Grenze stellt der Admin unter Admin → System → Material & Videos ein.`
      : `Die Datei ist zu groß (höchstens ${maxMb} MB). Die Grenze stellt der Admin unter Admin → System → Material & Videos ein.`;
  // zu groß laut Content-Length: gleich ablehnen, ohne erst alles zu empfangen
  if (d.laenge && d.laenge > max) throw new UploadFehler(413, zuGross);
  const intern = `${randomUUID()}.${ext}`;
  await fs.mkdir(MATERIAL_ORDNER, { recursive: true });
  const ziel = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern);
  let groesse = 0;
  // Fingerabdruck gleich beim Empfangen mitrechnen (gleiche Datei schon da? → wiederverwenden)
  const hash = createHash("sha256");
  const zaehler = new Transform({
    transform(stueck: Buffer, _enc, weiter) {
      groesse += stueck.length;
      hash.update(stueck);
      if (groesse > max) weiter(new UploadFehler(413, zuGross));
      else weiter(null, stueck);
    },
  });
  try {
    await pipeline(Readable.fromWeb(koerper as import("node:stream/web").ReadableStream), zaehler, createWriteStream(ziel, { mode: 0o600 }));
  } catch (e) {
    await fs.rm(ziel, { force: true });
    if (e instanceof UploadFehler) throw e;
    throw new UploadFehler(400, "Der Upload wurde abgebrochen.");
  }
  if (groesse === 0) {
    await fs.rm(ziel, { force: true });
    throw new UploadFehler(400, "Die Datei ist leer.");
  }
  // Inhalt prüfen, nicht nur die Endung (lib/dateipruefung.ts) – passt er nicht, wird die Datei sofort gelöscht
  if (!(await dateiInhaltPasst(ext, ziel).catch(() => false))) {
    await fs.rm(ziel, { force: true });
    throw new UploadFehler(415, FALSCHER_INHALT);
  }
  const sha256 = hash.digest("hex");
  const name = sichererName(d.dateiname);
  const titel = d.titel.trim().slice(0, 200) || name.replace(/\.[^.]+$/, "");
  // Gleiche Datei schon vorhanden (z. B. dasselbe Video in zwei Themen)? Dann nur einen Eintrag dazu, keine zweite Kopie –
  // samt dem, was daraus schon gemacht wurde (verkleinert, Transkript, Text, Aufbereitung für die KI).
  const gleich = await gleicheDatei(sha256);
  if (gleich) {
    await fs.rm(ziel, { force: true });
    return eintragAufDatei(gleich, { besitzerId: ich.id, themaId: d.themaId, titel, dateiname: name });
  }
  const text = info.ki === "text" ? await textAuslesen(ziel, ext).catch(() => null) : null;
  try {
    const [neu] = await db
      .insert(material)
      .values({
        besitzerId: ich.id,
        themaId: d.themaId,
        art: info.art,
        titel,
        dateiname: name,
        datei: intern,
        typ: info.typ,
        groesse,
        text,
        sha256,
        urheberrechtBestaetigt: true,
      })
      .returning({ id: material.id });
    return neu.id;
  } catch (e) {
    await fs.rm(ziel, { force: true });
    throw e;
  }
}

/** Fingerabdruck einer Datei (gestreamt, auch für große Videos) */
export async function dateiFingerabdruck(pfad: string) {
  const h = createHash("sha256");
  await pipeline(createReadStream(pfad), h);
  return h.digest("hex");
}

/** Ein Eintrag mit diesem Fingerabdruck, dessen Datei noch da ist */
async function gleicheDatei(sha256: string) {
  const kandidaten = await db.select().from(material).where(and(eq(material.sha256, sha256), ne(material.datei, ""))).orderBy(material.id).limit(5);
  for (const k of kandidaten) if (await fs.stat(materialPfad(k)).catch(() => null)) return k;
  return null;
}

/** Name passend zur gemeinsamen Datei: wurde sie verkleinert und hat jetzt eine andere Endung (.mov → .mp4), diese nehmen */
function nameZurDatei(dateiname: string, datei: string) {
  const e = endung(datei);
  return endung(dateiname) === e ? dateiname : `${dateiname.replace(/\.[^.]+$/, "")}.${e}`;
}

/**
 * Neuer Eintrag, der sich die Datei mit einem vorhandenen teilt (Fingerabdruck gleich) – mit allem, was daraus schon
 * entstanden ist. Ein Transkript oder eine Aufbereitung, die noch läuft, wird nicht übernommen (der neue Eintrag
 * startet sie bei Bedarf selbst).
 */
async function eintragAufDatei(q: MaterialZeile, d: { besitzerId: string; themaId: string | null; titel: string; dateiname: string; herkunftMitschriftId?: number | null }) {
  const tr = q.transkriptStatus === "fertig";
  const az = q.auszugStatus === "fertig";
  const vk = q.verkleinernStatus === "fertig" || q.verkleinernStatus === "unnoetig";
  const [neu] = await db
    .insert(material)
    .values({
      besitzerId: d.besitzerId,
      themaId: d.themaId,
      art: q.art,
      titel: d.titel.slice(0, 200),
      dateiname: nameZurDatei(d.dateiname, q.datei),
      datei: q.datei,
      typ: q.typ,
      groesse: q.groesse,
      text: q.text,
      sha256: q.sha256,
      urheberrechtBestaetigt: true,
      herkunftMitschriftId: d.herkunftMitschriftId ?? null,
      dauerSek: q.dauerSek,
      seiten: q.seiten,
      ...(tr ? { transkript: q.transkript, transkriptStatus: "fertig", transkriptQuelle: q.transkriptQuelle, transkriptAm: q.transkriptAm } : {}),
      ...(az ? { auszug: q.auszug, auszugStatus: "fertig", auszugAm: q.auszugAm } : {}),
      ...(vk ? { verkleinernStatus: q.verkleinernStatus, verkleinernVorher: q.verkleinernVorher } : {}),
    })
    .returning({ id: material.id });
  return neu.id;
}

/** Wie viele Einträge nutzen diese Datei? */
async function nutzerDerDatei(datei: string) {
  const [z] = await db.select({ n: sql<number>`count(*)::int` }).from(material).where(eq(material.datei, datei));
  return z?.n ?? 0;
}

/** Datei löschen, wenn kein Eintrag sie mehr nutzt */
export async function dateiLoeschenWennFrei(datei: string) {
  if (!datei || (await nutzerDerDatei(datei)) > 0) return false;
  await fs.rm(materialPfad({ datei }), { force: true });
  return true;
}

/**
 * Material in ein weiteres Thema übernehmen: ein neuer Eintrag (eigener Titel, eigenes Thema), der sich die Datei teilt –
 * braucht keinen zusätzlichen Platz. Links werden einfach kopiert.
 */
export async function materialUebernehmen(ich: AktuellerNutzer, q: MaterialZeile, themaId: string) {
  if (q.art === "link") {
    const [neu] = await db
      .insert(material)
      .values({ besitzerId: ich.id, themaId, art: "link", titel: q.titel, url: q.url, urheberrechtBestaetigt: true, transkript: q.transkript, transkriptStatus: q.transkriptStatus === "fertig" ? "fertig" : "", transkriptQuelle: q.transkriptQuelle, transkriptAm: q.transkriptAm, dauerSek: q.dauerSek })
      .returning({ id: material.id });
    return neu.id;
  }
  const id = await eintragAufDatei(q, { besitzerId: ich.id, themaId, titel: q.titel, dateiname: q.dateiname, herkunftMitschriftId: q.herkunftMitschriftId });
  // Mitschrift-Markierung gehört zum Inhalt, nicht zum Thema
  if (q.mitschrift) await db.update(material).set({ mitschrift: true, mitschriftDatum: q.mitschriftDatum }).where(eq(material.id, id));
  return id;
}

/* ------------------------------ Doppelte Dateien ------------------------------ */

/** Einschränkung auf das, was diese Person verwalten darf (Admin: alles) */
const verwaltbar = (ich: AktuellerNutzer) => (ich.rolle === "admin" ? undefined : eq(material.besitzerId, ich.id));

/**
 * Gruppen gleicher Dateien (gleicher Fingerabdruck), die noch als getrennte Dateien gespeichert sind.
 * „sparen“ = was das Zusammenlegen frei macht (alle Kopien außer der kleinsten).
 */
export async function doppelteDateien(ich: AktuellerNutzer) {
  const zeilen = await db
    .select({ id: material.id, titel: material.titel, datei: material.datei, groesse: material.groesse, sha256: material.sha256, themaId: material.themaId })
    .from(material)
    .where(and(isNotNull(material.sha256), ne(material.datei, ""), verwaltbar(ich)))
    .orderBy(material.id);
  const gruppen = new Map<string, typeof zeilen>();
  for (const z of zeilen) gruppen.set(z.sha256!, [...(gruppen.get(z.sha256!) ?? []), z]);
  return [...gruppen.entries()]
    .map(([sha256, eintraege]) => {
      const dateien = new Map(eintraege.map((e) => [e.datei, e.groesse]));
      const groessen = [...dateien.values()].sort((a, b) => a - b);
      return { sha256, eintraege, dateien: dateien.size, sparen: groessen.slice(1).reduce((a, b) => a + b, 0) };
    })
    .filter((g) => g.dateien > 1)
    .sort((a, b) => b.sparen - a.sparen);
}

/**
 * Gleiche Dateien zusammenlegen: alle Einträge zeigen danach auf eine Datei (die kleinste, z. B. die schon verkleinerte),
 * die anderen Dateien werden gelöscht, sobald sie niemand mehr nutzt. Titel, Themen und Seiten bleiben, wie sie sind.
 * Gibt die frei gewordenen Bytes zurück.
 */
export async function doppelteZusammenlegen(ich: AktuellerNutzer, sha256: string) {
  const eintraege = await db
    .select()
    .from(material)
    .where(and(eq(material.sha256, sha256), ne(material.datei, ""), verwaltbar(ich)));
  const vorhanden = [];
  for (const e of eintraege) {
    const info = await fs.stat(materialPfad(e)).catch(() => null);
    if (info) vorhanden.push({ e, groesse: info.size });
  }
  if (vorhanden.length < 2) return 0;
  vorhanden.sort((a, b) => a.groesse - b.groesse || a.e.id - b.e.id);
  const behalten = vorhanden[0].e;
  const alte = [...new Set(eintraege.map((e) => e.datei))].filter((d) => d !== behalten.datei);
  const vk = behalten.verkleinernStatus === "fertig" || behalten.verkleinernStatus === "unnoetig";
  for (const e of eintraege) {
    if (e.datei === behalten.datei) continue;
    await db
      .update(material)
      .set({
        datei: behalten.datei,
        dateiname: nameZurDatei(e.dateiname, behalten.datei),
        typ: behalten.typ,
        groesse: behalten.groesse,
        ...(vk ? { verkleinernStatus: behalten.verkleinernStatus, verkleinernVorher: behalten.verkleinernVorher ?? e.verkleinernVorher } : {}),
      })
      .where(eq(material.id, e.id));
  }
  let frei = 0;
  for (const d of alte) {
    const g = vorhanden.find((v) => v.e.datei === d)?.groesse ?? 0;
    if (await dateiLoeschenWennFrei(d)) frei += g;
  }
  return frei;
}

/** Fingerabdrücke für ältere Einträge nachrechnen (stündlich, höchstens ein paar GB pro Lauf) */
export async function fingerabdrueckeNachrechnen(maxBytes = 5 * 1024 ** 3) {
  const offen = await db
    .selectDistinct({ datei: material.datei })
    .from(material)
    .where(and(isNull(material.sha256), ne(material.datei, "")))
    .limit(500);
  let gelesen = 0;
  let n = 0;
  for (const { datei } of offen) {
    if (gelesen >= maxBytes) break;
    const pfad = materialPfad({ datei });
    const info = await fs.stat(pfad).catch(() => null);
    if (!info) continue;
    // Verkleinerte Dateien: der Fingerabdruck des Originals ist nicht mehr zu bekommen – dann der jetzigen Datei
    const sha256 = await dateiFingerabdruck(pfad).catch(() => null);
    if (!sha256) continue;
    gelesen += info.size;
    await db.update(material).set({ sha256 }).where(and(eq(material.datei, datei), isNull(material.sha256)));
    n++;
  }
  return n;
}

/** Eine vorhandene Datei (z. B. eine Schüler-Einreichung) als Material übernehmen (Kopie). */
export async function materialAusDatei(ich: AktuellerNutzer, quelle: string, d: { dateiname: string; titel: string; themaId: string | null; herkunftMitschriftId?: number }) {
  const ext = endung(d.dateiname);
  const info = MATERIAL_TYPEN[ext] ?? { typ: "application/octet-stream", art: "datei" as const };
  const intern = `${randomUUID()}.${ext || "bin"}`;
  await fs.mkdir(MATERIAL_ORDNER, { recursive: true });
  const ziel = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern);
  const sha256 = await dateiFingerabdruck(quelle);
  const gleich = await gleicheDatei(sha256);
  if (gleich) return eintragAufDatei(gleich, { besitzerId: ich.id, themaId: d.themaId, titel: d.titel, dateiname: d.dateiname, herkunftMitschriftId: d.herkunftMitschriftId });
  await fs.copyFile(quelle, ziel);
  const { size } = await fs.stat(ziel);
  const text = info.ki === "text" ? await textAuslesen(ziel, ext).catch(() => null) : null;
  const [neu] = await db
    .insert(material)
    .values({
      besitzerId: ich.id,
      themaId: d.themaId,
      art: info.art,
      titel: d.titel,
      dateiname: d.dateiname,
      datei: intern,
      typ: info.typ,
      groesse: size,
      text,
      urheberrechtBestaetigt: true,
      herkunftMitschriftId: d.herkunftMitschriftId ?? null,
      sha256,
    })
    .returning({ id: material.id });
  return neu.id;
}

/** Eingefügter Stoff als Text („Stoff hochladen“): höchstens so viele Zeichen, kürzer als EINGEFUEGT_MIN zählt nicht */
export const EINGEFUEGT_MAX = 100_000;
export const EINGEFUEGT_MIN = 20;
/** Gleiche Grenze unter dem Namen, den „Neue Seite mit KI“ nutzt */
export const MATERIAL_TEXT_MAX = EINGEFUEGT_MAX;

/**
 * Eingefügten Text als Material (.txt) der Person speichern – danach wie eine hochgeladene Textdatei (die KI liest
 * material.text). Titel ohne Angabe: die ersten Wörter des Texts. Gleicher Text schon da → Eintrag auf dieselbe Datei.
 * Die aufrufende Aktion prüft Rechte, Länge (EINGEFUEGT_MAX) und die Bestätigung, dass das Material verwendet werden darf.
 */
export async function materialAusText(ich: AktuellerNutzer, d: { text: string; titel?: string; themaId: string | null }) {
  const inhalt = d.text.replace(/\r\n?/g, "\n").trim().slice(0, EINGEFUEGT_MAX);
  if (!inhalt) throw new UploadFehler(400, "Der Text ist leer.");
  const anfang = inhalt.replace(/\s+/g, " ").split(" ").slice(0, 8).join(" ").slice(0, 80);
  const titel = (d.titel?.trim() || (anfang ? `${anfang}${inhalt.length > anfang.length ? " …" : ""}` : "Eingefügter Text")).slice(0, 200);
  const dateiname = `eingefuegter-text-${new Date().toISOString().slice(0, 10)}.txt`;
  const puffer = Buffer.from(inhalt, "utf8");
  const sha256 = createHash("sha256").update(puffer).digest("hex");
  const gleich = await gleicheDatei(sha256);
  if (gleich) return eintragAufDatei(gleich, { besitzerId: ich.id, themaId: d.themaId, titel, dateiname });
  const intern = `${randomUUID()}.txt`;
  await fs.mkdir(MATERIAL_ORDNER, { recursive: true });
  const ziel = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern);
  await fs.writeFile(ziel, puffer, { mode: 0o600 });
  try {
    const [neu] = await db
      .insert(material)
      .values({
        besitzerId: ich.id,
        themaId: d.themaId,
        art: "datei",
        titel,
        dateiname,
        datei: intern,
        typ: MATERIAL_TYPEN.txt.typ,
        groesse: puffer.length,
        text: (await textAuslesen(ziel, "txt").catch(() => null)) ?? inhalt,
        sha256,
        urheberrechtBestaetigt: true,
      })
      .returning({ id: material.id });
    return neu.id;
  } catch (e) {
    await fs.rm(ziel, { force: true });
    throw e;
  }
}

export async function linkAnlegen(ich: AktuellerNutzer, d: { url: string; titel: string; themaId: string | null }) {
  const [neu] = await db
    .insert(material)
    .values({ besitzerId: ich.id, themaId: d.themaId, art: "link", titel: d.titel, url: d.url, urheberrechtBestaetigt: true })
    .returning({ id: material.id });
  return neu.id;
}

/* ------------------------------ Text auslesen ------------------------------ */

const MAX_TEXT = 200_000;

function xmlZuText(xml: string) {
  return xml
    .replace(/<\/(a:p|w:p|text:p|text:h)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Code-Datei als Markdown-Codeblock (die KI sieht so die Sprache; Backticks im Code verlängern den Zaun) */
function codeAlsMarkdown(code: string, sprache: string) {
  const zaun = "`".repeat(Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length)) + 1);
  return `${zaun}${sprache}\n${code.replace(/\s+$/, "")}\n${zaun}`;
}

/** Text aus Word (docx), PowerPoint (pptx), OpenDocument (odt), Text- und Code-Dateien – für die KI. */
export async function textAuslesen(pfad: string, ext: string): Promise<string | null> {
  let text = "";
  if (ext === "txt" || ext === "md") text = await fs.readFile(pfad, "utf8");
  else if (CODE_ENDUNGEN[ext]) {
    // Code nur lesen (nie ausführen); Einrückung bleibt, leere Zeilen werden unten wie bei Text zusammengefasst
    const code = (await fs.readFile(pfad, "utf8")).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (!code.trim()) return null;
    return codeAlsMarkdown(code.slice(0, MAX_TEXT - 40), CODE_ENDUNGEN[ext]);
  }
  else if (ext === "docx") {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ path: pfad })).value;
  } else if (ext === "pptx" || ext === "odt") {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(await fs.readFile(pfad));
    if (ext === "odt") text = xmlZuText((await zip.file("content.xml")?.async("string")) ?? "");
    else {
      const folien = Object.keys(zip.files)
        .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
        .sort((a, b) => Number(/(\d+)\.xml$/.exec(a)![1]) - Number(/(\d+)\.xml$/.exec(b)![1]));
      const teile: string[] = [];
      for (const [i, n] of folien.entries()) teile.push(`--- Folie ${i + 1} ---\n${xmlZuText((await zip.file(n)?.async("string")) ?? "").trim()}`);
      text = teile.join("\n\n");
    }
  } else return null;
  text = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return text ? text.slice(0, MAX_TEXT) : null;
}

/**
 * GoodNotes-Dateien sind ZIP-Archive. Handschrift steckt darin als Strich-Daten (für die KI unlesbar),
 * aber importierte PDFs und eingefügte Bilder liegen als ganze Dateien bei (meist unter attachments/).
 * Die holen wir heraus – erkannt am Dateianfang, weil sie keine Endung haben.
 */
export async function goodnotesAnhaenge(pfad: string, maxBytes = 30 * 1024 * 1024) {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(await fs.readFile(pfad));
  const aus: { name: string; typ: "application/pdf" | "image/png" | "image/jpeg"; daten: Buffer }[] = [];
  let summe = 0;
  for (const [name, eintrag] of Object.entries(zip.files)) {
    if (eintrag.dir || /thumbnail|preview/i.test(name)) continue;
    const daten = await eintrag.async("nodebuffer");
    const typ =
      daten.subarray(0, 5).toString("latin1") === "%PDF-"
        ? "application/pdf"
        : daten.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
          ? "image/png"
          : daten[0] === 0xff && daten[1] === 0xd8 && daten[2] === 0xff
            ? "image/jpeg"
            : null;
    // winzige Bilder (Symbole, Stempel) auslassen
    if (!typ || (typ !== "application/pdf" && daten.length < 20_000)) continue;
    if (summe + daten.length > maxBytes) break;
    summe += daten.length;
    aus.push({ name, typ, daten });
  }
  return aus;
}

/* ------------------------------ Lesen ------------------------------ */

export async function materialLesen(id: number) {
  const [m] = await db.select().from(material).where(eq(material.id, id));
  return m ?? null;
}

/** Material, das diese Person verwalten darf: eigenes (Admin: alles) */
export function darfMaterialVerwalten(ich: AktuellerNutzer, m: MaterialZeile) {
  return ich.rolle === "admin" || (ich.rolle === "lehrkraft" && m.besitzerId === ich.id);
}

/** Darf diese Person die Datei ansehen? Verwalter immer; sonst nur, wenn sie auf einer sichtbaren Seite vorkommt. */
export async function darfMaterialSehen(ich: AktuellerNutzer, m: MaterialZeile) {
  if (darfMaterialVerwalten(ich, m)) return true;
  // Lehrkräfte dürfen Material „ihrer“ Themen sehen (z. B. Mit-Lehrkraft im Kurs) – über die Seiten wie Schüler
  const optionen = await inhaltOptionen(ich);
  for (const s of await seitenMitMaterial(m.id)) {
    const [fach, thema] = s.themaId.split("/");
    if (fach && thema && (await bereichLesen(fach, thema, s.slug, optionen))) return true;
  }
  return false;
}

/** Material-Liste für die Lehrkraft: eigenes Material, wahlweise nur für ein Thema */
export async function meinMaterial(ich: AktuellerNutzer, themaId?: string | null, auchOhneThema = false) {
  const wer = ich.rolle === "admin" ? undefined : eq(material.besitzerId, ich.id);
  const thema = themaId ? (auchOhneThema ? or(eq(material.themaId, themaId), isNull(material.themaId)) : eq(material.themaId, themaId)) : undefined;
  return db
    .select({
      id: material.id,
      titel: material.titel,
      art: material.art,
      dateiname: material.dateiname,
      typ: material.typ,
      groesse: material.groesse,
      url: material.url,
      themaId: material.themaId,
      hatText: sql<boolean>`${material.text} is not null`,
      erstelltAm: material.erstelltAm,
      besitzer: user.username,
      transkriptStatus: material.transkriptStatus,
      transkriptAm: material.transkriptAm,
      transkriptFehler: material.transkriptFehler,
      transkriptQuelle: material.transkriptQuelle,
      dauerSek: material.dauerSek,
      mitschrift: material.mitschrift,
      mitschriftDatum: material.mitschriftDatum,
      auszugStatus: material.auszugStatus,
      auszugAm: material.auszugAm,
      auszugFehler: material.auszugFehler,
      auszugBis: material.auszugBis,
      seiten: material.seiten,
      verkleinernStatus: material.verkleinernStatus,
      verkleinernVorher: material.verkleinernVorher,
      verkleinernFehler: material.verkleinernFehler,
      sha256: material.sha256,
    })
    .from(material)
    .leftJoin(user, eq(user.id, material.besitzerId))
    .where(and(wer, thema))
    .orderBy(desc(material.erstelltAm))
    .limit(2000);
}

/** Kurzinfos für die Anzeige auf Seiten */
export async function materialInfos(ids: number[]) {
  if (!ids.length) return {};
  const z = await db
    .select({ id: material.id, titel: material.titel, dateiname: material.dateiname, typ: material.typ, art: material.art, groesse: material.groesse, url: material.url })
    .from(material)
    .where(inArray(material.id, ids));
  // Bilder aus dem Internet (Schalter freie_bilder): Lizenzzeile dazu, vom Admin entfernte gar nicht zeigen
  const { webbildInfos } = await import("@/lib/freie-bilder");
  const { infos, gesperrt } = await webbildInfos(z.map((m) => m.id));
  return Object.fromEntries(z.filter((m) => !gesperrt.has(m.id)).map((m) => [m.id, infos[m.id] ? { ...m, webbild: infos[m.id] } : m]));
}

export async function materialAendern(id: number, d: { titel?: string; themaId?: string | null; mitschrift?: boolean; mitschriftDatum?: string | null }) {
  await db.update(material).set(d).where(eq(material.id, id));
}

export async function materialLoeschen(m: MaterialZeile) {
  await db.delete(material).where(eq(material.id, m.id));
  // die Datei kann noch von anderen Einträgen genutzt werden (gleiche Datei in mehreren Themen)
  if (m.datei) await dateiLoeschenWennFrei(m.datei);
}

/** Dateien im Material-Ordner ohne Eintrag (z. B. abgebrochene Uploads) nach einem Tag löschen */
export async function verwaisteMaterialDateienLoeschen() {
  let namen: string[];
  try {
    namen = await fs.readdir(MATERIAL_ORDNER);
  } catch {
    return 0;
  }
  if (!namen.length) return 0;
  const bekannt = new Set((await db.select({ datei: material.datei }).from(material)).map((d) => d.datei));
  let geloescht = 0;
  for (const n of namen) {
    if (bekannt.has(n)) continue;
    const pfad = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, path.basename(n));
    const info = await fs.stat(pfad).catch(() => null);
    if (info && Date.now() - info.mtimeMs > 24 * 60 * 60 * 1000) {
      await fs.rm(pfad, { force: true });
      geloescht++;
    }
  }
  return geloescht;
}

/** Zeile aus meinMaterial → Eintrag für die Materialliste (Status des Transkripts, „KI kann es lesen“) */
export function materialEintrag(m: Awaited<ReturnType<typeof meinMaterial>>[number], mitBesitzer: boolean) {
  const t = transkriptStand(m);
  const istVideo = m.art === "video" || (m.art === "link" && Boolean(videoLinkLesen(m.url)));
  return {
    id: m.id,
    titel: m.titel,
    art: m.art,
    dateiname: m.dateiname,
    typ: m.typ,
    groesse: m.groesse,
    url: m.url,
    themaId: m.themaId,
    besitzer: mitBesitzer ? m.besitzer : null,
    kiLesbar: istVideo ? t.status === "fertig" : Boolean(m.hatText) || Boolean(MATERIAL_TYPEN[endung(m.dateiname)]?.ki),
    video: istVideo ? { status: t.status, fehler: t.fehler, quelle: m.transkriptQuelle, dauerSek: m.dauerSek, hochgeladen: m.art === "video" } : null,
    mitschrift: m.mitschrift,
    mitschriftDatum: m.mitschriftDatum,
    // große PDFs: Stand der Aufbereitung für die KI
    pdf: m.typ === "application/pdf" && (brauchtAuszug(m.groesse, m.seiten) || m.auszugStatus) ? { ...auszugStand(m), seiten: m.seiten, fertigBis: m.auszugBis } : null,
    // Videos und Fotos: verkleinert? (lib/verkleinern.ts)
    verkleinern: m.verkleinernStatus ? { status: m.verkleinernStatus, vorher: m.verkleinernVorher, fehler: m.verkleinernFehler } : null,
    erstelltAm: m.erstelltAm.toISOString(),
  };
}
