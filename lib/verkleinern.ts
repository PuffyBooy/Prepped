import "server-only";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material } from "@/lib/db/schema";
import { jobEinreihen, SpaeterNachsehen } from "@/lib/jobs";
import { MATERIAL_ORDNER, MATERIAL_TYPEN, materialPfad } from "@/lib/material";
import { materialEinstellungenLesen } from "@/lib/material-einstellungen";
import { endung } from "@/lib/mitschriften";
import { auszugStand } from "@/lib/pdf-grenzen";
import { pdfSeiten } from "@/lib/qpdf";

/**
 * Videos und Fotos nach dem Hochladen verkleinern, damit die Festplatte des Servers reicht:
 *   - Videos: auf 720p (oder 1080p) als MP4 (H.264/AAC, startet sofort im Browser) – nur, wenn sie größer, zu hoch
 *     aufgelöst oder in einem anderen Format sind. Gedrehte Handy-Videos kommen richtig herum heraus.
 *   - Fotos (JPG, PNG, WebP): längste Seite höchstens 2400 Pixel, richtig gedreht, ohne Standort- und Kamera-Daten.
 *   - PDFs (z. B. eingescannte Mitschriften): mit Ghostscript neu geschrieben. Seiten, Text, Schrift und Zeichnungen bleiben
 *     wie sie sind; nur sehr hoch aufgelöste Bilder darin kommen auf 200 dpi (Handschrift bleibt gut lesbar). Hat das
 *     Ergebnis nicht genau so viele Seiten wie das Original, bleibt das Original.
 * Das Ergebnis ersetzt die Datei nur, wenn es mindestens 10 % kleiner ist. Mehrere Einträge können sich eine Datei teilen
 * (lib/material.ts) – darum läuft alles pro Datei, und alle Einträge bekommen das Ergebnis.
 * Läuft als Job (lib/jobs.ts) mit niedriger Priorität, eins nach dem anderen und mit wenig Rechenzeit (nice, 2 Threads).
 */

const ausfuehren = promisify(execFile);
const BILD_MAX = 2400;
/** höchstens so viel Bitrate (bit/s) – darüber wird neu kodiert, auch wenn die Auflösung schon passt */
const MAX_BITRATE = { "720": 3_000_000, "1080": 6_000_000 } as const;
const BILDER = new Set(["jpg", "jpeg", "png", "webp"]);
/** Bilder in PDFs: höher aufgelöste kommen auf so viele dpi (A4 sind das etwa 1650 × 2340 Pixel – wie bei den Fotos) */
const PDF_DPI = 200;
/** nach dem Hochladen erst so lange warten (Transkript und Aufbereitung für die KI zuerst) */
const SPAETER_MS = 10 * 60_000;

export function kannVerkleinertWerden(datei: string) {
  const e = endung(datei);
  return MATERIAL_TYPEN[e]?.art === "video" || BILDER.has(e) || e === "pdf";
}

/** Für eine Datei einreihen (einmal pro Datei, auch wenn mehrere Einträge sie nutzen) */
export async function verkleinernEinreihen(datei: string, opt: { sofort?: boolean } = {}) {
  if (!datei || !kannVerkleinertWerden(datei)) return false;
  const e = await materialEinstellungenLesen();
  if (!verkleinernAn(endung(datei), e)) return false;
  await db.update(material).set({ verkleinernStatus: "wartet", verkleinernFehler: null }).where(eq(material.datei, datei));
  await jobEinreihen("verkleinern", { datei }, { schluessel: `verkleinern:${datei}`, spaeterMs: opt.sofort ? 0 : SPAETER_MS });
  return true;
}

/** Admin: alles, was noch nicht verkleinert wurde (oder mit Fehler), jetzt einreihen. Gibt die Zahl der Dateien zurück. */
export async function allesVerkleinern() {
  const offen = await db
    .selectDistinct({ datei: material.datei })
    .from(material)
    .where(and(ne(material.datei, ""), inArray(material.verkleinernStatus, ["", "fehler"])));
  let n = 0;
  for (const { datei } of offen) if (await verkleinernEinreihen(datei, { sofort: true })) n++;
  return n;
}

/** Ist das Verkleinern für diese Art Datei eingeschaltet? (Admin → Einstellungen → Material & Videos) */
function verkleinernAn(ext: string, e: Awaited<ReturnType<typeof materialEinstellungenLesen>>) {
  if (MATERIAL_TYPEN[ext]?.art === "video") return e.verkleinernVideo !== "aus";
  if (ext === "pdf") return e.verkleinernPdf;
  return e.verkleinernBilder;
}

type Probe = { breite: number; hoehe: number; codec: string; bitrate: number; ton: boolean; drehung: number };

async function videoPruefen(pfad: string): Promise<Probe | null> {
  try {
    const { stdout } = await ausfuehren("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", pfad], { timeout: 60_000, maxBuffer: 4 * 1024 * 1024 });
    const j = JSON.parse(stdout) as {
      streams?: { codec_type?: string; codec_name?: string; width?: number; height?: number; tags?: { rotate?: string }; side_data_list?: { rotation?: number }[] }[];
      format?: { bit_rate?: string };
    };
    const v = j.streams?.find((s) => s.codec_type === "video");
    if (!v?.width || !v.height) return null;
    const drehung = Math.abs(Number(v.tags?.rotate ?? v.side_data_list?.find((d) => typeof d.rotation === "number")?.rotation ?? 0)) % 180;
    return {
      breite: v.width,
      hoehe: v.height,
      codec: v.codec_name ?? "",
      bitrate: Number(j.format?.bit_rate) || 0,
      ton: Boolean(j.streams?.some((s) => s.codec_type === "audio")),
      drehung,
    };
  } catch {
    return null;
  }
}

/** Freier Platz im Material-Ordner (Bytes) */
async function frei() {
  const s = await fs.statfs(MATERIAL_ORDNER);
  return s.bavail * s.bsize;
}

async function videoVerkleinern(quelle: string, ziel: string, stufe: "720" | "1080", p: Probe, signal?: AbortSignal) {
  const t = Number(stufe);
  // die kürzere Seite auf höchstens t Pixel (Hochformat wie Querformat); -2 = passend und gerade
  const quer = p.drehung === 90 ? p.hoehe >= p.breite : p.breite >= p.hoehe;
  const skala = quer ? `scale=-2:'min(${t},ih)'` : `scale='min(${t},iw)':-2`;
  const rate = MAX_BITRATE[stufe];
  await ausfuehren(
    "nice",
    [
      "-n", "15",
      "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
      "-i", quelle,
      "-map", "0:v:0", ...(p.ton ? ["-map", "0:a:0"] : []),
      "-vf", skala,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-maxrate", String(rate), "-bufsize", String(rate * 2), "-pix_fmt", "yuv420p",
      ...(p.ton ? ["-c:a", "aac", "-b:a", "128k", "-ac", "2"] : []),
      "-movflags", "+faststart", "-threads", "2",
      "-f", "mp4", ziel,
    ],
    { timeout: 4 * 3600_000, maxBuffer: 4 * 1024 * 1024, signal },
  );
}

async function bildVerkleinern(quelle: string, ziel: string, ext: string) {
  const sharp = (await import("sharp")).default;
  const bild = sharp(quelle, { failOn: "none" });
  const meta = await bild.metadata();
  // animierte Bilder (mehrere Seiten) nicht anfassen
  if ((meta.pages ?? 1) > 1) return false;
  // .rotate() ohne Angabe: nach den EXIF-Daten richtig drehen; Metadaten (Standort, Kamera) fallen weg
  let b = bild.rotate().resize({ width: BILD_MAX, height: BILD_MAX, fit: "inside", withoutEnlargement: true });
  if (ext === "png") b = b.png({ compressionLevel: 9, effort: 7 });
  else if (ext === "webp") b = b.webp({ quality: 80 });
  else b = b.jpeg({ quality: 82, mozjpeg: true });
  await b.toFile(ziel);
  return true;
}

/**
 * PDF neu schreiben (Ghostscript, pdfwrite): Inhalt und Aussehen bleiben, Schriften werden auf die verwendeten Zeichen
 * gekürzt, doppelte Bilder nur einmal gespeichert, und Bilder über 200 dpi auf 200 dpi gebracht. Mit -dSAFER darf
 * Ghostscript nur die eine Datei lesen und die eine schreiben.
 */
async function pdfVerkleinern(quelle: string, ziel: string, signal?: AbortSignal) {
  const seiten = await pdfSeiten(quelle);
  if (!seiten) return false;
  const dpi = String(PDF_DPI);
  await ausfuehren(
    "nice",
    [
      "-n", "15",
      "gs", "-q", "-dSAFER", "-dBATCH", "-dNOPAUSE", "-dNOPROMPT",
      "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6", "-dPDFSETTINGS=/printer",
      "-dDetectDuplicateImages=true", "-dSubsetFonts=true", "-dCompressFonts=true",
      "-dDownsampleColorImages=true", "-dColorImageDownsampleType=/Bicubic", `-dColorImageResolution=${dpi}`, "-dColorImageDownsampleThreshold=1.2",
      "-dDownsampleGrayImages=true", "-dGrayImageDownsampleType=/Bicubic", `-dGrayImageResolution=${dpi}`, "-dGrayImageDownsampleThreshold=1.2",
      "-dDownsampleMonoImages=true", "-dMonoImageDownsampleType=/Subsample", "-dMonoImageResolution=600", "-dMonoImageDownsampleThreshold=1.2",
      `-sOutputFile=${ziel}`,
      quelle,
    ],
    { timeout: 30 * 60_000, maxBuffer: 4 * 1024 * 1024, signal },
  );
  // gleich viele Seiten? Sonst lieber das Original behalten
  return (await pdfSeiten(ziel)) === seiten;
}

/** Den Stand für alle Einträge dieser Datei setzen */
async function stand(datei: string, d: Partial<typeof material.$inferInsert>) {
  await db.update(material).set(d).where(eq(material.datei, datei));
}

/**
 * Eine Datei verkleinern (Job). Fehler werden beim Eintrag vermerkt (kein Wiederholen: ffmpeg scheitert bei derselben
 * Datei wieder genauso).
 */
/** `signal`: Zeitlimit des Jobs (lib/jobs.ts) – bricht ffmpeg/Ghostscript ab */
export async function verkleinern(datei: string, signal?: AbortSignal) {
  const [m] = await db.select().from(material).where(eq(material.datei, datei)).limit(1);
  if (!m) return;
  const quelle = materialPfad(m);
  const vorher = (await fs.stat(quelle).catch(() => null))?.size;
  if (!vorher) return stand(datei, { verkleinernStatus: "fehler", verkleinernFehler: "Die Datei fehlt." });
  const ext = endung(datei);
  const e = await materialEinstellungenLesen();
  const video = MATERIAL_TYPEN[ext]?.art === "video";
  // Ein PDF, das gerade für die KI aufbereitet wird (lib/pdf-auszug.ts), erst danach verkleinern: sonst lesen Ghostscript
  // und qpdf gleichzeitig dieselbe große Datei, und auf einem Server mit 1 CPU wird beides langsam. Bewusst so herum
  // (und nicht: erst verkleinern, dann aufbereiten): die ersten Seiten des Auszugs sollen schnell da sein, und für die
  // KI zählt die Seitenzahl, nicht die Dateigröße. Der Job kommt später wieder dran, ohne dass es als Versuch zählt.
  if (ext === "pdf" && e.verkleinernPdf) {
    const alle = await db.select({ auszugStatus: material.auszugStatus, auszugAm: material.auszugAm, auszugFehler: material.auszugFehler }).from(material).where(eq(material.datei, datei));
    if (alle.some((a) => ["wartet", "laeuft"].includes(auszugStand(a).status))) throw new SpaeterNachsehen("Wartet, bis das PDF für die KI aufbereitet ist.", 5 * 60_000);
  }
  await stand(datei, { verkleinernStatus: "laeuft", verkleinernFehler: null });

  const neuExt = video ? "mp4" : ext;
  const tmp = path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, `.verkleinern-${randomUUID()}.${neuExt}`);
  try {
    if (await frei() < vorher + 512 * 1024 * 1024) throw new Error("Zu wenig Platz auf der Festplatte zum Verkleinern.");
    if (video) {
      if (e.verkleinernVideo === "aus") return stand(datei, { verkleinernStatus: "" });
      const p = await videoPruefen(quelle);
      if (!p) throw new Error("Das Video ließ sich nicht lesen.");
      const kurz = Math.min(p.breite, p.hoehe);
      const noetig = kurz > Number(e.verkleinernVideo) * 1.05 || p.codec !== "h264" || (ext !== "mp4" && ext !== "m4v") || p.bitrate > MAX_BITRATE[e.verkleinernVideo] * 1.3;
      if (!noetig) return stand(datei, { verkleinernStatus: "unnoetig" });
      await videoVerkleinern(quelle, tmp, e.verkleinernVideo, p, signal);
    } else if (ext === "pdf") {
      if (!e.verkleinernPdf) return stand(datei, { verkleinernStatus: "" });
      if (!(await pdfVerkleinern(quelle, tmp, signal))) {
        await fs.rm(tmp, { force: true });
        return stand(datei, { verkleinernStatus: "unnoetig" });
      }
    } else {
      if (!e.verkleinernBilder) return stand(datei, { verkleinernStatus: "" });
      if (!(await bildVerkleinern(quelle, tmp, ext))) return stand(datei, { verkleinernStatus: "unnoetig" });
    }
    const nachher = (await fs.stat(tmp)).size;
    // ein anderes Format (z. B. .mov → .mp4) nehmen wir auch bei gleicher Größe – das spielt dann überall
    const formatWechsel = neuExt !== ext;
    if (!nachher || (nachher > vorher * 0.9 && !formatWechsel)) {
      await fs.rm(tmp, { force: true });
      return stand(datei, { verkleinernStatus: "unnoetig" });
    }
    // Datei ersetzen: gleicher Name → atomar umbenennen (wer gerade liest, liest die alte zu Ende);
    // neue Endung → neue Datei, Einträge umstellen, alte löschen
    const neuDatei = formatWechsel ? `${randomUUID()}.${neuExt}` : datei;
    const ziel = materialPfad({ datei: neuDatei });
    await fs.rename(tmp, ziel);
    const original = m.verkleinernVorher ?? vorher;
    const geaendert = await db
      .update(material)
      .set({
        datei: neuDatei,
        groesse: nachher,
        verkleinernStatus: "fertig",
        verkleinernVorher: original,
        verkleinernFehler: null,
        ...(formatWechsel
          ? { typ: MATERIAL_TYPEN[neuExt].typ, dateiname: sql`regexp_replace(${material.dateiname}, '\\.[^.]+$', '') || ${"." + neuExt}` }
          : {}),
      })
      .where(eq(material.datei, datei))
      .returning({ id: material.id });
    if (formatWechsel) {
      // inzwischen gelöscht? Dann auch die neue Datei weg; sonst die alte
      if (!geaendert.length) await fs.rm(ziel, { force: true });
      else await fs.rm(quelle, { force: true });
    }
  } catch (err) {
    await fs.rm(tmp, { force: true });
    const roh = err as { code?: string; stderr?: string; message?: string };
    const text =
      roh?.code === "ENOENT"
        ? `${ext === "pdf" ? "Ghostscript" : "ffmpeg"} fehlt auf dem Server – bitte Prepped neu bauen (scripts/deploy.sh).`
        : String(roh?.stderr || roh?.message || err).trim().split("\n").slice(-2).join(" ").slice(0, 300);
    await stand(datei, { verkleinernStatus: "fehler", verkleinernFehler: text || "Verkleinern fehlgeschlagen." });
  }
}

/** Ein Job wurde aufgegeben (abgestürzt, abgebrochen): nicht ewig „läuft“ anzeigen */
export async function verkleinernAufgegeben(datei: string, text: string) {
  await db
    .update(material)
    .set({ verkleinernStatus: "fehler", verkleinernFehler: text })
    .where(and(eq(material.datei, datei), inArray(material.verkleinernStatus, ["wartet", "laeuft"])));
}

/** Für die Mediathek: wie viel das Verkleinern schon gespart hat (pro Datei gezählt, nicht pro Eintrag) */
export async function verkleinernErsparnis(besitzerId?: string) {
  const [z] = await db
    .select({ gespart: sql<number>`coalesce(sum(v - g), 0)::bigint`, n: sql<number>`count(*)::int` })
    .from(
      db
        .selectDistinct({ d: material.datei, v: sql<number>`${material.verkleinernVorher}`.as("v"), g: sql<number>`${material.groesse}`.as("g") })
        .from(material)
        .where(and(eq(material.verkleinernStatus, "fertig"), besitzerId ? eq(material.besitzerId, besitzerId) : undefined, sql`${material.verkleinernVorher} is not null`))
        .as("x"),
    );
  return { gespart: Number(z?.gespart ?? 0), dateien: z?.n ?? 0 };
}

