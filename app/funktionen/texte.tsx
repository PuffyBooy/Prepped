/**
 * Sprachdatei (lib/sprache.ts) der Seite Funktionen (/funktionen, Englisch /en/features).
 * Texte mit Hervorhebung sind in Stücke geteilt (vor / hl / nach), damit die Seite das Markup behält.
 */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: {
    titel: "Funktionen: Lernseiten, Lernkarten, KI-Tutor, Probetest · Prepped",
    beschreibung:
      "Was Prepped kann: Stoff hochladen, Lernseiten und Lernkarten, KI-Tutor, Gruppen, Challenges, Checkliste und Prüfungskalender. Mit Plus auch Übungen, Probetest und Matura-Training.",
  },
  held: {
    zeile1: "Was Prepped",
    mark: "kann.",
    legende: "gehört zu Plus.",
    legendeStartphase: (kurz: string) => ` In der Startphase bis ${kurz} gratis.`,
    wegweiser: "Funktionsgruppen",
    gruppen: {
      lernen: "Lernen",
      tutor: "KI-Tutor",
      ueben: "Üben und Prüfen",
      gemeinsam: "Gemeinsam",
      organisieren: "Organisieren",
    },
  },
  lernen: {
    titel: "Aus dem Heft wird eine Lernseite.",
    hochladen: {
      titel: "Stoff hochladen",
      text: "Foto oder Datei. Mehrere Dateien werden ein Lernstapel.",
      foto: "Foto",
      fertig: "fertig",
    },
    lernseiten: {
      titel: "Lernseiten",
      text: "Kurz erklärt, das Wichtigste zuerst.",
      beispiel: "Quadratische Gleichungen",
    },
    lernkarten: {
      titel: "Lernkarten",
      text: "",
      karten: ["Ablativus absolutus?", "Mitose: 4 Phasen?", "Was sagt D < 0?"],
    },
    podcast: {
      titel: "Podcast und Hörfassung",
      text: "",
      beispiel: "Bio · Mitose",
    },
  },
  tutor: {
    titel: "Hilft dir drauf. Sagt’s dir nicht vor.",
    lead: { vor: "Der Tutor kennt deinen Stoff. Er gibt dir ", mark: "zuerst einen Tipp", nach: ", nicht gleich die Lösung." },
    chat: {
      label: "Beispielgespräch: Der KI-Tutor gibt einen Tipp statt der Lösung.",
      name: "Tutor · Latein",
      kennt: "kennt: Lektion 12 bis 14",
      modus: "Tipp-Modus",
      frage: "Stimmt meine Übersetzung? „Nachdem die Stadt erobert worden war, flohen die Bürger.“",
      tipp: "TIPP",
      antwort: "Fast perfekt. Schau dir „urbe capta“ nochmal an. Welche Form ist das, und wie übersetzt du sie am elegantesten?",
      loesung: "Ablativus absolutus!",
      chips: ["Frag mich ab", "Erklär's einfacher", "Noch ein Tipp"],
    },
    limit: {
      label: "Tutor-Fragen pro Tag: Gratis 10, Plus 50",
      gratis: "Gratis",
      plus: "Plus",
      gratisWert: "10/Tag",
      plusWert: "50/Tag",
    },
    stoff: { titel: "Kennt deinen Stoff", text: "Schaut er im Internet nach, zeigt er dir die Quellen." },
    tipps: { titel: "Erst ein Tipp", text: "Die Lösung zeigt er erst nach deinem Versuch." },
    foto: { titel: "Foto prüfen", text: "Er zeigt dir, wo der Fehler in deiner Rechnung steckt." },
    muendlich: { titel: "Mündlich abfragen", text: "" },
    einfach: { titel: "„Erklär's einfacher“", text: "" },
    latein: { titel: "Latein-Übersetzung prüfen", text: "" },
  },
  ueben: {
    titel: "Üben und prüfen.",
    uebungen: {
      titel: "Übungen mit neuen Zahlen",
      text: "Immer andere Zahlen, mit Lösungsweg.",
      frage: "Löse: 2x² − 8x + 6 = 0",
      neu: "↻ neue Zahlen",
      weg: "Lösungsweg: D = 64 − 48 = 16, also zwei Lösungen …",
    },
    probetest: {
      titel: "Probetest mit Note",
      text: "Wie eine Schularbeit, mit einer ungefähren Note von 1 bis 5.",
      note: "Gut!",
      punkte: "38 von 48 Punkten",
    },
    eigene: {
      titel: "Eigene Übungen mit KI",
      text: "Übungen, Karten oder eine Zusammenfassung, wie du sie brauchst.",
      eingabe: "10 Übungen zu Vieta",
      los: "Los",
      vorschlaege: ["Zusammenfassung", "Lernkarten"],
    },
    matura: {
      titel: "Matura-Training",
      text: "Übe mit Aufgaben im Format der Matura.",
      teil1: "Mathe · Teil 1: Grundkompetenzen ",
      teil2: "Mathe · Teil 2: Vernetzung ",
      format: "Matura-Format",
    },
  },
  gemeinsam: {
    titel: "Gemeinsam lernen.",
    gruppen: { titel: "Gruppen", text: "Einladen per Link.", kopieren: "Kopieren" },
    teilen: {
      titel: "Stoff teilen",
      text: "Eine Person lädt hoch, alle lernen damit.",
      stoff1: "Mitose, Kapitel 3",
      fach1: "Bio",
      stoff2: "Past Perfect",
      fach2: "Englisch",
    },
    challenges: { titel: "Challenges", text: "Die Rangliste sehen nur die, die mitmachen.", du: "DU" },
    pass: {
      titel: "Gruppen-Pass",
      text: "Hat eure Lerngruppe 10 Mitglieder mit bestätigter E-Mail, bekommen alle Plus.",
      bestaetigt: "Bestätigt",
      mehr: "Mehr zum Gruppen-Pass →",
    },
    lehrkraft: {
      titel: "Lehrkraft gibt Stoff frei",
      text: "Wenn eure Schule auf Prepped ist.",
      beispiel: "Mag. Huber · Kapitel 5",
      neu: "neu",
    },
  },
  organisieren: {
    titel: "Termine und Checklisten.",
    checkliste: {
      titel: "Checkliste vor jeder Schularbeit",
      text: "Die Themen der Schularbeit als Liste zum Abhaken.",
      kopf: "SA Mathe · Fr ",
      punkte: ["Lösungsformel anwenden", "Diskriminante deuten", "Textaufgaben (Kap. 5)"],
    },
    kalender: {
      titel: "Prüfungskalender",
      text: "Alle Tests und Schularbeiten deiner Gruppe.",
      termine: [
        { datum: "MO 10", was: "Englisch Test", wann: "in 2 Tagen" },
        { datum: "FR 14", was: "Schularbeit Mathe", wann: "in 6 Tagen" },
        { datum: "DI 25", was: "Bio Test", wann: "in 17 Tagen" },
      ],
    },
    schule: {
      titel: "Finde deine Schule",
      text: "Dort findest du Stoff, den deine Lehrkräfte freigegeben haben.",
      suchen: "Suchen",
      treffer: "Schulseite · Stoff freigegeben",
    },
    ueberall: {
      titel: "Im Browser, als App installierbar",
      text: "",
      installieren: "+ Zum Startbildschirm",
    },
  },
  ehrlich: {
    titel: { vor: "Was Prepped ", hl: "nicht", nach: " macht." },
    punkte: [
      { titel: "Keine fertigen Hausübungen", text: "Der Tutor hilft dir beim Verstehen, nicht beim Abschreiben." },
      { titel: "Keine öffentlichen Ranglisten", text: "Challenges sieht nur, wer mitmacht." },
    ],
  },
  schluss: {
    startphase: { vor: "Bis ", nach: " ist alles gratis, auch Plus." },
    starten: "Kostenlos starten ",
    soFunktionierts: "So funktioniert's",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Features: study pages, flashcards, AI tutor, practice test · Prepped",
      beschreibung:
        "What Prepped can do: upload your material, study pages and flashcards, an AI tutor, groups, challenges, checklists and a test calendar. With Plus also exercises, practice tests and Matura training.",
    },
    held: {
      zeile1: "What Prepped",
      mark: "can do.",
      legende: "is part of Plus.",
      legendeStartphase: (kurz) => ` Free during the launch phase until ${kurz}.`,
      wegweiser: "Feature groups",
      gruppen: {
        lernen: "Learn",
        tutor: "AI tutor",
        ueben: "Practise and test",
        gemeinsam: "Together",
        organisieren: "Organise",
      },
    },
    lernen: {
      titel: "Your notes become a study page.",
      hochladen: {
        titel: "Upload your material",
        text: "A photo or a file. Several files become one study stack.",
        foto: "Photo",
        fertig: "done",
      },
      lernseiten: {
        titel: "Study pages",
        text: "Short explanations, the most important things first.",
        beispiel: "Quadratic equations",
      },
      lernkarten: {
        titel: "Flashcards",
        text: "",
        karten: ["Ablativus absolutus?", "Mitosis: 4 phases?", "What does D < 0 tell you?"],
      },
      podcast: {
        titel: "Podcast and audio version",
        text: "",
        beispiel: "Biology · Mitosis",
      },
    },
    tutor: {
      titel: "Helps you get there. Doesn't give you the answer.",
      lead: { vor: "The tutor knows your material. It gives you ", mark: "a hint first", nach: ", not the answer straight away." },
      chat: {
        label: "Example chat: the AI tutor gives a hint instead of the answer.",
        name: "Tutor · Latin",
        kennt: "knows: lessons 12 to 14",
        modus: "Hint mode",
        frage: "Is my translation right? “After the city had been captured, the citizens fled.”",
        tipp: "HINT",
        antwort: "Almost perfect. Have another look at “urbe capta”. What form is that, and what is the most elegant way to translate it?",
        loesung: "Ablativus absolutus!",
        chips: ["Quiz me", "Explain it more simply", "Another hint"],
      },
      limit: {
        label: "Tutor questions per day: Free 10, Plus 50",
        gratis: "Free",
        plus: "Plus",
        gratisWert: "10/day",
        plusWert: "50/day",
      },
      stoff: { titel: "Knows your material", text: "If it looks something up online, it shows you the sources." },
      tipps: { titel: "A hint first", text: "It only shows the answer after you've had a go." },
      foto: { titel: "Photo check", text: "It shows you where the mistake in your working is." },
      muendlich: { titel: "Spoken quiz", text: "" },
      einfach: { titel: "“Explain it more simply”", text: "" },
      latein: { titel: "Check your Latin translation", text: "" },
    },
    ueben: {
      titel: "Practise and test.",
      uebungen: {
        titel: "Exercises with new numbers",
        text: "Different numbers every time, with a worked solution.",
        frage: "Solve: 2x² − 8x + 6 = 0",
        neu: "↻ new numbers",
        weg: "Solution: D = 64 − 48 = 16, so two solutions …",
      },
      probetest: {
        titel: "Practice test with a grade",
        text: "Like a class test, with an approximate grade from 1 to 5, where 1 is best.",
        note: "Good!",
        punkte: "38 of 48 points",
      },
      eigene: {
        titel: "Your own exercises with AI",
        text: "Say what you need: exercises, cards or a summary.",
        eingabe: "10 exercises on Vieta's formulas",
        los: "Go",
        vorschlaege: ["Summary", "Flashcards"],
      },
      matura: {
        titel: "Matura training",
        text: "Practise with tasks in the format of the Matura (the Austrian school-leaving exam).",
        teil1: "Maths · Part 1: Core skills ",
        teil2: "Maths · Part 2: Linked tasks ",
        format: "Matura format",
      },
    },
    gemeinsam: {
      titel: "Study together.",
      gruppen: { titel: "Groups", text: "Invite people with a link.", kopieren: "Copy" },
      teilen: {
        titel: "Share material",
        text: "One person uploads, everyone learns with it.",
        stoff1: "Mitosis, chapter 3",
        fach1: "Biology",
        stoff2: "Past perfect",
        fach2: "English",
      },
      challenges: { titel: "Challenges", text: "Only the people taking part see the leaderboard.", du: "YOU" },
      pass: {
        titel: "Group pass",
        text: "If your study group has 10 members with a confirmed email address, everyone gets Plus.",
        bestaetigt: "Confirmed",
        mehr: "More about the group pass →",
      },
      lehrkraft: {
        titel: "Your teacher shares material",
        text: "If your school is on Prepped.",
        beispiel: "Mag. Huber · Chapter 5",
        neu: "new",
      },
    },
    organisieren: {
      titel: "Dates and checklists.",
      checkliste: {
        titel: "A checklist before every class test",
        text: "The topics of the class test as a list to tick off.",
        kopf: "Maths test · Fri ",
        punkte: ["Use the quadratic formula", "Interpret the discriminant", "Word problems (ch. 5)"],
      },
      kalender: {
        titel: "Test calendar",
        text: "All the tests and class tests in your group.",
        termine: [
          { datum: "MON 10", was: "English test", wann: "in 2 days" },
          { datum: "FRI 14", was: "Maths class test", wann: "in 6 days" },
          { datum: "TUE 25", was: "Biology test", wann: "in 17 days" },
        ],
      },
      schule: {
        titel: "Find your school",
        text: "There you'll find material your teachers have shared.",
        suchen: "Search",
        treffer: "School page · material shared",
      },
      ueberall: {
        titel: "In the browser, installable as an app",
        text: "",
        installieren: "+ Add to home screen",
      },
    },
    ehrlich: {
      titel: { vor: "What Prepped ", hl: "doesn't", nach: " do." },
      punkte: [
        { titel: "No ready-made homework", text: "The tutor helps you understand, not copy." },
        { titel: "No public leaderboards", text: "Only the people taking part see challenges." },
      ],
    },
    schluss: {
      startphase: { vor: "Until ", nach: ", everything is free, including Plus." },
      starten: "Start for free ",
      soFunktionierts: "How it works",
    },
  },
};
