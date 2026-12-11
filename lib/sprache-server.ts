import "server-only";
import { headers } from "next/headers";
import { ausAdresse, istSprache, SPRACH_HEADER, STANDARD_SPRACHE, type Sprachdatei, type Sprache } from "@/lib/sprache";

/**
 * Sprache der aktuellen Anfrage (lib/sprache.ts): proxy.ts setzt sie für Adressen mit Sprach-Vorsilbe (/en/…).
 * Ohne Vorsilbe Deutsch.
 */
export async function spracheAktuell(): Promise<Sprache> {
  const wert = (await headers()).get(SPRACH_HEADER);
  return istSprache(wert) ? wert : STANDARD_SPRACHE;
}

/** Texte für die aktuelle Sprache aus einer Sprachdatei { de: {...}, en: {...} } (Sprachdatei in lib/sprache.ts) */
export async function texteFuer<T>(texte: Sprachdatei<T>): Promise<T> {
  return texte[await spracheAktuell()];
}

/** Deutscher Pfad der aufgerufenen Seite (/en/pricing → /preise), ohne Query – für Sprach-Umschalter und hreflang */
export async function seitenPfad(): Promise<string> {
  const roh = (await headers()).get("x-prepped-pfad") ?? "/";
  const pfad = roh.split(/[?#]/)[0] || "/";
  return ausAdresse(pfad)?.dePfad ?? pfad;
}
