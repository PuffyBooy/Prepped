import { pfadFuer, SPRACH_CODES, type Sprachdatei, type Sprache } from "@/lib/sprache";
import type { RatgeberArtikel } from "./typ";
import schularbeitVorbereiten from "./artikel/schularbeit-vorbereiten";
import zentralmaturaMathematik from "./artikel/zentralmatura-mathematik";
import maturaLernplan from "./artikel/matura-lernplan";
import matura2027Aenderungen from "./artikel/matura-2027-aenderungen";
import muendlicheMatura from "./artikel/muendliche-matura";
import kompensationspruefung from "./artikel/kompensationspruefung";
import deutschMaturaTextsorten from "./artikel/deutsch-matura-textsorten";
import maturaEnglischWriting from "./artikel/matura-englisch-writing";
import notenschluesselSchularbeit from "./artikel/notenschluessel-schularbeit";
import nachpruefungLernen from "./artikel/nachpruefung-lernen";
import nachhilfeKosten from "./artikel/nachhilfe-kosten";
import lernkartenLernen from "./artikel/lernkarten-lernen";
import vokabelnLernen from "./artikel/vokabeln-lernen";
import pruefungsangst from "./artikel/pruefungsangst";
import ausMitschriftLernen from "./artikel/aus-mitschrift-lernen";
import kiZumLernen from "./artikel/ki-zum-lernen";
import mathematik from "./artikel/mathematik";
import englisch from "./artikel/englisch";
import deutsch from "./artikel/deutsch";
import latein from "./artikel/latein";
import franzoesisch from "./artikel/franzoesisch";
import biologie from "./artikel/biologie";
import spacedRepetition from "./en/spaced-repetition";
import activeRecall from "./en/active-recall";
import studyForATestInAWeek from "./en/study-for-a-test-in-a-week";
import examAnxiety from "./en/exam-anxiety";
import learnVocabularyFast from "./en/learn-vocabulary-fast";
import studyWithAi from "./en/study-with-ai-without-cheating";
import notesToFlashcards from "./en/notes-to-flashcards";

/**
 * Ratgeber pro Sprache: Jede Sprache hat ihre eigenen Artikel (eigene Texte zu den Suchfragen in dieser Sprache, keine
 * Übersetzungen). Deutsch: lib/ratgeber/artikel/, Englisch: lib/ratgeber/en/. Gibt es denselben Artikel in beiden
 * Sprachen, trägt der englische Artikel `gegenstueck` (Slug des deutschen).
 */

export const ARTIKEL: RatgeberArtikel[] = [
  schularbeitVorbereiten,
  zentralmaturaMathematik,
  maturaLernplan,
  matura2027Aenderungen,
  muendlicheMatura,
  kompensationspruefung,
  deutschMaturaTextsorten,
  maturaEnglischWriting,
  lernkartenLernen,
  vokabelnLernen,
  pruefungsangst,
  ausMitschriftLernen,
  kiZumLernen,
  notenschluesselSchularbeit,
  nachpruefungLernen,
  nachhilfeKosten,
  mathematik,
  englisch,
  deutsch,
  latein,
  franzoesisch,
  biologie,
];

/** Englische Artikel (/en/guides/<slug>) */
export const ARTIKEL_EN: RatgeberArtikel[] = [
  spacedRepetition,
  activeRecall,
  studyForATestInAWeek,
  examAnxiety,
  learnVocabularyFast,
  studyWithAi,
  notesToFlashcards,
];

const LISTEN: Sprachdatei<RatgeberArtikel[]> = { de: ARTIKEL, en: ARTIKEL_EN };

/** Alle Artikel einer Sprache */
export function artikelListe(sprache: Sprache): RatgeberArtikel[] {
  return LISTEN[sprache];
}

/** Artikel einer Sprache nach Slug (in einer anderen Sprache gibt es ihn nicht: undefined → 404) */
export function artikelIn(sprache: Sprache, slug: string): RatgeberArtikel | undefined {
  return LISTEN[sprache].find((a) => a.slug === slug);
}

/** Deutscher Artikel nach Slug */
export function artikel(slug: string): RatgeberArtikel | undefined {
  return artikelIn("de", slug);
}

/** Der passende Artikel in einer anderen Sprache (über `gegenstueck`, in beide Richtungen) */
export function gegenstueckIn(sprache: Sprache, a: RatgeberArtikel): RatgeberArtikel | undefined {
  const liste = LISTEN[sprache];
  if (liste.includes(a)) return a;
  return liste.find((x) => (a.gegenstueck && x.slug === a.gegenstueck) || x.gegenstueck === a.slug);
}

/**
 * Fassungen eines Artikels: Sprache → Adresse (/ratgeber/<slug>, /en/guides/<slug>), nur Sprachen, in denen es ihn
 * gibt. Für hreflang (oeffentlicheSeite), Sprach-Hinweis und Umschalter (OeffentlicherRahmen) und die Sitemap.
 */
export function artikelFassungen(a: RatgeberArtikel): Partial<Record<Sprache, string>> {
  const aus: Partial<Record<Sprache, string>> = {};
  for (const s of SPRACH_CODES) {
    const g = gegenstueckIn(s, a);
    const p = g && pfadFuer(s, `/ratgeber/${g.slug}`);
    if (p) aus[s] = p;
  }
  return aus;
}
