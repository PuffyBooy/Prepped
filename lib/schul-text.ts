/** Reine Text-Hilfen für Schulen – ohne Datenbank, auch für Skripte (scripts/schulverzeichnis.ts). */

/** URL-Teil aus einem Namen: „BRG Wien 18, Schopenhauerstraße“ → „brg-wien-18-schopenhauerstrasse“ */
export function slugAus(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

