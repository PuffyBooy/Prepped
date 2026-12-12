/** Sprachdatei (lib/sprache.ts) für Fach-, Themen- und Lernseiten (app/[fach]/…) */
import { SPRACHEN, type Sprachdatei, type Sprache } from "@/lib/sprache";
import { datumKurz, ZEITZONE } from "@/lib/zeit";

/** Datum kurz wie datumKurz (lib/zeit.ts), auf Englisch im englischen Format */
export function datumIn(sprache: Sprache, wert: Date | string | null | undefined): string {
  if (sprache === "de") return datumKurz(wert);
  if (!wert) return "–";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
}

const de = {
  fach: "Fach",
  thema: "Thema",
  bereich: "Bereich",
  faecher: "Fächer",
  unsichtbar: "unsichtbar",
  unsichtbarAdmin: "unsichtbar (nur Admin)",
  stufe: (n: number) => `${n}. Klasse`,
  /** Art einer Prüfung (Schularbeit, Test, Sonstiges) für die Anzeige */
  art: (art: string) => art,
  pruefungAm: (art: string, datum: string) => `${art} am ${datum}`,
  fuer: (titel: string) => `für ${titel}`,
  alleKlassen: "Alle Klassen",
  kurs: (anzeige: string) => `Kurs ${anzeige}`,
  mit: (namen: string) => ` mit ${namen}`,
  tutorFuer: (fach: string) => `Tutor für ${fach}`,
  imUnterricht: "Im Unterricht",
  von: (namen: string) => `von ${namen}`,
  ausKurs: "aus deinem Kurs",
  stoffDer: (n: number) => `Stoff der ${n}. Klasse`,
  alleThemen: "Alle Themen",
  keinStoff: "Für deine Klasse gibt es hier noch keinen weiteren Stoff.",
  wiederholen: "Wiederholen:",
  wiederholenStufen: (stufen: number[], n: number) => `${stufen.map((s) => `${s}.`).join(", ")} Klasse (${n} ${n === 1 ? "Thema" : "Themen"})`,
  abgabenIn: (fach: string) => `Abgaben in ${fach}`,
  mitteilung: "Mitteilung",
  // Themenseite
  themaBearbeiten: "Thema bearbeiten",
  eigeneUebungen: "Eigene Übungen bauen",
  stimmen: { a: "Lehrerin", b: "Schüler" },
  keineBereiche: "In diesem Thema gibt es noch keine Bereiche.",
  // Lernseite
  frist: (art: string, tage: number) => `${art} ${tage === 0 ? "heute" : tage === 1 ? "morgen" : `in ${tage} Tagen`}`,
  nachbessernTitel: "Diese Seite im Baukasten nachbessern (für die ganze Gruppe)",
  nachbessern: "Seite nachbessern",
  nachbessernNeu: "Neu: Lernstoff der Gruppe selbst nachbessern",
  // Lehrkräfte auf allgemeinem Stoff (VorschlagKnopf.tsx)
  vorschlag: {
    titel: "Änderungen gehen als Vorschlag an den Admin",
    knopf: "✎ Änderung vorschlagen",
    hinweis: "Hinweis an den Admin",
    frage: "Was soll an diesem Stoff geändert werden?",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    fach: "Subject",
    thema: "Topic",
    bereich: "Section",
    faecher: "Subjects",
    unsichtbar: "hidden",
    unsichtbarAdmin: "hidden (admin only)",
    stufe: (n) => `Class ${n}`,
    art: (art) => (art === "Schularbeit" ? "Class test" : art === "Test" ? "Test" : art === "Sonstiges" ? "Other" : art),
    pruefungAm: (art, datum) => `${art} on ${datum}`,
    fuer: (titel) => `for ${titel}`,
    alleKlassen: "All classes",
    kurs: (anzeige) => `Course ${anzeige}`,
    mit: (namen) => ` with ${namen}`,
    tutorFuer: (fach) => `Tutor for ${fach}`,
    imUnterricht: "In class",
    von: (namen) => `from ${namen}`,
    ausKurs: "from your course",
    stoffDer: (n) => `Class ${n} topics`,
    alleThemen: "All topics",
    keinStoff: "There are no more topics for your class here yet.",
    wiederholen: "Revise:",
    wiederholenStufen: (stufen, n) => `class ${stufen.join(", ")} (${n === 1 ? "1 topic" : `${n} topics`})`,
    abgabenIn: (fach) => `Assignments in ${fach}`,
    mitteilung: "Announcement",
    themaBearbeiten: "Edit topic",
    eigeneUebungen: "Build your own exercises",
    stimmen: { a: "Teacher", b: "Student" },
    keineBereiche: "There are no sections in this topic yet.",
    frist: (art, tage) => `${art} ${tage === 0 ? "today" : tage === 1 ? "tomorrow" : `in ${tage} days`}`,
    nachbessernTitel: "Improve this page in the page builder (for the whole group)",
    nachbessern: "Improve page",
    nachbessernNeu: "New: improve your group's study material yourself",
    vorschlag: {
      titel: "Changes go to the admin as a suggestion",
      knopf: "✎ Suggest a change",
      hinweis: "Note to the admin",
      frage: "What should be changed about this material?",
    },
  },
};
