/**
 * Sprachdatei (lib/sprache.ts) für das Matura-Training (/uebungen/matura). Die Fächer selbst stehen in lib/matura.ts
 * (Deutsch, auch für die KI); hier nur ihre Anzeige auf Englisch, nach id. Läuft am Server und im Browser.
 */
import type { Sprachdatei, Sprache } from "@/lib/sprache";

type FachEn = { name: string; kurz: string; teile: Record<string, string>; bereiche?: Record<string, string>; thema?: { label: string; platzhalter: string } };

const SPRACH_FACH = (name: string): FachEn => ({
  name,
  kurz: "Reading, language in use, writing",
  teile: { lesen: "Reading comprehension", sprachverwendung: "Language in use", schreiben: "Writing" },
  thema: { label: "Topic area (optional)", platzhalter: "e.g. travel, environment, world of work" },
});

/** Anzeige der Matura-Fächer auf Englisch (id wie in lib/matura.ts) */
const FAECHER_EN: Record<string, FachEn> = {
  "mathematik-ahs": {
    name: "Mathematics (AHS)",
    kurz: "Part 1 by core skills, part 2 with connected tasks",
    teile: { teil1: "Part 1 (core skills)", teil2: "Part 2 (connected tasks)" },
    bereiche: {
      gemischt: "all areas mixed",
      AG: "Algebra and geometry (AG)",
      FA: "Functional dependencies (FA)",
      AN: "Analysis (AN)",
      WS: "Probability and statistics (WS)",
    },
  },
  "mathematik-bhs": {
    name: "Applied Mathematics (BHS)",
    kurz: "Part A and part B with tasks in context",
    teile: { teilA: "Part A (basic tasks)", teilB: "Part B (longer tasks)" },
  },
  deutsch: {
    name: "German",
    kurz: "Writing tasks in the Matura text types",
    teile: { schreiben: "Writing task", textsorten: "Text type knowledge" },
    thema: { label: "Topic package (optional)", platzhalter: "e.g. digital media, work, nature" },
  },
  englisch: {
    name: "English",
    kurz: "Reading, Language in Use, Writing",
    teile: { lesen: "Reading", sprachverwendung: "Language in Use", schreiben: "Writing" },
    thema: { label: "Topic (optional)", platzhalter: "e.g. technology, travel, environment" },
  },
  spanisch: SPRACH_FACH("Spanish"),
  franzoesisch: SPRACH_FACH("French"),
  italienisch: SPRACH_FACH("Italian"),
  latein: {
    name: "Latin",
    kurz: "Translation and interpretation",
    teile: { matura: "Translation and interpretation part" },
    thema: { label: "Module (optional)", platzhalter: "e.g. love, desire and passion; politics and society" },
  },
  muendlich: {
    name: "Oral Matura (any subject)",
    kurz: "Practise a topic area: reproduce, apply, evaluate",
    teile: { muendlich: "Topic area" },
    thema: { label: "Subject and topic area", platzhalter: "e.g. Biology: genetics · History: Cold War · Geography: climate change" },
  },
};

type Fach = {
  id: string;
  name: string;
  kurz: string;
  teile: { id: string; name: string; minuten: number }[];
  bereiche: { id: string; name: string }[];
  niveaus: string[];
  thema: { label: string; platzhalter: string; pflicht?: boolean } | null;
};

/** Ein Matura-Fach für das Formular in der Sprache der Seite (Deutsch: unverändert) */
export function maturaFachIn<T extends Fach>(f: T, sprache: Sprache): T {
  const en = FAECHER_EN[f.id];
  if (sprache === "de" || !en) return f;
  return {
    ...f,
    name: en.name,
    kurz: en.kurz,
    teile: f.teile.map((t) => ({ ...t, name: en.teile[t.id] ?? t.name })),
    bereiche: f.bereiche.map((b) => ({ ...b, name: en.bereiche?.[b.id] ?? b.name })),
    thema: f.thema && en.thema ? { ...f.thema, ...en.thema } : f.thema,
  };
}

const de = {
  titel: "Matura-Training",
  demo: "In der Demo geht das nicht – an eurer Schule schon.",
  ansicht: "Beim „Als Nutzer ansehen“ geht das nicht.",
  pmTitel: "Probe-Matura auf Zeit",
  pmText: "Teil 1 und Teil 2 mit Uhr, Note nach dem offiziellen Schlüssel.",
  pmLink: "Probe-Matura starten",
  pmKlein: "mit Note",
  echteTitel: "Echte Matura-Aufgaben",
  echteText:
    "Frühere Matura-Aufgaben mit Lösungen gibt es gratis beim Bildungsministerium. Die Aufgaben hier erstellt eine KI. Sie können Fehler enthalten. Im Zweifel frag deine Lehrkraft.",
  frueher: "Frühere Termine",
  oeffnen: "matura.gv.at öffnen ↗",
  formelTitel: "Formelsammlung (Mathematik)",
  formelText: (stand: string) =>
    `Die offizielle Formelsammlung (Stand ${stand}) darfst du bei der Matura verwenden. Üb gleich damit.`,
  zurFormel: "Zur Formelsammlung",
  nachschlagen: "zum Nachschlagen",
  weg: "Weg",
  zurueck: "← Üben",
  kickerTraining: "Training",
  vorspann: "Neue Aufgaben in den Formaten der Matura. Am besten im Prüfungsmodus mit Uhr.",
  stempel: "Übung",
  keineOffizielle: "keine offizielle Matura-Aufgabe",
  // MaturaFormular
  fachWaehlen: "1 · Fach wählen",
  teil: "2 · Teil",
  bereich: "3 · Inhaltsbereich",
  gemischt: "Gemischt",
  niveau: "3 · Niveau",
  deinSet: "Dein Set",
  fach: "Fach",
  teilKurz: "Teil",
  zeit: "Zeit im Prüfungsmodus",
  min: (n: number) => `${n} Min.`,
  format: "Format",
  wieZentral: "wie Zentralmatura",
  angelegt: "Wird angelegt …",
  bauen: "Matura-Set bauen",
  vorschlag: (n: number) => `Vorschlag für den Prüfungsmodus: ${n} Minuten`,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Matura practice",
    demo: "This doesn't work in the demo, but it does at your school.",
    ansicht: "This doesn't work in “View as user” mode.",
    pmTitel: "Timed mock Matura",
    pmText: "Part 1 and Part 2 with a timer, grade with the official scheme.",
    pmLink: "Start a mock Matura",
    pmKlein: "with a grade",
    echteTitel: "Real Matura tasks",
    echteText:
      "Past Matura tasks with solutions are free from the Ministry of Education. The tasks here are created by AI. They may contain mistakes. If in doubt, ask your teacher.",
    frueher: "Past sessions",
    oeffnen: "Open matura.gv.at ↗",
    formelTitel: "Formula booklet (maths)",
    formelText: (stand) => `You may use the official formula booklet (version ${stand}) in the Matura. Practise with it too.`,
    zurFormel: "Go to formula booklet",
    nachschlagen: "to look things up",
    weg: "Path",
    zurueck: "← Practice",
    kickerTraining: "Practice",
    vorspann: "New tasks in the formats of the Matura. Best done in exam mode with a timer.",
    stempel: "Practice",
    keineOffizielle: "not an official Matura task",
    fachWaehlen: "1 · Choose a subject",
    teil: "2 · Part",
    bereich: "3 · Content area",
    gemischt: "Mixed",
    niveau: "3 · Level",
    deinSet: "Your set",
    fach: "Subject",
    teilKurz: "Part",
    zeit: "Time in exam mode",
    min: (n) => `${n} min`,
    format: "Format",
    wieZentral: "like the central Matura",
    angelegt: "Creating …",
    bauen: "Build Matura set",
    vorschlag: (n) => `Suggested time for exam mode: ${n} minutes`,
  },
};
