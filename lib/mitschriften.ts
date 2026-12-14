import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { mitschrift, user } from "@/lib/db/schema";
import { CODE_ENDUNGEN } from "@/lib/dateipruefung";
import { faecherLesen } from "@/lib/inhalte";

/**
 * Hochgeladene Mitschriften (Fotos, PDF, Word, GoodNotes …).
 * Gehen an die Lehrkräfte eines Kurses (lib/einreichungen.ts) oder an den Admin.
 * Die Dateien liegen im Upload-Ordner (im Docker-Container ein eigenes Volume, siehe docker-compose.yml).
 */

export const UPLOAD_ORDNER = process.env.UPLOAD_ORDNER || path.join(process.cwd(), "uploads");
// Größte Datei: pro Rolle im Admin (lib/material-einstellungen.ts maxDateiMb); Hochladen: lib/mitschriften-hochladen.ts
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
  // Code-Dateien (Informatik): nur als Text, Download immer als Datei (app/api/mitschriften/[id], nosniff)
  ...Object.fromEntries(Object.keys(CODE_ENDUNGEN).map((e) => [e, "text/plain"])),
};
export const ERLAUBT_TEXT = "Fotos (JPG, PNG, HEIC), PDF, Word (DOC, DOCX), GoodNotes, PowerPoint, Text, Code";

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

/** Trägt eine schon gespeicherte Datei (intern = Name im Upload-Ordner) in die Datenbank ein. */
export async function mitschriftEintragen(
  userId: string,
  d: { fach: string | null; thema: string | null; notiz: string; kursId: number | null; klasseId?: number | null; dateiname: string; intern: string; groesse: number },
) {
  const [neu] = await db
    .insert(mitschrift)
    .values({ userId, kursId: d.kursId, klasseId: d.klasseId ?? null, fach: d.fach, thema: d.thema, notiz: d.notiz, dateiname: sichererName(d.dateiname), datei: d.intern, groesse: d.groesse, typ: ERLAUBT[endung(d.intern)] })
    .returning({ id: mitschrift.id });
  return neu.id;
}

export type Mitschrift = {
  id: number;
  fach: string | null;
  wofuer: string;
  notiz: string;
  dateiname: string;
  groesse: number;
  status: "neu" | "verarbeitet" | "abgelehnt";
  antwort: string;
  erstelltAm: Date;
  vonMir: boolean;
  autor: string | null;
  /** in dieser Gruppe/Klasse geteilt */
  klasseId: number | null;
};

/**
 * Mit nurVon: nur die Uploads dieser Person (für die eigene Liste). Mit klasseId: die in dieser Gruppe/Klasse geteilten
 * (mit Namen – die Mitglieder kennen sich; die Seite prüft vorher mit lib/gruppen.ts). Sonst alle (Admin, mit Namen).
 */
export async function mitschriftenLesen(ichId: string, { nurVon, klasseId }: { nurVon?: string; klasseId?: number } = {}): Promise<Mitschrift[]> {
  const zeilen = await db
    .select({ m: mitschrift, autor: sql<string | null>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})` })
    .from(mitschrift)
    .leftJoin(user, eq(user.id, mitschrift.userId))
    .where(and(nurVon ? eq(mitschrift.userId, nurVon) : undefined, klasseId ? eq(mitschrift.klasseId, klasseId) : undefined))
    .orderBy(mitschrift.status, desc(mitschrift.erstelltAm));
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  return zeilen.map(({ m, autor }) => {
    const f = faecher.find((x) => x.slug === m.fach);
    const t = m.thema ? f?.themen.find((x) => x.slug === m.thema) : undefined;
    return {
      id: m.id,
      fach: m.fach,
      wofuer: m.fach ? `${f?.name ?? m.fach}${m.thema ? ` · ${t?.titel ?? m.thema}` : ""}` : "Allgemein",
      notiz: m.notiz,
      dateiname: m.dateiname,
      groesse: m.groesse,
      status: m.status === "verarbeitet" || m.status === "abgelehnt" ? m.status : "neu",
      antwort: m.antwort,
      erstelltAm: m.erstelltAm,
      vonMir: m.userId === ichId,
      autor: nurVon ? null : (autor ?? "gelöschter Nutzer"),
      klasseId: m.klasseId,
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
