/** Sprachdatei (lib/sprache.ts) für „Wünsche & Fragen“ der Lehrkraft */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: "Wünsche & Fragen",
  zurueck: "← Unterricht",
  titel: "Wünsche & Fragen",
  lead: "Was deine Schüler sich wünschen und fragen wollen.",
  bereiche: "Bereiche",
  wuensche: (n: number) => `Wünsche (${n})`,
  fragen: (n: number) => `Fragen (${n})`,
  herzeigen: "Fragen groß herzeigen",
  stoffWuensche: "Stoff-Wünsche",
  keineWuensche: "Noch keine Wünsche aus deinen Kursen.",
  stimmen: "Stimmen",
  von: "von",
  tipp: "Tipp: Material zum Wunsch hochladen und die KI eine Seite bauen lassen – unter",
  baukasten: "Baukasten",
  fragenStunde: "Fragen für die Stunde",
  keineFragen: "Noch keine Fragen aus deinen Kursen.",
  kurs: (id: number) => `Kurs ${id}`,
  ohneKurs: "ohne Kurs",
  /** lib/wuensche.ts: Wunsch ohne Fach */
  allgemein: "Allgemein",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: "Requests & questions",
    zurueck: "← Teaching",
    titel: "Requests & questions",
    lead: "What your students would like and want to ask.",
    bereiche: "Sections",
    wuensche: (n) => `Requests (${n})`,
    fragen: (n) => `Questions (${n})`,
    herzeigen: "Show questions full screen",
    stoffWuensche: "Material requests",
    keineWuensche: "No requests from your courses yet.",
    stimmen: "Votes",
    von: "by",
    tipp: "Tip: upload material for the request and let the AI build a page, in the",
    baukasten: "Builder",
    fragenStunde: "Questions for class",
    keineFragen: "No questions from your courses yet.",
    kurs: (id) => `Course ${id}`,
    ohneKurs: "no course",
    allgemein: "General",
  },
};
