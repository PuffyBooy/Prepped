import type { Sprache } from "@/lib/sprache";
import type { RatgeberArtikel } from "./typ";
import { artikelIn, gegenstueckIn } from "./index";

/**
 * Schalter ratgeber_karten: Welche Ratgeber-Artikel passen unten auf eine Lernseite? Reine Funktion ohne KI und ohne
 * Datenbank (Einheitstest: tests/einheit/ratgeber-passend.ts). Reihenfolge der Gründe:
 *   1. nächste Prüfung zu diesem Thema (Matura → Fach-Matura-Artikel + Lernplan, Schularbeit/Test → Vorbereiten)
 *   2. Fach-Seite des Ratgebers (Mathematik, Deutsch, Englisch, Latein, Französisch, Biologie – auch „mathe“, „bu“ …)
 *   3. Art der Seite (Lernkarten → Lernkarten lernen; Vokabeln oder Lernkarten in einer Sprache → Vokabeln lernen)
 *   4. bei einer Schularbeit noch der Notenschlüssel
 *   5. allgemein: Schularbeit vorbereiten, aus der Mitschrift lernen, KI zum Lernen
 * Höchstens 3, keine Doppelten, gleiche Eingabe = gleiche Reihenfolge. Englisch: dieselben Gründe, jeweils das
 * englische Gegenstück (gegenstueck); Fach-Seiten gibt es dort nicht, aufgefüllt mit englischen Lern-Tipps.
 */

export type PassendEingabe = {
  fach: { slug: string; name?: string };
  /** nächste Prüfung mit diesem Thema (lib/stile/seite.ts SeitenInfo.pruefung) */
  pruefung?: { art: string; titel: string } | null;
  /** Art der Seite (lib/stile/seite.ts SeitenArt) und ihr Slug (z. B. „vokabeln“) */
  bereich?: { art: string; slug?: string };
  sprache: Sprache;
};

export const HOECHSTENS = 3;

/** Fach-Slug (oder Name) → Slug der Fach-Seite im Ratgeber (art „fach“), sonst null */
export function fachArtikelSlug(fach: { slug: string; name?: string }): string | null {
  for (const roh of [fach.slug, fach.name ?? ""]) {
    const s = roh
      .toLowerCase()
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .trim();
    if (!s) continue;
    if (/^(mathe|mathematik|math|am$|m$)/.test(s)) return "mathematik";
    if (/^(deutsch|d$)/.test(s)) return "deutsch";
    if (/^(englisch|english|e$)/.test(s)) return "englisch";
    if (/^(latein|lat$|l$)/.test(s)) return "latein";
    if (/^(franzoesisch|franz|f$)/.test(s)) return "franzoesisch";
    if (/^(biologie|bio|bu$)/.test(s)) return "biologie";
  }
  return null;
}

/** Sprach-Fach (für Vokabeln statt allgemeiner Lernkarten) */
function istSprachFach(fach: { slug: string; name?: string }): boolean {
  const f = fachArtikelSlug(fach);
  if (f === "englisch" || f === "latein" || f === "franzoesisch") return true;
  return /^(spanisch|italienisch|russisch|griechisch|altgriechisch|tschechisch|kroatisch|slowenisch)/i.test(`${fach.slug} ${fach.name ?? ""}`.trim());
}

/** Fach-Matura-Artikel (nur wo es einen gibt) */
const MATURA_FACH: Record<string, string> = {
  mathematik: "zentralmatura-mathematik",
  deutsch: "deutsch-matura-textsorten",
  englisch: "matura-englisch-writing",
};

const ALLGEMEIN = ["schularbeit-vorbereiten", "aus-mitschrift-lernen", "ki-zum-lernen"];
/** Auffüllen auf Englisch (dort gibt es keine Fach-Seiten) */
const ALLGEMEIN_EN = ["study-for-a-test-in-a-week", "active-recall", "spaced-repetition", "notes-to-flashcards"];

/** Deutsche Slugs in Reihenfolge der Gründe (mit Doppelten, ungekürzt) */
export function passendeSlugs(e: Omit<PassendEingabe, "sprache">): string[] {
  const aus: string[] = [];
  const fach = fachArtikelSlug(e.fach);
  const p = e.pruefung;
  const matura = Boolean(p && (/matura/i.test(p.art) || /matura|srdp|klausur/i.test(p.titel)));
  if (p) {
    if (matura) {
      if (fach && MATURA_FACH[fach]) aus.push(MATURA_FACH[fach]);
      aus.push("matura-lernplan");
    } else if (p.art === "Schularbeit" || p.art === "Test" || /schularbeit|test/i.test(p.titel)) {
      aus.push("schularbeit-vorbereiten");
    }
  }
  if (fach) aus.push(fach);
  const art = e.bereich?.art;
  if (e.bereich?.slug === "vokabeln" || (art === "lernkarten" && istSprachFach(e.fach))) aus.push("vokabeln-lernen");
  else if (art === "lernkarten") aus.push("lernkarten-lernen");
  if (p && !matura && (p.art === "Schularbeit" || /schularbeit/i.test(p.titel))) aus.push("notenschluessel-schularbeit");
  aus.push(...ALLGEMEIN);
  return aus;
}

/** Die passenden Artikel (höchstens 3) in der Sprache der Person */
export function passendeArtikel(e: PassendEingabe): RatgeberArtikel[] {
  const gesehen = new Set<string>();
  const aus: RatgeberArtikel[] = [];
  const dazu = (a: RatgeberArtikel | undefined) => {
    if (!a || gesehen.has(a.slug) || aus.length >= HOECHSTENS) return;
    gesehen.add(a.slug);
    aus.push(a);
  };
  for (const slug of passendeSlugs(e)) {
    const de = artikelIn("de", slug);
    dazu(de && (e.sprache === "de" ? de : gegenstueckIn(e.sprache, de)));
  }
  if (e.sprache !== "de") for (const slug of ALLGEMEIN_EN) dazu(artikelIn(e.sprache, slug));
  return aus;
}
