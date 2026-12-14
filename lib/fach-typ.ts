import type { CSSProperties } from "react";
import { FACH_FARBEN, type FachFarbe } from "@/lib/stile/faecher";

/**
 * Etappe 10: Fach-Typen. Jedes Fach gehört zu einem Typ; der bestimmt auf Lernseiten die Akzentfarbe und die
 * Standard-Ansicht (lib/ansichten.ts). Spätere Etappen hängen hier eigene Übungstypen an (Sprachen, Mathe).
 *
 * Der Typ wird aus dem Fachnamen abgeleitet (fachTypAusName); Admin und Lehrkräfte können ihn ändern
 * (Tabelle fach_typ, lib/fach-typ-speicher.ts). Diese Datei läuft im Browser und am Server.
 */

export const FACH_TYPEN = ["sprache", "mathe_naturwiss", "informatik", "text_gesellschaft", "sonstiges"] as const;
export type FachTyp = (typeof FACH_TYPEN)[number];

export const FACH_TYP_NAME: Record<FachTyp, string> = {
  sprache: "Sprache",
  mathe_naturwiss: "Mathe & Naturwissenschaften",
  informatik: "Informatik & Technik",
  text_gesellschaft: "Text & Gesellschaft",
  sonstiges: "Sonstiges",
};

export function istFachTyp(s: unknown): s is FachTyp {
  return typeof s === "string" && (FACH_TYPEN as readonly string[]).includes(s);
}

/**
 * Wortanfänge (klein, ohne Umlaute), an denen der Typ erkannt wird – das erste passende Wort im Namen gewinnt; bei einem
 * Wort gewinnt die erste passende Liste (Informatik steht vorn, damit „Wirtschaftsinformatik“ nicht als „wirtschaft“ zählt).
 * HTL/HAK-Kürzel (sew, pos, dbi, nvs, itp) nur als ganzes Wort.
 */
const WOERTER: [FachTyp, string[]][] = [
  ["informatik", ["informatik", "wirtschaftsinformatik", "programmier", "softwareentwicklung", "software", "sew", "pos", "datenbank", "dbi", "insy", "informationssystem", "netzwerk", "nvs", "itp", "medientechnik", "coding"]],
  ["sprache", ["deutsch", "englisch", "spanisch", "latein", "franzoesisch", "italienisch", "russisch", "griechisch", "portugiesisch", "tuerkisch", "kroatisch", "bosnisch", "serbisch", "slowenisch", "tschechisch", "polnisch", "ungarisch", "chinesisch", "japanisch", "arabisch", "english", "french", "spanish", "sprache"]],
  ["mathe_naturwiss", ["mathe", "physik", "chemie", "geometrie", "naturwissenschaft", "rechnungswesen", "statistik", "math"]],
  ["text_gesellschaft", ["geschichte", "geografie", "geographie", "erdkunde", "bio", "religion", "ethik", "philosophie", "psychologie", "politik", "politische", "sozialkunde", "wirtschaft", "recht", "gesellschaft", "literatur", "umweltkunde", "gwk", "gw"]],
];

function normal(s: string) {
  return s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

/** Typ aus dem Fachnamen (oder Slug): „Deutsch“ → sprache, „Physik“ → mathe_naturwiss, „SEW“ → informatik, „Geschichte“ → text_gesellschaft */
export function fachTypAusName(name: string): FachTyp {
  const woerter = normal(name).split(/[^a-z0-9]+/).filter(Boolean);
  for (const w of woerter) {
    for (const [typ, liste] of WOERTER) {
      // kurze Kürzel (gw, gwk) nur als ganzes Wort, sonst Wortanfang („Biologie“, „Mathematik“)
      if (liste.some((x) => (x.length <= 3 && x !== "bio" ? w === x : w.startsWith(x)))) return typ;
    }
  }
  return "sonstiges";
}

/**
 * Akzentfarbe je Typ – eine der vorhandenen Fachfarben (lib/stile/faecher.ts, Kontrast ≥ 4,5 : 1 geprüft):
 * Sprachen Petrol, Mathe/Naturwissenschaften Blau, Informatik & Technik Grün, Text/Gesellschaft Ocker, Sonstiges Violett.
 */
export const FACH_TYP_FARBE: Record<FachTyp, FachFarbe> = {
  sprache: FACH_FARBEN.englisch,
  mathe_naturwiss: FACH_FARBEN.mathematik,
  informatik: FACH_FARBEN.biologie,
  text_gesellschaft: FACH_FARBEN.geschichte,
  sonstiges: FACH_FARBEN.informatik,
};

/** CSS-Variablen der Akzentfarbe (wie fachStil: --fach-hell/--fach-dunkel, die Umschaltung macht .fach-farbe) */
export function fachTypStil(typ: FachTyp): CSSProperties {
  const f = FACH_TYP_FARBE[typ];
  return { "--fach-hell": f.hell, "--fach-dunkel": f.dunkel } as CSSProperties;
}
