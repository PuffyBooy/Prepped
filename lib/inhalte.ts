import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { themaSichtbarkeit } from "@/lib/db/schema";
import { dbStoffLaden, type DbSeiteKurz, type DbThema } from "@/lib/stoff";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import { technikZuerst, vorneZuerst, type Schulform } from "@/lib/schulform";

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
 * Dazu kommt Stoff, den Lehrkräfte im Browser anlegen (lib/stoff.ts, Baukasten): eigene Fächer, Themen und
 * Seiten aus Bausteinen. Die liegen in der Datenbank und werden hier eingemischt – gleiche Adressen, gleiche Regeln.
 */

// INHALTE_ORDNER (Umgebung) zeigt auf einen anderen Ordner – die Browser-Tests nehmen so ihre eigenen Test-Inhalte
// (tests/e2e/basis/inhalte). Wird beim Start gelesen, nicht beim Bauen.
export const INHALTE_ORDNER = process.env.INHALTE_ORDNER || path.join(process.cwd(), "inhalte");

// Ordnernamen: nur Kleinbuchstaben, Ziffern und Bindestriche. Das verhindert auch,
// dass jemand über die Adresse mit "../" aus dem Ordner ausbricht.
export const SLUG = /^[a-z0-9][a-z0-9-]*$/;

// Diese Adressen gehören der Seite selbst und können kein Fach sein.
export const RESERVIERT = new Set([
  "admin", "api", "konto", "login", "registrieren", "pruefungen", "suche", "wuensche", "chats", "fragen", "mitschriften", "merkzettel",
  "kurse", "unterricht", "abgaben", "einladung", "passwort-vergessen", "passwort-neu", "email-bestaetigen", "eltern", "datenschutz", "impressum", "nutzungsbedingungen", "anfrage", "e",
  // Etappe 6: öffentliche Seiten
  "demo", "hilfe", "preise", "funktionen", "so-funktionierts", "fuer-schulen", "faq", "kontakt", "presse", "schulen", "schule",
  // Ratgeber für Google (öffentlich)
  "ratgeber",
  // Etappe 8: Kurzlinks auf Gruppen (/g/<kurzid>) und die Gruppen selbst
  "g", "gruppen",
  // Etappe 11: Vokabeln & Verben (/sprachen/<fach>/<thema>)
  "sprachen",
  // Selbst bauen: „+ Hochladen“ → Lernseiten bauen (/hochladen, /hochladen/meins)
  "hochladen",
  // Wissenslandkarte (Schalter „wissenslandkarte“, /wissenslandkarte/<fach>)
  "wissenslandkarte",
  // Gemeinsam lernen: Lernräume (/r/<code>, Schalter „gemeinsam_lernen“)
  "r",
  // Für Eltern, Über uns, Zusammenarbeit & Sponsoring, öffentlicher Notenrechner (öffentliche Seiten)
  "fuer-eltern", "ueber-uns", "fuer-firmen", "kooperationen", "notenrechner",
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
  // true = nur für Demo-Konten (/demo) sichtbar. Alle anderen (auch Admin, Suche, Sitemap, Tutor) sehen es nie.
  nurDemo: z.boolean().default(false),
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
  /** datei = index.html aus dem Ordner, seite = Seite aus Bausteinen (Datenbank) */
  quelle: "datei" | "seite";
  seiteId: number | null;
  /** Unterordner im Thema (nur bei Bausteine-Seiten, sonst leer) */
  ordner: string;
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
  /** datei = Ordner inhalte/, db = im Browser angelegt */
  quelle: "datei" | "db";
  dbId: number | null;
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
  /** Nur in der Demo sichtbar (thema.json "nurDemo") – Datenbank-Themen nie */
  nurDemo: boolean;
  /** Die Bereiche (bei Mitgliedern nur die sichtbaren), sortiert */
  bereiche: Bereich[];
};

type Optionen = {
  auchUnsichtbare?: boolean;
  /** Zugriff nach Kursen (lib/zugang.ts): welche Themen diese Person sehen darf */
  zugang?: (themaId: string) => boolean;
  /** Kurse der Person (für Prüfungen); null/undefined = alle */
  kursIds?: Set<number> | null;
  /** auch Fächer ohne Themen (für den Admin, z. B. gerade angelegte Fächer) */
  auchLeere?: boolean;
  /** Schulform der Person (lib/schulform.ts): sortiert nur vor, z. B. Informatik-Fächer zuerst an HTL/HAK */
  schulform?: Schulform | null;
  /** true = Person ist in einer Demo: dann zählen auch Themen mit "nurDemo". Sonst bleiben die unsichtbar (für alle, auch den Admin). */
  demo?: boolean;
};

/**
 * Leistung: Der Ordner inhalte/ ändert sich nur mit einem neuen Deploy (neuer Container). In Produktion merken wir
 * uns deshalb, was schon von der Platte gelesen wurde – das spart bei jedem Seitenaufruf Dutzende Dateizugriffe.
 */
const DATEIEN_MERKEN = process.env.NODE_ENV === "production";
const gemerkt = new Map<string, Promise<unknown>>();
function merken<T>(schluessel: string, laden: () => Promise<T>): Promise<T> {
  if (!DATEIEN_MERKEN) return laden();
  if (!gemerkt.has(schluessel)) gemerkt.set(schluessel, laden());
  return gemerkt.get(schluessel) as Promise<T>;
}

async function jsonLesen(datei: string): Promise<unknown | null> {
  return merken(`json:${datei}`, async () => {
    try {
      return JSON.parse(await fs.readFile(datei, "utf8"));
    } catch {
      return null;
    }
  });
}

async function unterordner(ordner: string): Promise<string[]> {
  return merken(`ordner:${ordner}`, async () => {
    try {
      const eintraege = await fs.readdir(ordner, { withFileTypes: true });
      return eintraege.filter((e) => e.isDirectory() && SLUG.test(e.name)).map((e) => e.name);
    } catch {
      return [];
    }
  });
}

async function gibtEs(datei: string): Promise<boolean> {
  return merken(`da:${datei}`, () =>
    fs.access(datei).then(
      () => true,
      () => false,
    ),
  );
}

function ersterBuchstabeGross(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1).replace(/-/g, " ");
}

async function fachAusOrdner(slug: string): Promise<Fach> {
  const geprueft = fachSchema.safeParse(await jsonLesen(path.join(INHALTE_ORDNER, slug, "fach.json")));
  const ausDb = (await dbStoffLaden()).faecher.find((f) => f.slug === slug);
  return {
    slug,
    name: geprueft.success ? geprueft.data.name : (ausDb?.name ?? ersterBuchstabeGross(slug)),
    symbol: geprueft.success ? (geprueft.data.symbol ?? null) : null,
    reihenfolge: geprueft.success ? (geprueft.data.reihenfolge ?? 100) : 100,
  };
}

/** Sichtbarkeits-Schalter des Admins – pro Anfrage einmal lesen (sonst einmal je Fach und je Aufruf von faecherLesen) */
const adminSchalter = cache(async (): Promise<Map<string, boolean>> => {
  const zeilen = await db.select().from(themaSichtbarkeit);
  return new Map(zeilen.map((z) => [z.themaId, z.sichtbar]));
});

function sichtbarkeit(id: string, ausDatei: boolean, schalter: Map<string, boolean>): Sichtbarkeit {
  const sichtbarAdmin = schalter.has(id) ? schalter.get(id)! : null;
  return { sichtbarDatei: ausDatei, sichtbarAdmin, sichtbar: sichtbarAdmin ?? ausDatei };
}

async function bereichAusOrdner(fach: string, thema: string, slug: string, schalter: Map<string, boolean>): Promise<Bereich | null> {
  const ordner = path.join(INHALTE_ORDNER, fach, thema, slug);
  if (!(await gibtEs(path.join(ordner, "index.html")))) return null; // ohne index.html ist es kein Bereich
  const geprueft = bereichSchema.safeParse(await jsonLesen(path.join(ordner, "meta.json")));
  if (!geprueft.success) {
    console.warn(`[inhalte] ${fach}/${thema}/${slug}/meta.json fehlt oder ist fehlerhaft:`, geprueft.error?.issues);
    return null;
  }
  const m = geprueft.data;
  const id = `${fach}/${thema}/${slug}`;
  return {
    id,
    quelle: "datei",
    seiteId: null,
    ordner: "",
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

function bereichAusSeite(fach: string, thema: string, s: DbSeiteKurz, schalter: Map<string, boolean>, versatz: number): Bereich {
  const id = `${fach}/${thema}/${s.slug}`;
  return {
    id,
    quelle: "seite",
    seiteId: s.id,
    ordner: s.ordner,
    fach,
    thema,
    slug: s.slug,
    titel: s.titel,
    beschreibung: s.beschreibung,
    symbol: null,
    reihenfolge: s.reihenfolge + versatz,
    ...sichtbarkeit(id, s.sichtbar, schalter),
  };
}

function bereicheSortieren(alle: Bereich[], auchUnsichtbare: boolean) {
  return alle
    .filter((b) => auchUnsichtbare || b.sichtbar)
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.titel.localeCompare(b.titel, "de"));
}

/** Seiten aus Bausteinen eines Themas (die nicht mit einem Ordner gleich heißen) */
async function dbBereiche(fach: string, thema: string, schalter: Map<string, boolean>, belegt: Set<string>, versatz: number) {
  const seiten = (await dbStoffLaden()).seitenNachThema.get(`${fach}/${thema}`) ?? [];
  return seiten.filter((s) => SLUG.test(s.slug) && !belegt.has(s.slug)).map((s) => bereichAusSeite(fach, thema, s, schalter, versatz));
}

async function themaAusDb(t: DbThema, schalter: Map<string, boolean>, { auchUnsichtbare = false }: Optionen): Promise<Thema> {
  const id = `${t.fach}/${t.slug}`;
  return {
    id,
    quelle: "db",
    dbId: t.id,
    fach: t.fach,
    slug: t.slug,
    titel: t.titel,
    datum: /^\d{4}-\d{2}-\d{2}$/.test(t.datum) ? t.datum : "2000-01-01",
    nachschlagen: t.nachschlagen,
    nurDemo: false,
    beschreibung: t.beschreibung,
    bereiche: bereicheSortieren(await dbBereiche(t.fach, t.slug, schalter, new Set(), 0), auchUnsichtbare),
    ...sichtbarkeit(id, t.sichtbar, schalter),
  };
}

async function themaAusOrdner(fach: string, slug: string, schalter: Map<string, boolean>, { auchUnsichtbare = false, demo = false }: Optionen): Promise<Thema | null> {
  const ordner = path.join(INHALTE_ORDNER, fach, slug);
  const roh = await jsonLesen(path.join(ordner, "thema.json"));
  if (roh === null) return null; // ohne thema.json ist es kein Thema
  const geprueft = themaSchema.safeParse(roh);
  if (!geprueft.success) {
    console.warn(`[inhalte] ${fach}/${slug}/thema.json ist fehlerhaft:`, geprueft.error.issues);
    return null;
  }
  const m = geprueft.data;
  // Nur-Demo-Themen gibt es außerhalb einer Demo schlicht nicht (keine Liste, keine Adresse, keine Suche)
  if (m.nurDemo && !demo) return null;
  const id = `${fach}/${slug}`;
  const ordnerNamen = await unterordner(ordner);
  const ausDateien = (await Promise.all(ordnerNamen.map((b) => bereichAusOrdner(fach, slug, b, schalter)))).filter((b): b is Bereich => b !== null);
  // Seiten aus dem Baukasten kommen nach den Seiten aus Dateien
  const ausDb = await dbBereiche(fach, slug, schalter, new Set(ordnerNamen), 1000);
  const bereiche = bereicheSortieren([...ausDateien, ...ausDb], auchUnsichtbare);
  return {
    id,
    quelle: "datei",
    dbId: null,
    fach,
    slug,
    titel: m.titel,
    datum: m.datum,
    nachschlagen: m.nachschlagen,
    nurDemo: m.nurDemo,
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
  const ausDateien = (
    await Promise.all((await unterordner(path.join(INHALTE_ORDNER, fach))).map((t) => themaAusOrdner(fach, t, schalter, optionen)))
  ).filter((t): t is Thema => t !== null);
  const belegt = new Set(ausDateien.map((t) => t.slug));
  const ausDb = await Promise.all(
    (await dbStoffLaden()).themen.filter((t) => t.fach === fach && SLUG.test(t.slug) && !belegt.has(t.slug)).map((t) => themaAusDb(t, schalter, optionen)),
  );
  return [...ausDateien, ...ausDb].filter((t) => fuerNutzerDa(t, optionen.auchUnsichtbare ?? false, optionen.zugang)).sort(themenSortieren);
}

/**
 * Hat ein Fach-Ordner mindestens ein Thema, das nicht "nurDemo" ist (oder gar keine Themen – leer angelegt)?
 * Ein Ordner, der NUR Demo-Themen enthält, ist außerhalb der Demo kein Fach.
 */
async function ordnerAuchOhneDemo(fach: string): Promise<boolean> {
  return merken(`ohneDemo:${fach}`, async () => {
    const themen = await unterordner(path.join(INHALTE_ORDNER, fach));
    let nurDemo = 0;
    for (const t of themen) {
      const roh = await jsonLesen(path.join(INHALTE_ORDNER, fach, t, "thema.json"));
      if (roh === null) continue;
      const g = themaSchema.safeParse(roh);
      if (g.success && g.data.nurDemo) nurDemo++;
      else return true;
    }
    return nurDemo === 0;
  });
}

/** Alle Fach-Kürzel: Ordner in inhalte/ und im Browser angelegte Fächer. Ordner mit nur Demo-Themen nur in der Demo. */
async function alleFachSlugs(demo = false) {
  const d = await dbStoffLaden();
  const ausDb = new Set([...d.faecher.map((f) => f.slug), ...d.themen.map((t) => t.fach)]);
  const ordner = await unterordner(INHALTE_ORDNER);
  const ausOrdner = demo ? ordner : (await Promise.all(ordner.map(async (o) => ((await ordnerAuchOhneDemo(o)) || ausDb.has(o) ? o : null)))).filter((o): o is string => o !== null);
  const slugs = new Set([...ausOrdner, ...ausDb]);
  return [...slugs].filter((s) => SLUG.test(s) && !RESERVIERT.has(s));
}

/** Alle Fächer, jeweils mit ihren Themen. Fächer ohne (sichtbare) Themen werden ausgeblendet. */

export async function faecherLesen(optionen: Optionen = {}): Promise<(Fach & { themen: Thema[] })[]> {
  const slugs = await alleFachSlugs(optionen.demo);
  const faecher = await Promise.all(slugs.map(async (slug) => ({ ...(await fachAusOrdner(slug)), themen: await themenLesen(slug, optionen) })));
  const sortiert = faecher
    .filter((f) => f.themen.length > 0 || optionen.auchLeere)
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.name.localeCompare(b.name, "de"));
  if (!technikZuerst(optionen.schulform)) return sortiert;
  // HTL/HAK: Informatik-Fächer nach vorn (stabil, es fällt nichts weg)
  const informatik = new Set(
    (await Promise.all(sortiert.map(async (f) => ((await fachTypLesen(f)).typ === "informatik" ? f.slug : null)))).filter((s): s is string => s !== null),
  );
  return vorneZuerst(sortiert, (f) => informatik.has(f.slug));
}

/** Ein Fach. In der Demo { demo: true } übergeben, sonst gibt es Fächer mit nur Demo-Themen nicht. */
export async function fachLesen(slug: string, { demo = false }: { demo?: boolean } = {}): Promise<Fach | null> {
  if (!SLUG.test(slug) || RESERVIERT.has(slug)) return null;
  if (!(await alleFachSlugs(demo)).includes(slug)) return null;
  return fachAusOrdner(slug);
}

/** Ein einzelnes Thema mit seinen Bereichen, oder null wenn es das nicht gibt (oder es unsichtbar ist). */
export async function themaLesen(fach: string, slug: string, optionen: Optionen = {}): Promise<Thema | null> {
  if (!SLUG.test(fach) || !SLUG.test(slug) || RESERVIERT.has(fach)) return null;
  const schalter = await adminSchalter();
  let thema = await themaAusOrdner(fach, slug, schalter, optionen);
  if (!thema) {
    const t = (await dbStoffLaden()).themen.find((x) => x.fach === fach && x.slug === slug);
    if (t) thema = await themaAusDb(t, schalter, optionen);
  }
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
  const slugs = await alleFachSlugs();
  const faecher = await Promise.all(slugs.map(fachAusOrdner));
  return new Map(faecher.map((f) => [f.slug, f.name]));
}
