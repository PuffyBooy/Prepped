/** Sprachdatei (lib/sprache.ts) für Admin → Stoff (Zuordnung & Stufen) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Zuordnung & Stufen",
  allgemeinTitel: "Allgemeiner Stoff",
  allgemeinA: " gehört niemandem. Mit einer ",
  stufeWort: "Stufe",
  allgemeinB:
    " sehen ihn alle Klassen dieser Stufe und die späteren Stufen (zum Wiederholen); ohne Stufe sieht ihn jeder. Lehrkräfte markieren ihn in ihren Kursen als „Im Unterricht“ und schlagen Änderungen vor.",
  lehrkraftTitel: "Stoff einer Lehrkraft",
  lehrkraftText: " sehen nur die Kurse, denen sie ihn zuweist – oder alle, wenn du „für alle“ anhakst.",
  stufeFach: (fach: string) => `Stufe für den ganzen allgemeinen Stoff in ${fach}`,
  stufeFachLeer: "– ganzes Fach: Stufe –",
  fachZuordnen: (fach: string) => `Ganzes Fach ${fach} zuordnen`,
  spalteThema: "Thema",
  spalteGehoert: "Gehört",
  spalteStufe: "Stufe",
  spalteUnterricht: "Im Unterricht bei",
  spalteFuerAlle: "Für alle",
  lehrkraftFuer: (titel: string) => `Lehrkraft für ${titel}`,
  stufeFuer: (titel: string) => `Stufe für ${titel}`,
  alle: "alle",
  kurs: (k: number) => `Kurs ${k}`,
  allgemein: "allgemein",
  // StoffZeile.tsx
  fachFrage: (n: number, neu: boolean) => `Alle ${n} Themen dieses Fachs ${neu ? "dieser Lehrkraft geben" : "freigeben (niemandem zuordnen)"}?`,
  fachZuordnenLeer: "– ganzes Fach zuordnen –",
  niemand: "niemand (allgemein)",
  fuerAlle: "für alle",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Ownership & years",
    allgemeinTitel: "General material",
    allgemeinA: " belongs to nobody. With a ",
    stufeWort: "year",
    allgemeinB:
      ", all classes in that year and later years see it (for revision); without a year, everyone sees it. Teachers mark it as “Taught” in their courses and suggest changes.",
    lehrkraftTitel: "A teacher's material",
    lehrkraftText: " is only seen by the courses they assign it to, or by everyone if you tick “for everyone”.",
    stufeFach: (fach) => `Year for all general material in ${fach}`,
    stufeFachLeer: "– whole subject: year –",
    fachZuordnen: (fach) => `Assign the whole subject ${fach}`,
    spalteThema: "Topic",
    spalteGehoert: "Owner",
    spalteStufe: "Year",
    spalteUnterricht: "Taught in",
    spalteFuerAlle: "For everyone",
    lehrkraftFuer: (titel) => `Teacher for ${titel}`,
    stufeFuer: (titel) => `Year for ${titel}`,
    alle: "all",
    kurs: (k) => `Course ${k}`,
    allgemein: "general",
    fachFrage: (n, neu) => `${neu ? "Give" : "Release"} all ${n} topics of this subject${neu ? " to this teacher" : " (assign to nobody)"}?`,
    fachZuordnenLeer: "– assign whole subject –",
    niemand: "nobody (general)",
    fuerAlle: "for everyone",
  },
};
