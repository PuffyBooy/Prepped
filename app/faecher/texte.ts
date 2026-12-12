/** Sprachdatei (lib/sprache.ts) für die Fächer-Übersicht */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Fächer",
  kicker: "Lernen",
  stoffDer: (stufe: number) => `Dein Stoff der ${stufe}. Klasse – und alles davor zum Wiederholen.`,
  allerStoff: "Aller Stoff, den es gibt.",
  leer: "Hier gibt es noch keinen Stoff.",
  codeEinloesen: "Code einlösen",
  themen: (n: number) => `${n} ${n === 1 ? "Thema" : "Themen"}`,
  imUnterricht: (n: number) => `${n} im Unterricht`,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Subjects",
    kicker: "Learn",
    stoffDer: (stufe) => `Your topics for class ${stufe}, plus everything before it to revise.`,
    allerStoff: "All the topics there are.",
    leer: "There are no topics here yet.",
    codeEinloesen: "Redeem code",
    themen: (n) => (n === 1 ? "1 topic" : `${n} topics`),
    imUnterricht: (n) => `${n} in class`,
  },
};
