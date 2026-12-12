/** Sprachdatei (lib/sprache.ts) für „Meine Kurse“ (Sicht der Schüler:innen; lehrkraft: Sicht der Lehrkräfte) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: "Meine Kurse",
  kicker: "Kurse",
  meine: "Meine ",
  kurse: "Kurse",
  lead: "Stoff, Prüfungen und Abgaben.",
  codeEinloesen: "Code einlösen",
  leerTitel: "Noch in keinem Kurs",
  leerText: "Mit dem Code deiner Lehrkraft kommst du in ihren Kurs – mit Stoff, Prüfungen und Abgaben.",
  codeEingeben: "Code eingeben",
  alleinLernen: "Erst mal allein lernen",
  offen: (n: number) => `${n} ${n === 1 ? "Abgabe offen" : "Abgaben offen"}`,
  keinStoff: "Noch kein Stoff zugewiesen.",
  /** Art der Prüfung (lib/pruefungen.ts ARTEN); fehlt sie, bleibt der Text aus lib/ */
  art: {} as Record<string, string>,
  /** Abstand zum Termin aus abstandText (lib/pruefungen.ts) */
  abstand: (text: string) => text,
  lehrkraft: {
    leerTitel: "Noch kein Kurs",
    leerText: "Ein Kurs ist ein Fach in einer Klasse – hier findest du dann Stoff, Prüfungen und Abgaben.",
    anlegen: "Kurs anlegen",
    beispiel: "Beispielkurs ausprobieren",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: "My courses",
    kicker: "Courses",
    meine: "My ",
    kurse: "courses",
    lead: "Topics, exams and submissions.",
    codeEinloesen: "Redeem code",
    leerTitel: "Not in a course yet",
    leerText: "With your teacher's code you can join their course, with topics, exams and submissions.",
    codeEingeben: "Enter code",
    alleinLernen: "Learn on your own for now",
    offen: (n) => (n === 1 ? "1 submission open" : `${n} submissions open`),
    keinStoff: "No topics assigned yet.",
    art: { Schularbeit: "Class test", Test: "Test", Stundenwiederholung: "Lesson quiz", "Mündliche Prüfung": "Oral exam", Sonstiges: "Other" },
    abstand: (text) => {
      if (text === "heute") return "today";
      if (text === "morgen") return "tomorrow";
      if (text === "gestern") return "yesterday";
      const vor = /^vor (\d+) Tagen$/.exec(text);
      if (vor) return `${vor[1]} days ago`;
      return text.replace(/^in (\d+) Tagen$/, "in $1 days");
    },
    lehrkraft: {
      leerTitel: "No course yet",
      leerText: "A course is a subject in a class. Here you'll then find its material, exams and assignments.",
      anlegen: "Create a course",
      beispiel: "Try a sample course",
    },
  },
};
