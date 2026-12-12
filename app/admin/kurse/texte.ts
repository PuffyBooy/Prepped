import type { Sprachdatei } from "@/lib/sprache";

/** Texte von Admin › Kurse */
const de = {
  metaTitel: "Kurse",
  kursMetaTitel: "Kurs",
  neu: "+ Kurs",
  erklaerung: "Ein Kurs ist ein Fach in einer Klasse mit Lehrkraft – mit Stoff „im Unterricht“, Hausübungen und Prüfungen. Ohne Kurs sehen Klassen trotzdem den Stoff ihrer Stufe.",
  keine: "Noch keine Kurse.",
  neuIn: (fach: string) => `+ Kurs in ${fach}`,
  ohneLehrkraft: "ohne Lehrkraft",
  themen: (n: number) => `${n} Themen dran`,
  oeffnen: "Öffnen",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Courses",
    kursMetaTitel: "Course",
    neu: "+ Course",
    erklaerung: "A course is a subject in a class with a teacher, with material “in class”, homework and exams. Without a course, classes still see the material for their year.",
    keine: "No courses yet.",
    neuIn: (fach) => `+ Course in ${fach}`,
    ohneLehrkraft: "no teacher",
    themen: (n) => `${n} ${n === 1 ? "topic" : "topics"} covered`,
    oeffnen: "Open",
  },
};
