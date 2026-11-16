import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { mitschrift, user } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";

/**
 * Hochgeladene Mitschriften (Fotos, PDF, Word, GoodNotes …).
 * Gehen an die Lehrkräfte eines Kurses (lib/einreichungen.ts) oder an den Admin.
 * Die Dateien liegen im Upload-Ordner (im Docker-Container ein eigenes Volume, siehe docker-compose.yml).
 */

export const UPLOAD_ORDNER = process.env.UPLOAD_ORDNER || path.join(process.cwd(), "uploads");
export const MAX_GROESSE_MB = 25;
export const MAX_GROESSE = MAX_GROESSE_MB * 1024 * 1024;
export const MAX_PRO_TAG = 30;

/** Erlaubte Dateiendungen und der Typ, mit dem sie wieder ausgeliefert werden. */
export const ERLAUBT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  odt: "application/vnd.oasis.opendocument.text",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  goodnotes: "application/octet-stream",
  txt: "text/plain",
};
export const ERLAUBT_TEXT = "Fotos (JPG, PNG, HEIC), PDF, Word (DOC, DOCX), GoodNotes, PowerPoint, Text";

export function endung(dateiname: string) {
  const m = /\.([a-z0-9]{1,10})$/i.exec(dateiname);
  return m ? m[1].toLowerCase() : "";
}

/** Dateiname für die Anzeige: ohne Pfad, ohne Steuerzeichen, nicht zu lang. */
export function sichererName(dateiname: string) {
  const basis = dateiname.split(/[\\/]/).pop() ?? "datei";
  const sauber = basis.replace(/[\u0000-\u001f\u007f"]/g, "").trim() || "datei";
  return sauber.length > 120 ? sauber.slice(0, 100) + "…" + sauber.slice(-15) : sauber;
}

export async function hochgeladenHeute(userId: string) {
  const [z] = await db
    .select({ n: count() })
    .from(mitschrift)
    .where(and(eq(mitschrift.userId, userId), gt(mitschrift.erstelltAm, sql`now() - interval '24 hours'`)));
  return z?.n ?? 0;
}

/** Speichert die Datei unter einem zufälligen Namen und trägt sie in die Datenbank ein. */
export async function mitschriftSpeichern(
  userId: string,
  ziel: { fach: string | null; thema: string | null },
  notiz: string,
  datei: File,
  kursId: number | null = null,
) {
  const ext = endung(datei.name);
  const intern = `${randomUUID()}.${ext}`;
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  const pfad = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, intern);
  await fs.writeFile(pfad, Buffer.from(await datei.arrayBuffer()), { mode: 0o600 });
  try {
    const [neu] = await db
      .insert(mitschrift)
      .values({ userId, kursId, fach: ziel.fach, thema: ziel.thema, notiz, dateiname: sichererName(datei.name), datei: intern, groesse: datei.size, typ: ERLAUBT[ext] })
      .returning({ id: mitschrift.id });
    return neu.id;
  } catch (e) {
    await fs.rm(pfad, { force: true });
    throw e;
  }
}

export type Mitschrift = {
  id: number;
  wofuer: string;
  notiz: string;
  dateiname: string;
  groesse: number;
  status: "neu" | "verarbeitet" | "abgelehnt";
  antwort: string;
  erstelltAm: Date;
  vonMir: boolean;
  autor: string | null;
};

/** Mit nurVon: nur die Uploads dieser Person (für die eigene Liste). Sonst alle (Admin, mit Namen). */
export async function mitschriftenLesen(ichId: string, { nurVon }: { nurVon?: string } = {}): Promise<Mitschrift[]> {
  const zeilen = await db
    .select({ m: mitschrift, autor: sql<string | null>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})` })
    .from(mitschrift)
    .leftJoin(user, eq(user.id, mitschrift.userId))
    .where(nurVon ? eq(mitschrift.userId, nurVon) : undefined)
    .orderBy(mitschrift.status, desc(mitschrift.erstelltAm));
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  return zeilen.map(({ m, autor }) => {
    const f = faecher.find((x) => x.slug === m.fach);
    const t = m.thema ? f?.themen.find((x) => x.slug === m.thema) : undefined;
    return {
      id: m.id,
      wofuer: m.fach ? `${f?.name ?? m.fach}${m.thema ? ` · ${t?.titel ?? m.thema}` : ""}` : "Allgemein",
      notiz: m.notiz,
      dateiname: m.dateiname,
      groesse: m.groesse,
      status: m.status === "verarbeitet" || m.status === "abgelehnt" ? m.status : "neu",
      antwort: m.antwort,
      erstelltAm: m.erstelltAm,
      vonMir: m.userId === ichId,
      autor: nurVon ? null : (autor ?? "gelöschter Nutzer"),
    };
  });
}

export async function mitschriftLesen(id: number) {
  const [m] = await db.select().from(mitschrift).where(eq(mitschrift.id, id));
  return m ?? null;
}

/** Löscht Eintrag und Datei. */
export async function mitschriftEntfernen(id: number) {
  const [weg] = await db.delete(mitschrift).where(eq(mitschrift.id, id)).returning({ datei: mitschrift.datei });
  if (weg) await fs.rm(path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, path.basename(weg.datei)), { force: true });
}

export function groesseText(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
