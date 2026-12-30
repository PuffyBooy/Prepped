import type { Sprachdatei } from "@/lib/sprache";

/**
 * Sprachdatei (lib/sprache.ts) für den öffentlichen Notenrechner /notenrechner (Englisch: /en/grade-calculator).
 * Die Rechnung steht in lib/notenschluessel.ts (Punkte → Note) und lib/notenrechner-rechnen.ts (Schnitt, was brauche ich);
 * die Sätze des Schnitt-Teils kommen wie in der App aus app/uebungen/notenrechner/texte.ts.
 */
const de = {
  meta: {
    titel: "Notenrechner: Punkte in Noten umrechnen (1–5) · Prepped",
    beschreibung:
      "Notenrechner für Österreich: Punkte der Schularbeit in eine Note von 1 bis 5 umrechnen, mit dem Schlüssel deiner Lehrkraft. Plus: Welche Note brauchst du noch?",
  },
  pfadLabel: "Pfad",
  ratgeber: "Ratgeber",
  brot: "Notenrechner",
  etikett: "Ohne Anmeldung · bleibt in deinem Browser",
  h1: "Punkte rein, ",
  h1Mark: "Note raus.",
  unter: "Rechne die Punkte deiner Schularbeit in eine Note um und schau, was du bei der nächsten Schularbeit brauchst.",
  /** Hinweis ganz oben, darf nie fehlen (lib/ratgeber/artikel/notenschluessel-schularbeit.ts) */
  gesetz: {
    titel: "Wichtig: Den Schlüssel legt deine Lehrkraft fest.",
    text: "In Österreich gibt es keinen gesetzlichen Notenschlüssel in Prozent. Die Leistungsbeurteilungsverordnung (LBVO) beschreibt die fünf Noten nur mit Worten. Trag darum den Schlüssel ein, den deine Lehrkraft angibt. Die Voreinstellungen unten sind nur Beispiele.",
    artikel: "Mehr dazu im Ratgeber: Notenschlüssel bei der Schularbeit",
  },
  punkte: {
    titel: "1. Punkte in eine Note umrechnen",
    erreicht: "Deine Punkte",
    max: "Punkte insgesamt",
    schluessel: "Notenschlüssel",
    vorlage: "Vorlage",
    vorlagen: [
      { name: "Beispiel A: 89 / 76 / 63 / 50 %", werte: [89, 76, 63, 50] },
      { name: "Beispiel B: 90 / 80 / 65 / 50 %", werte: [90, 80, 65, 50] },
      { name: "Beispiel C: 87 / 75 / 62 / 50 %", werte: [87, 75, 62, 50] },
    ],
    eigener: "Eigener Schlüssel",
    beispielHinweis: "Beispiel, deine Lehrkraft legt den Schlüssel fest.",
    ab: (note: string) => `${note} ab (%)`,
    falsch: "Die Grenzen müssen von oben nach unten kleiner werden (1–100 %). Es zählt noch der letzte gültige Schlüssel.",
    ergebnis: "Deine Note",
    ergebnisSatz: (punkte: string, max: string, note: number, text: string) => `${punkte} von ${max} Punkten: Note ${note} (${text})`,
    keine: "Trag deine Punkte ein.",
    zuViel: (punkte: string, max: string) => `${punkte} Punkte sind mehr als das Maximum. Bei ${max} Punkten sind 0 bis ${max} möglich.`,
    halbe: "Halbe Punkte zulassen",
    halbeHinweis: "Grenzen werden auf den nächsten halben Punkt aufgerundet. Ohne Haken zählen nur ganze Punkte.",
    tabelle: "Punkte je Note",
    tabelleNote: "Note",
    tabellePunkte: "Punkte",
    tabelleProzent: "ab %",
    bis: "bis",
  },
  schnitt: {
    titel: "2. Welche Note brauchst du noch?",
    lead: "Trag deine bisherigen Noten in einem Fach ein. Der Rechner sagt dir, was du bei der nächsten Schularbeit für dein Ziel brauchst. Die Punkte rechnet er mit dem Schlüssel von oben um.",
  },
  speichern: {
    titel: "Deine Noten im Blick behalten",
    text: "In Prepped merkt sich der Notenrechner deine Noten pro Fach, und du siehst direkt, was bis zur nächsten Schularbeit noch zu lernen ist.",
    knopf: "In Prepped speichern",
    eingeloggt: "Zum Notenrechner in Prepped",
  },
  lokal: "Bleibt nur in diesem Browser gespeichert, nichts geht an uns.",
  zuruecksetzen: "Alles zurücksetzen",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Grade calculator: points to grades (Austria 1–5) · Prepped",
      beschreibung:
        "Grade calculator for Austrian schools: turn test points into a grade from 1 to 5 with your teacher's scale. Plus: which grade do you still need?",
    },
    pfadLabel: "Breadcrumb",
    ratgeber: "Guides",
    brot: "Grade calculator",
    etikett: "No sign-up · stays in your browser",
    h1: "Points in, ",
    h1Mark: "grade out.",
    unter: "Turn the points of your class test into a grade and see what you need in the next one. Austrian grades: 1 is the best, 5 is a fail.",
    gesetz: {
      titel: "Important: your teacher sets the scale.",
      text: "In Austria there is no official percentage scale. The grading regulation (LBVO) only describes the five grades in words. So enter the scale your teacher gives you. The presets below are only examples.",
      artikel: "",
    },
    punkte: {
      titel: "1. Turn points into a grade",
      erreicht: "Your points",
      max: "Total points",
      schluessel: "Grading scale",
      vorlage: "Preset",
      vorlagen: [
        { name: "Example A: 89 / 76 / 63 / 50 %", werte: [89, 76, 63, 50] },
        { name: "Example B: 90 / 80 / 65 / 50 %", werte: [90, 80, 65, 50] },
        { name: "Example C: 87 / 75 / 62 / 50 %", werte: [87, 75, 62, 50] },
      ],
      eigener: "Custom scale",
      beispielHinweis: "Example only, your teacher sets the scale.",
      ab: (note) => `${note} from (%)`,
      falsch: "The limits must get smaller from top to bottom (1–100%). The last valid scale is still used.",
      ergebnis: "Your grade",
      ergebnisSatz: (punkte, max, note, text) => `${punkte} of ${max} points: grade ${note} (${text})`,
      keine: "Enter your points.",
      zuViel: (punkte: string, max: string) => `${punkte} points is more than the maximum. With ${max} points, 0 to ${max} are possible.`,
      halbe: "Allow half points",
      halbeHinweis: "Limits are rounded up to the next half point. Without the tick only whole points count.",
      tabelle: "Points per grade",
      tabelleNote: "Grade",
      tabellePunkte: "Points",
      tabelleProzent: "from %",
      bis: "to",
    },
    schnitt: {
      titel: "2. Which grade do you still need?",
      lead: "Enter your grades so far in one subject. The calculator tells you what you need in the next class test for your target. Points are converted with the scale above.",
    },
    speichern: {
      titel: "Keep track of your grades",
      text: "In Prepped, the grade calculator remembers your grades for each subject, and you see right away what's left to study before the next class test.",
      knopf: "Save it in Prepped",
      eingeloggt: "Open the grade calculator in Prepped",
    },
    lokal: "Only stored in this browser, nothing is sent to us.",
    zuruecksetzen: "Reset everything",
  },
};
