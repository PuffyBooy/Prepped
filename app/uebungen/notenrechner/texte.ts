/**
 * Sprachdatei (lib/sprache.ts) für den Notenrechner (/uebungen/notenrechner). Die Rechnung steht in
 * lib/notenrechner-rechnen.ts (Sätze dort auf Deutsch); auf Englisch baut satzEn die Sätze aus denselben Zahlen.
 */
import type { Sprachdatei } from "@/lib/sprache";
import type { NotenArt, Rechnung } from "@/lib/notenrechner-rechnen";
import { ab, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";

const ARTEN_EN: Record<NotenArt, { name: string; kurz: string }> = {
  sa: { name: "Class test", kurz: "CT" },
  test: { name: "Test", kurz: "Test" },
  mitarbeit: { name: "Participation", kurz: "Part." },
  hue: { name: "Homework", kurz: "HW" },
};

const zahlEn = (x: number) => x.toFixed(1);

/** Satz und Zusatz des Rechners auf Englisch (gleiche Fälle wie rechnen() in lib/notenrechner-rechnen.ts) */
function satzEn(r: Rechnung, ziel: number, opt: { punkteMax: number; schluessel: readonly number[] }): { satz: string; zusatz: string } {
  if (r.noetig === 0)
    return {
      satz: `You can no longer get a ${ziel} with the next class test alone: even with a 1, your average would be ${zahlEn(r.schnittDanach)}.`,
      zusatz: "Talk to your teacher. An extra oral test, a presentation or the next tests can still make a big difference.",
    };
  if (r.noetig === 5)
    return {
      satz: `On paper, your ${ziel} is safe: even with a 5 in the next class test, your average would stay at ${zahlEn(r.schnittDanach)}.`,
      zusatz: "Keep at it anyway. A 4 or better is a pass in a class test.",
    };
  const max = opt.punkteMax > 0 ? Math.round(opt.punkteMax) : 0;
  const schluessel = opt.schluessel ?? STANDARD_SCHLUESSEL;
  return {
    satz: `To get a ${ziel}, you need at least a ${r.noetig} in the next class test.`,
    zusatz: `According to the grading scale, that means at least ${schluessel[r.noetig - 1]}% of the points${max ? ` (${ab(r.noetig, max, schluessel)} or more out of ${max} points)` : ""}.`,
  };
}

const de = {
  titel: "Was brauche ich für den Zweier?",
  privat: "Der Notenrechner ist privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.",
  ueben: "Üben",
  brot: "Notenrechner",
  h1: "Was brauche ich für den ",
  h1Mark: "Zweier?",
  lead: "Trag deine bisherigen Noten ein – der Rechner sagt dir, was du bei der nächsten Schularbeit brauchst.",
  keineFaecher: "Du hast noch keine Fächer.",
  fach: "Fach",
  // Rechner
  arten: null as Record<NotenArt, { name: string; kurz: string }> | null,
  satz: null as typeof satzEn | null,
  bisher: (fach: string) => `Bisher in ${fach}`,
  keineNoten: "noch keine Noten",
  schnitt: (s: string) => `Schnitt ${s}`,
  leer: "Noch keine Noten. Trag unten ein, was du bisher hast – Schularbeiten, Tests, Mitarbeit, Hausübungen.",
  bisherigeNoten: "Bisherige Noten",
  note: (n: number) => `Note ${n}`,
  entfernen: (titel: string, n: number) => `${titel} (${n}) entfernen`,
  neuerTitel: (art: NotenArt, zahl: number, kurz: string) => (art === "sa" ? `${zahl}. SA` : art === "mitarbeit" ? "Mitarbeit" : `${kurz} ${zahl}`),
  art: "Art",
  noteLabel: "Note",
  dazu: "+ Note dazu",
  gewichtung: "Gewichtung",
  gewicht: (name: string) => `Gewicht ${name}`,
  standard: "Standard: Schularbeiten zählen doppelt, alles andere einfach. ×0 = zählt nicht.",
  ziel: "Ziel im Zeugnis",
  zielnote: "Zielnote",
  zielLabel: (name: string) => `Ziel: ${name}`,
  punkte: "Punkte auf der Schularbeit",
  probe1: "Deine Probeschularbeit war ein ",
  probe2: ". Schaffst du das bei der echten Schularbeit, kommst du auf einen Schnitt von ",
  reicht: (ziel: string) => ` – das reicht für den ${ziel}.`,
  fehlt: (ziel: string) => ` – für den ${ziel} fehlt noch etwas.`,
  schaetzung:
    "Nur eine Schätzung. In Österreich legt die Lehrkraft die Note gesamthaft fest (LBVO): Alle Leistungen des Jahres zählen, spätere oft stärker. Einen fixen Durchschnitt gibt es nicht.",
  speichert: "Wird gespeichert …",
  gespeichert: "Gespeichert.",
  fehler: "Konnte nicht speichern.",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "What do I need for a 2?",
    privat: "The grade calculator is private, even in “View as user” mode.",
    ueben: "Practice",
    brot: "Grade calculator",
    h1: "What do I need for ",
    h1Mark: "a 2?",
    lead: "Enter your grades so far and the calculator tells you what you need in the next class test.",
    keineFaecher: "You don't have any subjects yet.",
    fach: "Subject",
    arten: ARTEN_EN,
    satz: satzEn,
    bisher: (fach) => `So far in ${fach}`,
    keineNoten: "no grades yet",
    schnitt: (s) => `Average ${s}`,
    leer: "No grades yet. Add what you have so far below: class tests, tests, participation, homework.",
    bisherigeNoten: "Grades so far",
    note: (n) => `Grade ${n}`,
    entfernen: (titel, n) => `Remove ${titel} (${n})`,
    neuerTitel: (art, zahl, kurz) => (art === "sa" ? `Class test ${zahl}` : art === "mitarbeit" ? "Participation" : `${kurz} ${zahl}`),
    art: "Type",
    noteLabel: "Grade",
    dazu: "+ Add grade",
    gewichtung: "Weighting",
    gewicht: (name) => `Weight ${name}`,
    standard: "Default: class tests count double, everything else once. ×0 = doesn't count.",
    ziel: "Target on your report",
    zielnote: "Target grade",
    zielLabel: (name) => `Target: ${name}`,
    punkte: "Points in the class test",
    probe1: "Your practice class test was ",
    probe2: ". If you manage that in the real class test, your average will be ",
    reicht: (ziel) => `. That's enough for ${ziel}.`,
    fehlt: (ziel) => `. You're still a little short of ${ziel}.`,
    schaetzung:
      "Only an estimate. In Austria, your teacher decides your grade based on everything (LBVO): all your work during the year counts, later work often more. There is no fixed average.",
    speichert: "Saving …",
    gespeichert: "Saved.",
    fehler: "Couldn't save.",
  },
};
