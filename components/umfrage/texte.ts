/**
 * Sprachdatei (lib/sprache.ts) für das Aktive Feedback (components/umfrage/*). Fragen und Chips kommen auf Deutsch aus
 * lib/umfragen-stellen.ts; die englische Fassung steht hier (stelleText). Stellen nur für Lehrkräfte bleiben Deutsch.
 */
import type { Sprache, Sprachdatei } from "@/lib/sprache";
import { GESICHTER, stelleInfo, type UmfrageStelle, type UmfrageStelleInfo } from "@/lib/umfragen-stellen";

const de = {
  hilfreichFrage: "Hilfreich?",
  hilfreich: "Hilfreich",
  nichtHilfreich: "Nicht hilfreich",
  danke: "Danke!",
  dankeSehr: "Danke! Das hilft uns sehr.",
  schliessen: "Schließen",
  garNicht: "gar nicht",
  sehrGern: "sehr gern",
  amMeisten: "Was gefällt dir am meisten?",
  wasGut: "Was war gut?",
  freiwillig: "freiwillig",
  warum: "Magst du kurz sagen, warum?",
  ueberspringen: "Überspringen",
  schicken: "Schicken",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    hilfreichFrage: "Helpful?",
    hilfreich: "Helpful",
    nichtHilfreich: "Not helpful",
    danke: "Thanks!",
    dankeSehr: "Thanks! That really helps us.",
    schliessen: "Close",
    garNicht: "not at all",
    sehrGern: "very likely",
    amMeisten: "What do you like most?",
    wasGut: "What was good?",
    freiwillig: "optional",
    warum: "Want to tell us why?",
    ueberspringen: "Skip",
    schicken: "Send",
  },
};

type StelleEn = { frage: string; nachfrage: string; gruende?: Record<string, string>; gutGruende?: Record<string, string> };

/** Englische Texte der Stellen (Schlüssel wie in lib/umfragen-stellen.ts) */
const STELLEN_EN: Partial<Record<UmfrageStelle, StelleEn>> = {
  uebung: {
    frage: "How was this exercise?",
    nachfrage: "What wasn't right?",
    gruende: { zu_schwer: "too hard", zu_leicht: "too easy", fehler: "has mistakes", unklar: "unclear" },
    gutGruende: { passt: "just right", wie_pruefung: "like the real exam" },
  },
  tutor: {
    frage: "Was the answer helpful?",
    nachfrage: "What was missing?",
    gruende: { falsch: "wrong", nicht_verstanden: "didn't understand", zu_lang: "too long", zu_kurz: "too short", thema_verfehlt: "missed the question" },
    gutGruende: { verstanden: "I get it now", gut_erklaert: "well explained", schnell: "helped quickly" },
  },
  abgabe: {
    frage: "How easy was handing it in?",
    nachfrage: "What was a hassle?",
    gruende: { foto: "uploading the photo/file", nicht_gefunden: "hard to find", langsam: "slow", unklar: "not sure if it worked" },
  },
  lernkarten: {
    frage: "Did this round help you study?",
    nachfrage: "What wasn't right?",
    gruende: { zu_schwer: "too hard", zu_leicht: "too easy", fehler: "mistakes on cards", zu_viele: "too many cards" },
  },
  probe: {
    frage: "How well did the practice test prepare you?",
    nachfrage: "What wasn't right?",
    gruende: { anders: "different from the real one", zu_schwer: "too hard", zu_leicht: "too easy", bewertung: "unfair marking" },
  },
  tour: {
    frage: "Can you find your way around Prepped?",
    nachfrage: "Where are you stuck?",
    gruende: { menue: "menu unclear", zu_viel: "too much at once", nichts_gefunden: "can't find my content" },
  },
  empfehlung: {
    frage: "How likely are you to recommend Prepped to a friend?",
    nachfrage: "What do you miss most?",
  },
};

/** stelleInfo (lib/umfragen-stellen.ts) mit den Texten in der Sprache der Seite */
export function stelleText(stelle: UmfrageStelle, sprache: Sprache): UmfrageStelleInfo {
  const info = stelleInfo(stelle);
  const en = sprache === "en" ? STELLEN_EN[stelle] : undefined;
  if (!en) return info;
  return {
    ...info,
    frage: en.frage,
    nachfrage: en.nachfrage,
    gruende: info.gruende.map((g) => ({ ...g, text: en.gruende?.[g.schluessel] ?? g.text })),
    gutGruende: info.gutGruende?.map((g) => ({ ...g, text: en.gutGruende?.[g.schluessel] ?? g.text })),
  };
}

const GESICHTER_EN: Record<number, string> = { 1: "not good", 2: "okay", 3: "good" };

/** GESICHTER (lib/umfragen-stellen.ts) mit Text in der Sprache der Seite */
export function gesichter(sprache: Sprache) {
  return GESICHTER.map((g) => ({ ...g, text: sprache === "de" ? g.text : (GESICHTER_EN[g.wert] ?? g.text) }));
}
