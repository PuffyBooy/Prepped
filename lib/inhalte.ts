import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { themaSichtbarkeit } from "@/lib/db/schema";

/**
 * Liest die Lerninhalte aus dem Ordner inhalte/.
 *
 *   inhalte/
 *     chemie/                     ← ein Fach (Ordnername = Adresse, z. B. /chemie)
 *       fach.json                 ← Anzeigename des Fachs (optional)
 *       kohlenwasserstoffe/       ← ein Thema (Ordnername = Adresse, z. B. /chemie/kohlenwasserstoffe)
 *         index.html              ← die fertige HTML-Seite
 *         meta.json               ← Titel, Datum, Beschreibung, sichtbar ja/nein
 *
 * Es gibt keine Datenbank für Inhalte: Ordner anlegen + deployen reicht.
 */

export const INHALTE_ORDNER = path.join(process.cwd(), "inhalte");

// Ordnernamen: nur Kleinbuchstaben, Ziffern und Bindestriche. Das verhindert auch,
// dass jemand über die Adresse mit "../" aus dem Ordner ausbricht.
export const SLUG = /^[a-z0-9][a-z0-9-]*$/;

// Diese Adressen gehören der Seite selbst und können kein Fach sein.
const RESERVIERT = new Set(["admin", "api", "konto", "login", "registrieren"]);

const fachSchema = z.object({
  name: z.string().min(1),
  symbol: z.string().optional(),
  reihenfolge: z.number().optional(),
});

const metaSchema = z.object({
  titel: z.string().min(1),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum bitte als JJJJ-MM-TT"),
  beschreibung: z.string().default(""),
  sichtbar: z.boolean().default(true),
  aktuelleSchularbeit: z.boolean().default(false),
  // true = Thema erscheint auch in der öffentlichen Klick-Demo (GitHub Pages)
  demo: z.boolean().default(false),
});

export type Fach = {
  slug: string;
  name: string;
  symbol: string | null;
  reihenfolge: number;
};

export type Thema = {
  /** "fach/thema" – so heißt das Thema in der Datenbank (Statistik, Sichtbarkeit) */
  id: string;
  fach: string;
  slug: string;
  titel: string;
  datum: string;
  beschreibung: string;
  aktuelleSchularbeit: boolean;
  /** Wert aus meta.json */
  sichtbarDatei: boolean;
  /** Admin-Schalter aus der Datenbank (null = nicht gesetzt, dann gilt meta.json) */
  sichtbarAdmin: boolean | null;
  /** Was am Ende gilt */
  sichtbar: boolean;
};

async function jsonLesen(datei: string): Promise<unknown | null> {
  try {
    return JSON.parse(await fs.readFile(datei, "utf8"));
  } catch {
    return null;
  }
}

async function unterordner(ordner: string): Promise<string[]> {
  try {
    const eintraege = await fs.readdir(ordner, { withFileTypes: true });
    return eintraege.filter((e) => e.isDirectory() && SLUG.test(e.name)).map((e) => e.name);
  } catch {
    return [];
  }
}

function ersterBuchstabeGross(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1).replace(/-/g, " ");
}

async function fachAusOrdner(slug: string): Promise<Fach> {
  const roh = await jsonLesen(path.join(INHALTE_ORDNER, slug, "fach.json"));
  const geprueft = fachSchema.safeParse(roh);
  return {
    slug,
    name: geprueft.success ? geprueft.data.name : ersterBuchstabeGross(slug),
    symbol: geprueft.success ? (geprueft.data.symbol ?? null) : null,
    reihenfolge: geprueft.success ? (geprueft.data.reihenfolge ?? 100) : 100,
  };
}

async function adminSchalter(): Promise<Map<string, boolean>> {
  const zeilen = await db.select().from(themaSichtbarkeit);
  return new Map(zeilen.map((z) => [z.themaId, z.sichtbar]));
}

async function themaAusOrdner(fach: string, slug: string, schalter: Map<string, boolean>): Promise<Thema | null> {
  const ordner = path.join(INHALTE_ORDNER, fach, slug);
  try {
    await fs.access(path.join(ordner, "index.html"));
  } catch {
    return null; // ohne index.html ist es kein Thema
  }
  const roh = await jsonLesen(path.join(ordner, "meta.json"));
  const geprueft = metaSchema.safeParse(roh);
  if (!geprueft.success) {
    console.warn(`[inhalte] ${fach}/${slug}/meta.json fehlt oder ist fehlerhaft:`, geprueft.error?.issues);
    return null;
  }
  const meta = geprueft.data;
  const id = `${fach}/${slug}`;
  const sichtbarAdmin = schalter.has(id) ? schalter.get(id)! : null;
  return {
    id,
    fach,
    slug,
    titel: meta.titel,
    datum: meta.datum,
    beschreibung: meta.beschreibung,
    aktuelleSchularbeit: meta.aktuelleSchularbeit,
    sichtbarDatei: meta.sichtbar,
    sichtbarAdmin,
    sichtbar: sichtbarAdmin ?? meta.sichtbar,
  };
}

/** Sortierung: "aktuelle Schularbeit" zuerst, dann das neueste Datum oben. */
function themenSortieren(a: Thema, b: Thema) {
  if (a.aktuelleSchularbeit !== b.aktuelleSchularbeit) return a.aktuelleSchularbeit ? -1 : 1;
  if (a.datum !== b.datum) return a.datum < b.datum ? 1 : -1;
  return a.titel.localeCompare(b.titel, "de");
}

type Optionen = { auchUnsichtbare?: boolean };

/** Alle Themen eines Fachs. Unsichtbare nur, wenn auchUnsichtbare (für den Admin). */
export async function themenLesen(fach: string, { auchUnsichtbare = false }: Optionen = {}): Promise<Thema[]> {
  if (!SLUG.test(fach)) return [];
  const schalter = await adminSchalter();
  const themen = await Promise.all((await unterordner(path.join(INHALTE_ORDNER, fach))).map((t) => themaAusOrdner(fach, t, schalter)));
  return themen.filter((t): t is Thema => t !== null && (auchUnsichtbare || t.sichtbar)).sort(themenSortieren);
}

/** Alle Fächer, jeweils mit ihren Themen. Fächer ohne (sichtbare) Themen werden ausgeblendet. */
export async function faecherLesen(optionen: Optionen = {}): Promise<(Fach & { themen: Thema[] })[]> {
  const slugs = (await unterordner(INHALTE_ORDNER)).filter((s) => !RESERVIERT.has(s));
  const faecher = await Promise.all(
    slugs.map(async (slug) => ({ ...(await fachAusOrdner(slug)), themen: await themenLesen(slug, optionen) })),
  );
  return faecher
    .filter((f) => f.themen.length > 0)
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.name.localeCompare(b.name, "de"));
}

export async function fachLesen(slug: string): Promise<Fach | null> {
  if (!SLUG.test(slug) || RESERVIERT.has(slug)) return null;
  try {
    const info = await fs.stat(path.join(INHALTE_ORDNER, slug));
    if (!info.isDirectory()) return null;
  } catch {
    return null;
  }
  return fachAusOrdner(slug);
}

/** Ein einzelnes Thema, oder null wenn es das nicht gibt (oder es unsichtbar ist). */
export async function themaLesen(fach: string, slug: string, { auchUnsichtbare = false }: Optionen = {}): Promise<Thema | null> {
  if (!SLUG.test(fach) || !SLUG.test(slug)) return null;
  const thema = await themaAusOrdner(fach, slug, await adminSchalter());
  if (!thema || (!thema.sichtbar && !auchUnsichtbare)) return null;
  return thema;
}

/** Pfad zu einer Datei im Themen-Ordner – mit Schutz gegen "../"-Tricks. */
export function themaDateiPfad(fach: string, slug: string, datei: string[]): string | null {
  if (!SLUG.test(fach) || !SLUG.test(slug)) return null;
  const basis = path.join(INHALTE_ORDNER, fach, slug);
  const ziel = path.normalize(path.join(basis, ...datei));
  if (!ziel.startsWith(basis + path.sep)) return null;
  // meta.json und versteckte Dateien werden nie ausgeliefert
  const name = path.basename(ziel);
  if (name === "meta.json" || name.startsWith(".")) return null;
  return ziel;
}
