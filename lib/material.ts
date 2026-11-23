import "server-only";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material, user } from "@/lib/db/schema";
import { bereichLesen } from "@/lib/inhalte";
import { endung, sichererName, UPLOAD_ORDNER } from "@/lib/mitschriften";
import type { AktuellerNutzer } from "@/lib/session";
import { seitenMitMaterial } from "@/lib/stoff";
import { inhaltOptionen } from "@/lib/zugang";
import { dateiInhaltPasst, FALSCHER_INHALT } from "@/lib/dateipruefung";
import { NutzerFehler } from "@/lib/fehler";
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
/** Standard für andere Dateien – die eingestellte Grenze liefert maxDateiMb() */
export const MAX_DATEI_MB = 30;
/** Videos: Grenze im Admin-Panel (lib/material-einstellungen.ts maxVideoMb) */
export { maxDateiMb, maxVideoMb };

export const MATERIAL_TYPEN: Record<string, { typ: string; art: "datei" | "video"; bild?: boolean; ki?: "pdf" | "bild" | "text" | "goodnotes" }> = {
  pdf: { typ: "application/pdf", art: "datei", ki: "pdf" },
  jpg: { typ: "image/jpeg", art: "datei", bild: true, ki: "bild" },
  jpeg: { typ: "image/jpeg", art: "datei", bild: true, ki: "bild" },
  png: { typ: "image/png", art: "datei", bild: true, ki: "bild" },
  webp: { typ: "image/webp", art: "datei", bild: true, ki: "bild" },
  gif: { typ: "image/gif", art: "datei", bild: true, ki: "bild" },
  heic: { typ: "image/heic", art: "datei" },
  docx: { typ: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", art: "datei", ki: "text" },
  doc: { typ: "application/msword", art: "datei" },
  odt: { typ: "application/vnd.oasis.opendocument.text", art: "datei", ki: "text" },
  pptx: { typ: "application/vnd.openxmlformats-officedocument.presentationml.presentation", art: "datei", ki: "text" },
  xlsx: { typ: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", art: "datei" },
  goodnotes: { typ: "application/octet-stream", art: "datei", ki: "goodnotes" },
  txt: { typ: "text/plain; charset=utf-8", art: "datei", ki: "text" },
  md: { typ: "text/plain; charset=utf-8", art: "datei", ki: "text" },
  mp4: { typ: "video/mp4", art: "video" },
  m4v: { typ: "video/mp4", art: "video" },
  webm: { typ: "video/webm", art: "video" },
  mov: { typ: "video/quicktime", art: "video" },
  mp3: { typ: "audio/mpeg", art: "datei" },
  m4a: { typ: "audio/mp4", art: "datei" },
};
export const MATERIAL_TYPEN_TEXT = "PDF, Fotos, Word, PowerPoint, GoodNotes, Text, Videos (MP4, MOV, WebM)";
export const MATERIAL_ACCEPT = Object.keys(MATERIAL_TYPEN)
  .map((e) => "." + e)
  .join(",");

export type MaterialZeile = typeof material.$inferSelect;

export function materialPfad(m: { datei: string }) {
  return path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, path.basename(m.datei));
}

export class UploadFehler extends NutzerFehler {
  constructor(
    public status: number,
    text: string,
  ) {
    super(text);
  }
}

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
  const maxMb = info.art === "video" ? await maxVideoMb() : await maxDateiMb();
  const max = maxMb * 1024 * 1024;
  const zuGross =
    info.art === "video"
      ? `Das Video ist zu groß (höchstens ${maxMb} MB). Die Grenze stellt der Admin unter Admin → Einstellungen → Material & Videos ein.`
      : `Die Datei ist zu groß (höchstens ${maxMb} MB). Die Grenze stellt der Admin unter Admin → Einstellungen → Material & Videos ein.`;
  // zu groß laut Content-Length: gleich ablehnen, ohne erst alles zu empfangen
  if (d.laenge && d.laenge > max) throw new UploadFehler(413, zuGross);
  const intern = `${randomUUID()}.${ext}`;
  await fs.mkdir(MATERIAL_ORDNER, { recursive: true });
  const ziel = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern);
  let groesse = 0;
  const zaehler = new Transform({
    transform(stueck: Buffer, _enc, weiter) {
      groesse += stueck.length;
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
  const text = info.ki === "text" ? await textAuslesen(ziel, ext).catch(() => null) : null;
  const name = sichererName(d.dateiname);
  try {
    const [neu] = await db
      .insert(material)
      .values({
        besitzerId: ich.id,
        themaId: d.themaId,
        art: info.art,
        titel: d.titel.trim().slice(0, 200) || name.replace(/\.[^.]+$/, ""),
        dateiname: name,
        datei: intern,
        typ: info.typ,
        groesse,
        text,
        urheberrechtBestaetigt: true,
      })
      .returning({ id: material.id });
    return neu.id;
  } catch (e) {
    await fs.rm(ziel, { force: true });
    throw e;
  }
}

/** Eine vorhandene Datei (z. B. eine Schüler-Einreichung) als Material übernehmen (Kopie). */
export async function materialAusDatei(ich: AktuellerNutzer, quelle: string, d: { dateiname: string; titel: string; themaId: string | null; herkunftMitschriftId?: number }) {
  const ext = endung(d.dateiname);
  const info = MATERIAL_TYPEN[ext] ?? { typ: "application/octet-stream", art: "datei" as const };
  const intern = `${randomUUID()}.${ext || "bin"}`;
  await fs.mkdir(MATERIAL_ORDNER, { recursive: true });
  const ziel = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern);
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
    })
    .returning({ id: material.id });
  return neu.id;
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

/** Text aus Word (docx), PowerPoint (pptx), OpenDocument (odt) und Textdateien – für die KI. */
export async function textAuslesen(pfad: string, ext: string): Promise<string | null> {
  let text = "";
  if (ext === "txt" || ext === "md") text = await fs.readFile(pfad, "utf8");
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
      seiten: material.seiten,
    })
    .from(material)
    .leftJoin(user, eq(user.id, material.besitzerId))
    .where(and(wer, thema))
    .orderBy(desc(material.erstelltAm))
    .limit(500);
}

/** Kurzinfos für die Anzeige auf Seiten */
export async function materialInfos(ids: number[]) {
  if (!ids.length) return {};
  const z = await db
    .select({ id: material.id, titel: material.titel, dateiname: material.dateiname, typ: material.typ, art: material.art, groesse: material.groesse, url: material.url })
    .from(material)
    .where(inArray(material.id, ids));
  return Object.fromEntries(z.map((m) => [m.id, m]));
}

export async function materialAendern(id: number, d: { titel?: string; themaId?: string | null; mitschrift?: boolean; mitschriftDatum?: string | null }) {
  await db.update(material).set(d).where(eq(material.id, id));
}

export async function materialLoeschen(m: MaterialZeile) {
  await db.delete(material).where(eq(material.id, m.id));
  if (m.datei) await fs.rm(materialPfad(m), { force: true });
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
    pdf: m.typ === "application/pdf" && (brauchtAuszug(m.groesse, m.seiten) || m.auszugStatus) ? { ...auszugStand(m), seiten: m.seiten } : null,
  };
}
