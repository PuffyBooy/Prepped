import type { Sprachdatei } from "@/lib/sprache";

/**
 * Texte des Ratgebers (Übersicht, Artikel-Seite, JSON-LD) pro Sprache (lib/sprache.ts). Die Artikel selbst sind pro
 * Sprache eigene Texte in lib/ratgeber/ (Deutsch: artikel/, Englisch: en/).
 */
const de = {
  meta: {
    titel: "Ratgeber: Schularbeit, Matura und Lernen · Prepped",
    beschreibung:
      "Anleitungen für Schularbeit, Test und Matura in Österreich: Lernplan, Lernkarten, Vokabeln, Prüfungsangst und Tipps für Mathe, Englisch, Deutsch & Co.",
  },
  /** Name der Übersicht (Brotkrumen, JSON-LD) */
  ratgeber: "Ratgeber",
  /** Name der Sammlung im JSON-LD */
  sammlung: "Ratgeber: Schularbeit, Matura und Lernen",
  pfadLabel: "Pfad",
  gruppenLabel: "Gruppen",
  werkzeugeLabel: "Werkzeuge",
  /** hinter der Zahl: „14 Artikel“ */
  artikelZahl: " Artikel",
  held: {
    vorne: "Lernen, aber ",
    mark: "richtig.",
    unter: "Ratgeber für Schularbeit, Test und Matura in Österreich: konkrete Schritte statt allgemeiner Tipps.",
  },
  /** Themen-Gruppen der Übersicht (lib/ratgeber/typ.ts RATGEBER_THEMEN), id = Sprungmarke */
  gruppen: {
    matura: { id: "matura", titel: "Matura", text: "Termine, Aufbau und Lernplan für schriftliche und mündliche Matura." },
    schularbeit: { id: "schularbeit", titel: "Schularbeit & Tests", text: "Vorbereiten, Nervosität in den Griff bekommen, Noten verstehen." },
    lernen: { id: "lernmethoden", titel: "Lernmethoden", text: "Wie Lernkarten, Vokabeln, Mitschriften und KI wirklich helfen." },
    eltern: { id: "eltern-schule", titel: "Eltern & Schule", text: "Nachhilfe, Nachprüfung und Kompensationsprüfung: was gilt und was es kostet." },
    fach: { titel: "Nach Fach", text: "Was in den einzelnen Fächern zählt und wie du es übst." },
  },
  /** Werkzeug-Karte Notenrechner (Übersicht) */
  rechner: {
    etikett: "Werkzeug",
    titel: "Notenrechner: Punkte in Noten umrechnen",
    text: "Punkte eingeben, Schlüssel deiner Lehrkraft einstellen, Note sehen. Dazu: Welche Note brauchst du bei der nächsten Schularbeit?",
    mehr: "Zum Rechner",
  },
  lesen: "Lesen",
  schluss: {
    titel: "Aus deinem Stoff lernen",
    text: "Foto vom Heft hochladen, Prepped macht daraus Lernseite, Lernkarten und Übungen. Dazu Checkliste und Probetest mit Note.",
  },
  starten: "Kostenlos starten",
  artikel: {
    /** vor dem Datum */
    aktualisiert: "Aktualisiert am ",
    /** hinter der Zahl */
    lesezeit: " Min. Lesezeit",
    kurz: "Kurz gesagt",
    inhalt: "Inhalt",
    fragen: "Häufige Fragen",
    prepped: "So hilft dir Prepped",
    quellen: "Quellen",
    weiter: "Weiterlesen",
    soGehts: "So geht's in Prepped",
    /** Ersatz für Demo-Knöpfe, wenn die Demo aus ist */
    ausprobieren: "Kostenlos ausprobieren",
  },
  /** Etikett der Lern-Tipp-Artikel */
  lernTipp: "Lern-Tipp",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Study guides: revision, exams and learning · Prepped",
      beschreibung:
        "Practical study guides: spaced repetition, active recall, a 7-day test plan, exam anxiety, vocabulary, flashcards and using AI without cheating yourself.",
    },
    ratgeber: "Guides",
    sammlung: "Study guides: revision, exams and learning",
    pfadLabel: "Breadcrumb",
    gruppenLabel: "Sections",
    werkzeugeLabel: "Tools",
    artikelZahl: " guides",
    held: {
      vorne: "Study ",
      mark: "smarter.",
      unter: "Guides for tests and exams: concrete steps based on learning research, not vague tips.",
    },
    gruppen: {
      matura: { id: "matura", titel: "Matura", text: "Dates, structure and study plans for the Austrian school-leaving exam." },
      schularbeit: { id: "tests", titel: "Tests & exams", text: "How to prepare for a test and keep your nerves under control." },
      lernen: { id: "study-methods", titel: "Study methods", text: "Spaced repetition, active recall, vocabulary, flashcards and AI." },
      eltern: { id: "parents", titel: "Parents & school", text: "Tutoring, resits and what parents should know." },
      fach: { titel: "By subject", text: "What matters in each subject and how to practise it." },
    },
    rechner: {
      etikett: "Tool",
      titel: "Grade calculator: points to grades",
      text: "Enter your points, set your teacher's scale, see the grade (Austrian 1–5). Plus: which grade do you need in the next test?",
      mehr: "Open calculator",
    },
    lesen: "Read",
    schluss: {
      titel: "Learn from your own material",
      text: "Upload a photo of your notes and Prepped turns it into a study page, flashcards and exercises. Plus a checklist and a practice test with a grade. Built for schools in Austria.",
    },
    starten: "Start for free",
    artikel: {
      aktualisiert: "Updated on ",
      lesezeit: " min read",
      kurz: "In short",
      inhalt: "Contents",
      fragen: "Questions",
      prepped: "How Prepped helps",
      quellen: "Sources",
      weiter: "Read next",
      soGehts: "How it works in Prepped",
      ausprobieren: "Try it for free",
    },
    lernTipp: "Study tip",
  },
};
