import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { themaSichtbarkeit } from "@/lib/db/schema";

/**
 * Liest die Lerninhalte aus dem Ordner inhalte/. Drei Ebenen:
 *
 *   inhalte/
 *     chemie/                         ← FACH (Adresse /chemie)
 *       fach.json                     ← Name des Fachs (optional)
 *       pruefungen.json               ← Schularbeiten, Tests … mit ihren Themen (optional, siehe lib/pruefungen.ts)
 *       kohlenwasserstoffe/           ← THEMA (Adresse /chemie/kohlenwasserstoffe)
 *         thema.json                  ← Titel, Datum (wann es drankommt), Beschreibung, sichtbar
 *         stoff/                      ← BEREICH (Adresse /chemie/kohlenwasserstoffe/stoff)
 *           index.html                ← die fertige HTML-Seite
 *           meta.json                 ← Titel, Beschreibung, Reihenfolge, sichtbar
 *         lernkarten/
 *           index.html
 *           meta.json
 *
 * Es gibt keine Datenbank für Inhalte: Ordner anlegen + deployen reicht.
 */

export const INHALTE_ORDNER = path.join(process.cwd(), "inhalte");

// Ordnernamen: nur Kleinbuchstaben, Ziffern und Bindestriche. Das verhindert auch,
// dass jemand über die Adresse mit "../" aus dem Ordner ausbricht.
export const SLUG = /^[a-z0-9][a-z0-9-]*$/;

// Diese Adressen gehören der Seite selbst und können kein Fach sein.
export const RESERVIERT = new Set([
  "admin", "api", "konto", "login", "registrieren", "pruefungen", "suche", "wuensche", "chats", "fragen", "mitschriften", "merkzettel",
  "kurse", "unterricht", "abgaben", "einladung", "passwort-vergessen", "passwort-neu", "email-bestaetigen", "datenschutz", "impressum", "anfrage",
]);

const fachSchema = z.object({
  name: z.string().min(1),
  symbol: z.string().optional(),
  reihenfolge: z.number().optional(),
});

const themaSchema = z.object({
  titel: z.string().min(1),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum bitte als JJJJ-MM-TT"),
  beschreibung: z.string().default(""),
  sichtbar: z.boolean().default(true),
  // früher: "aktuelle Schularbeit" am Thema. Wird ignoriert, Prüfungen stehen jetzt in pruefungen.json/Admin.
  aktuelleSchularbeit: z.boolean().optional(),
  // true = Thema erscheint auch in der öffentlichen Klick-Demo (GitHub Pages)
  demo: z.boolean().default(false),
  // true = Nachschlage-Seite (z. B. Formelsammlung): steht im Fach oben als Knopf, nicht in der nummerierten Themenliste
  nachschlagen: z.boolean().default(false),
});

const bereichSchema = z.object({
  titel: z.string().min(1),
  beschreibung: z.string().default(""),
  symbol: z.string().optional(),
  reihenfolge: z.number().default(100),
  sichtbar: z.boolean().default(true),
});

export type Fach = {
  slug: string;
  name: string;
  symbol: string | null;
  reihenfolge: number;
};

type Sichtbarkeit = {
  /** Wert aus thema.json / meta.json */
  sichtbarDatei: boolean;
  /** Admin-Schalter aus der Datenbank (null = nicht gesetzt, dann gilt die Datei) */
  sichtbarAdmin: boolean | null;
  /** Was am Ende gilt */
  sichtbar: boolean;
};

export type Bereich = Sichtbarkeit & {
  /** "fach/thema/bereich" – so heißt der Bereich in der Datenbank (Statistik, Sichtbarkeit) */
  id: string;
  fach: string;
  thema: string;
  slug: string;
  titel: string;
  beschreibung: string;
  symbol: string | null;
  reihenfolge: number;
};

export type Thema = Sichtbarkeit & {
  /** "fach/thema" */
  id: string;
  fach: string;
  slug: string;
  titel: string;
  /** wann das Thema drankommt – danach wird sortiert */
  datum: string;
  beschreibung: string;
  /** Nachschlage-Seite wie die Formelsammlung (nicht in der nummerierten Themenliste) */
  nachschlagen: boolean;
  /** Die Bereiche (bei Mitgliedern nur die sichtbaren), sortiert */
  bereiche: Bereich[];
};

type Optionen = {
  auchUnsichtbare?: boolean;
  /** Zugriff nach Kursen (lib/zugang.ts): welche Themen diese Person sehen darf */
  zugang?: (themaId: string) => boolean;
  /** Kurse der Person (für Prüfungen); null/undefined = alle */
  kursIds?: Set<number> | null;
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
  const geprueft = fachSchema.safeParse(await jsonLesen(path.join(INHALTE_ORDNER, slug, "fach.json")));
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

function sichtbarkeit(id: string, ausDatei: boolean, schalter: Map<string, boolean>): Sichtbarkeit {
  const sichtbarAdmin = schalter.has(id) ? schalter.get(id)! : null;
  return { sichtbarDatei: ausDatei, sichtbarAdmin, sichtbar: sichtbarAdmin ?? ausDatei };
}

async function bereichAusOrdner(fach: string, thema: string, slug: string, schalter: Map<string, boolean>): Promise<Bereich | null> {
  const ordner = path.join(INHALTE_ORDNER, fach, thema, slug);
  try {
    await fs.access(path.join(ordner, "index.html"));
  } catch {
    return null; // ohne index.html ist es kein Bereich
  }
  const geprueft = bereichSchema.safeParse(await jsonLesen(path.join(ordner, "meta.json")));
  if (!geprueft.success) {
    console.warn(`[inhalte] ${fach}/${thema}/${slug}/meta.json fehlt oder ist fehlerhaft:`, geprueft.error?.issues);
    return null;
  }
  const m = geprueft.data;
  const id = `${fach}/${thema}/${slug}`;
  return {
    id,
    fach,
    thema,
    slug,
    titel: m.titel,
    beschreibung: m.beschreibung,
    symbol: m.symbol ?? null,
    reihenfolge: m.reihenfolge,
    ...sichtbarkeit(id, m.sichtbar, schalter),
  };
}

async function themaAusOrdner(fach: string, slug: string, schalter: Map<string, boolean>, { auchUnsichtbare = false }: Optionen): Promise<Thema | null> {
  const ordner = path.join(INHALTE_ORDNER, fach, slug);
  const roh = await jsonLesen(path.join(ordner, "thema.json"));
  if (roh === null) return null; // ohne thema.json ist es kein Thema
  const geprueft = themaSchema.safeParse(roh);
  if (!geprueft.success) {
    console.warn(`[inhalte] ${fach}/${slug}/thema.json ist fehlerhaft:`, geprueft.error.issues);
    return null;
  }
  const m = geprueft.data;
  const id = `${fach}/${slug}`;
  const alle = await Promise.all((await unterordner(ordner)).map((b) => bereichAusOrdner(fach, slug, b, schalter)));
  const bereiche = alle
    .filter((b): b is Bereich => b !== null && (auchUnsichtbare || b.sichtbar))
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.titel.localeCompare(b.titel, "de"));
  return {
    id,
    fach,
    slug,
    titel: m.titel,
    datum: m.datum,
    nachschlagen: m.nachschlagen,
    beschreibung: m.beschreibung,
    bereiche,
    ...sichtbarkeit(id, m.sichtbar, schalter),
  };
}

/** Sortierung: so wie die Themen drankommen, also nach Datum (ältestes zuerst), dann nach Titel. */
function themenSortieren(a: Thema, b: Thema) {
  if (a.datum !== b.datum) return a.datum < b.datum ? -1 : 1;
  return a.titel.localeCompare(b.titel, "de");
}

/** Ein Thema zählt für Mitglieder nur, wenn es sichtbar ist und mindestens einen sichtbaren Bereich hat. */
function fuerNutzerDa(t: Thema, auchUnsichtbare: boolean, zugang?: (id: string) => boolean) {
  if (zugang && !zugang(t.id)) return false;
  return auchUnsichtbare || (t.sichtbar && t.bereiche.length > 0);
}

/** Alle Themen eines Fachs. Unsichtbare nur, wenn auchUnsichtbare (für den Admin). */
export async function themenLesen(fach: string, optionen: Optionen = {}): Promise<Thema[]> {
  if (!SLUG.test(fach) || RESERVIERT.has(fach)) return [];
  const schalter = await adminSchalter();
  const themen = await Promise.all(
    (await unterordner(path.join(INHALTE_ORDNER, fach))).map((t) => themaAusOrdner(fach, t, schalter, optionen)),
  );
  return themen.filter((t): t is Thema => t !== null && fuerNutzerDa(t, optionen.auchUnsichtbare ?? false, optionen.zugang)).sort(themenSortieren);
}

/** Alle Fächer, jeweils mit ihren Themen. Fächer ohne (sichtbare) Themen werden ausgeblendet. */
export async function faecherLesen(optionen: Optionen = {}): Promise<(Fach & { themen: Thema[] })[]> {
  const slugs = (await unterordner(INHALTE_ORDNER)).filter((s) => !RESERVIERT.has(s));
  const faecher = await Promise.all(slugs.map(async (slug) => ({ ...(await fachAusOrdner(slug)), themen: await themenLesen(slug, optionen) })));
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

/** Ein einzelnes Thema mit seinen Bereichen, oder null wenn es das nicht gibt (oder es unsichtbar ist). */
export async function themaLesen(fach: string, slug: string, optionen: Optionen = {}): Promise<Thema | null> {
  if (!SLUG.test(fach) || !SLUG.test(slug) || RESERVIERT.has(fach)) return null;
  const thema = await themaAusOrdner(fach, slug, await adminSchalter(), optionen);
  if (!thema || !fuerNutzerDa(thema, optionen.auchUnsichtbare ?? false, optionen.zugang)) return null;
  return thema;
}

/** Ein Bereich samt Thema, oder null wenn es ihn nicht gibt (oder Thema/Bereich unsichtbar sind). */
export async function bereichLesen(
  fach: string,
  thema: string,
  bereich: string,
  optionen: Optionen = {},
): Promise<{ thema: Thema; bereich: Bereich } | null> {
  if (!SLUG.test(bereich)) return null;
  const t = await themaLesen(fach, thema, optionen);
  const b = t?.bereiche.find((x) => x.slug === bereich);
  return t && b ? { thema: t, bereich: b } : null;
}

/** Pfad zu einer Datei in einem Bereichs-Ordner – mit Schutz gegen "../"-Tricks. */
export function bereichDateiPfad(fach: string, thema: string, bereich: string, datei: string[]): string | null {
  if (![fach, thema, bereich].every((s) => SLUG.test(s))) return null;
  const basis = path.join(INHALTE_ORDNER, fach, thema, bereich);
  const ziel = path.normalize(path.join(basis, ...datei));
  if (!ziel.startsWith(basis + path.sep)) return null;
  // meta.json und versteckte Dateien werden nie ausgeliefert
  const name = path.basename(ziel);
  if (name === "meta.json" || name.startsWith(".")) return null;
  return ziel;
}

/** Pfad zur index.html eines Bereichs (für den Tutor). */
export function bereichIndexPfad(b: Bereich): string {
  return path.join(INHALTE_ORDNER, b.fach, b.thema, b.slug, "index.html");
}

/** Kürzel → Name aller Fächer (auch ohne sichtbare Themen), z. B. "mathematik" → "Mathematik" */
export async function fachNamen(): Promise<Map<string, string>> {
  const slugs = (await unterordner(INHALTE_ORDNER)).filter((s) => !RESERVIERT.has(s));
  const faecher = await Promise.all(slugs.map(fachAusOrdner));
  return new Map(faecher.map((f) => [f.slug, f.name]));
}
