/**
 * Sprachdatei (lib/sprache.ts) für die Einführung (components/Tour.tsx, Teil der Schüler:innen und die Knöpfe) und die
 * Kurz-Touren der Seiten (components/SeitenTour.tsx), auch die Touren für Lehrkräfte.
 */
import type { Sprachdatei } from "@/lib/sprache";

type Teil = { titel: string; text: string };

const de = {
  knoepfe: {
    zeigMir: "Zeig mir's",
    losGehts: "Los geht's",
    verstanden: "Verstanden",
    weiter: "Weiter",
    zurueck: "Zurück",
    ueberspringen: "Überspringen",
    von: (nr: number, alle: number) => `${nr} von ${alle}`,
    neu: "Neu",
  },
  hallo: (vorname: string) => `Willkommen bei Prepped${vorname ? `, ${vorname}` : ""}.`,
  startklar: "Startklar.",
  start: {
    titel: "",
    text: "Wir zeigen dir kurz, wo alles ist.",
  } as Teil,
  heute: { titel: "Heute", text: "Nächste Prüfung, offene Abgaben und wo du zuletzt gelernt hast." } as Teil,
  tutor: {
    titel: "Frag den Tutor",
    text: "Kennt deinen Stoff und deine Prüfungstermine. Du kannst ihm auch ein Foto aus dem Heft schicken.",
  } as Teil,
  lernen: { titel: "Lernen", text: "Alle Fächer mit Lernseiten, Lernkarten und Übungen." } as Teil,
  hochladen: {
    titel: "Hochladen",
    mitLehrkraft: "Mitschrift oder Foto hochladen. Deine Lehrkraft macht Lernstoff daraus.",
    gruppe: "Mitschrift oder Foto hochladen. In einer Gruppe wird daraus Lernstoff für alle.",
    sonst: "Mitschrift oder Foto hochladen.",
    selbst: "Lade eine Mitschrift oder ein Foto hoch. Daraus werden Lernseiten und Lernkarten.",
  },
  gruppen: {
    titel: "Gruppen",
    text: "Deine Klassen und Lerngruppen. Gründe eine Gruppe oder tritt mit einem Code bei.",
    lehrkraft: "Über „Frage an die Lehrkraft“ erreichst du deine Lehrkraft direkt.",
  },
  ueben: {
    titel: "Üben",
    text: (matura: boolean, fehlerheft: boolean) => `Übungssets aus deinem Stoff${matura ? ", Matura-Training" : ""}${fehlerheft ? " und dein Fehlerheft" : ""}.`,
  },
  postfach: {
    titel: "Postfach",
    mitLehrkraft: "Mitteilungen deiner Lehrkräfte, Antworten und bald fällige Abgaben.",
    sonst: "Einladungen, Antworten und alles, was neu ist.",
  },
  suchen: { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite und jedes Thema." } as Teil,
  deinKonto: { titel: "Dein Konto", text: "Profil, Einstellungen und Hilfe. Unter „Einstellungen“ startest du diese Tour nochmal." } as Teil,
  app: { titel: "Prepped als App", text: "Leg Prepped auf deinen Startbildschirm. Zuletzt geöffnete Lernseiten funktionieren dann auch ohne Internet." } as Teil,
  ende: "Fragen? „Hilfe“ findest du im Konto-Menü.",
  links: { faecher: "Fächer ansehen", tutor: "Tutor fragen", freunde: "Freunde einladen" },
  /** Tour für Lehrkräfte und Admin */
  lehrkraft: {
    start: "Mit Prepped machst du aus deinem Unterrichtsmaterial Lernstoff für deine Klassen und siehst, wo sie stehen. Wir zeigen dir kurz, wo du was findest.",
    stoff: (podcast: boolean) =>
      [
        "Lernseiten im Baukasten selbst bauen – oder die KI baut sie aus deinem Material (PDF, Fotos, Word).",
        `Lernkarten, Übungen${podcast ? " und eine Hörfassung" : ""} entstehen auf Wunsch gleich mit.`,
        "Unter „Zur Freigabe“ warten Einreichungen deiner Schüler:innen.",
      ].join(" "),
    bauNeu: {
      modi: "Baukasten in zwei Stufen: Einfach (wenige Bausteine, große Knöpfe) oder Profi (alles)",
      mathe: "Mathe-Bausteine: Rechenweg Schritt für Schritt, Varianten mit neuen Zahlen, Graph mit Reglern",
      faecher: "Bausteine für Geschichte, Bio, Chemie & Co.: Zeitstrahl-Quiz, Ursache → Folge, Beschriftung, Kreislauf",
      sprachen: "Vokabeltrainer: zu jedem Sprach-Thema Vokabeln und Verben zum Üben",
      physik: "Physik-Bausteine: s-t/v-t-Diagramm, Kräfte mit Pfeilen, Schwingung und Welle",
      chemie: "Chemie-Bausteine: Molekül (3D drehbar) und Reaktionsgleichung zum Ausgleichen",
      code: "Informatik-Baustein „Code ausführen“: Aufgabe, Startcode, Tests und Musterlösung (Python oder JavaScript)",
      sql: "Datenbank-Baustein „SQL-Übung“: Beispiel-Datenbank, Aufgabe und Musterlösung – Prepped vergleicht die Ergebnisse",
      er: "Datenbank-Baustein „ER-Diagramm“: Entitäten, Beziehungen (1:1, 1:n, n:m) – Relationenmodell und CREATE TABLE macht Prepped",
      karteNetz: "Karte mit Markern (auch „Setz den Pin“) und Begriffsnetz",
      bilder: "Bild mit Antippstellen und Bilder-Quiz",
    },
    unterrichtNeu: {
      live: "Unterricht lebt: neue Einreichungen und wer gerade übt, ohne Neuladen",
      stolper: "Stolperstellen: welche Aufgabe die Klasse oft falsch hat, mit Erklär-Vorschlag",
    },
    neuImUnterricht: { titel: "Neu im Unterricht", text: "Das hilft dir jetzt in deinen Kursen:" } as Teil,
    unterricht: {
      titel: "Unterricht",
      text: "Deine Klassen und Kurse: Schüler:innen einladen, Aufgabenblätter (auch mit Bonus-Beispielen), Prüfungen, Termine und Mitteilungen. Zum Ausprobieren kannst du einen Beispielkurs anlegen.",
    } as Teil,
    baukasten: "Baukasten",
    neuImBaukasten: { titel: "Neu im Baukasten", text: "Diese Funktionen sind ganz neu – probier sie aus:" } as Teil,
    abgaben: { titel: "Abgaben", text: "Was deine Schüler:innen bei Schreibaufgaben geschrieben haben – mit der Korrektur der KI." } as Teil,
    postfach: { titel: "Postfach", text: "Fragen deiner Schüler:innen und eingereichte Mitschriften. Die Zahl zeigt, was neu ist." } as Teil,
    schnell: { titel: "Schnell erledigt", text: "Die häufigsten Aufgaben mit einem Klick – auch Schularbeitstermine aus einem Foto des Plans einlesen." } as Teil,
    tutor: { titel: "Tutor", text: "Derselbe KI-Tutor wie bei den Schüler:innen – gut, um auszuprobieren, was sie sehen." } as Teil,
    admin: { titel: "Admin", text: "Schulen und Klassen, Personen, Inhalte, KI, Postfach und die Feature-Schalter – unten Server und System (E-Mail, Sicherheit, Impressum)." } as Teil,
    suchen: { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite, jeden Kurs und jedes Thema." } as Teil,
    konto: {
      titel: "Dein Konto",
      text: (admin: boolean) => `Profil, Merkzettel${admin ? "" : ", Mitgliedschaft"}, Einstellungen (hell/dunkel) und Hilfe. Unter „Einstellungen“ kannst du diese Tour nochmal starten.`,
    },
    ende: "Viel Freude mit Prepped! Tipp: Aufgabenblätter kannst du auch direkt als Teams-Aufgabe anlegen – der Knopf ist auf der Seite jedes Blatts.",
    links: { thema: "Erstes Thema anlegen", einladen: "Schüler:innen einladen" },
  },
};

export const TOUR_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    knoepfe: {
      zeigMir: "Show me",
      losGehts: "Let's go",
      verstanden: "Got it",
      weiter: "Next",
      zurueck: "Back",
      ueberspringen: "Skip",
      von: (nr, alle) => `${nr} of ${alle}`,
      neu: "New",
    },
    hallo: (vorname) => `Welcome to Prepped${vorname ? `, ${vorname}` : ""}.`,
    startklar: "All set.",
    start: {
      titel: "",
      text: "A quick look at where everything is.",
    },
    heute: { titel: "Today", text: "Your next exam, open assignments and where you last studied." },
    tutor: {
      titel: "Ask the tutor",
      text: "Knows your material and your exam dates. You can also send it a photo from your exercise book.",
    },
    lernen: { titel: "Learn", text: "All subjects with study pages, flashcards and practice." },
    hochladen: {
      titel: "Upload",
      mitLehrkraft: "Upload notes or a photo. Your teacher turns them into study material.",
      gruppe: "Upload notes or a photo. In a group, it becomes study material for everyone.",
      sonst: "Upload notes or a photo.",
      selbst: "Upload notes or a photo. It becomes study pages and flashcards.",
    },
    gruppen: {
      titel: "Groups",
      text: "Your classes and study groups. Start a group or join one with a code.",
      lehrkraft: "With “Ask your teacher” you can reach your teacher directly.",
    },
    ueben: {
      titel: "Practice",
      text: (matura, fehlerheft) => `Practice sets from your material${matura ? ", Matura training" : ""}${fehlerheft ? " and your mistake log" : ""}.`,
    },
    postfach: {
      titel: "Inbox",
      mitLehrkraft: "Announcements from your teachers, answers and assignments due soon.",
      sonst: "Invitations, answers and everything that's new.",
    },
    suchen: { titel: "Search", text: "With Ctrl+K (⌘K on a Mac) you can find any page and topic." },
    deinKonto: { titel: "Your account", text: "Profile, settings and help. Under “Settings” you can start this tour again." },
    app: { titel: "Prepped as an app", text: "Put Prepped on your home screen. Pages you opened recently then also work without internet." },
    ende: "Questions? You'll find “Help” in the account menu.",
    links: { faecher: "View subjects", tutor: "Ask the tutor", freunde: "Invite friends" },
    lehrkraft: {
      start: "With Prepped you turn your teaching material into study material for your classes, and you can see where they stand. Here's a quick look at where everything is.",
      stoff: (podcast) =>
        [
          "Build study pages yourself in the builder, or let the AI build them from your material (PDF, photos, Word).",
          `Flashcards, exercises${podcast ? " and an audio version" : ""} can be created along with them if you like.`,
          "Under “To approve” you'll find submissions from your students.",
        ].join(" "),
      bauNeu: {
        modi: "Builder in two levels: Simple (few blocks, big buttons) or Pro (everything)",
        mathe: "Maths blocks: step-by-step working, variants with new numbers, graph with sliders",
        faecher: "Blocks for history, biology, chemistry & co.: timeline quiz, cause → effect, labelling, cycle",
        sprachen: "Vocabulary trainer: words and verbs to practise for every language topic",
        physik: "Physics blocks: distance-time/velocity-time graph, forces with arrows, oscillation and wave",
        chemie: "Chemistry blocks: molecule (rotatable 3D) and chemical equation to balance",
        code: "Computer science block “Run code”: task, starter code, tests and model solution (Python or JavaScript)",
        sql: "Database block “SQL exercise”: sample database, task and model solution – Prepped compares the results",
        er: "Database block “ER diagram”: entities, relationships (1:1, 1:n, n:m) – Prepped derives the relational model and CREATE TABLE",
        karteNetz: "Map with markers (also “drop the pin”) and concept map",
        bilder: "Picture with tap points and picture quiz",
      },
      unterrichtNeu: {
        live: "Live teaching view: new submissions and who is practising right now, without reloading",
        stolper: "Stumbling blocks: which task the class often gets wrong, with a suggested explanation",
      },
      neuImUnterricht: { titel: "New in teaching", text: "This helps you in your courses now:" },
      unterricht: {
        titel: "Teaching",
        text: "Your classes and courses: invite students, exercise sheets (also with bonus exercises), exams, dates and announcements. To try it out, you can create a sample course.",
      },
      baukasten: "Builder",
      neuImBaukasten: { titel: "New in the builder", text: "These features are brand new. Try them out:" },
      abgaben: { titel: "Assignments", text: "What your students wrote for writing tasks, with the AI's corrections." },
      postfach: { titel: "Inbox", text: "Questions from your students and submitted notes. The number shows what's new." },
      schnell: { titel: "Quick actions", text: "The most common tasks in one click, including importing class test dates from a photo of the schedule." },
      tutor: { titel: "Tutor", text: "The same AI tutor your students use. Good for trying out what they see." },
      admin: { titel: "Admin", text: "Schools and classes, people, content, AI, inbox and the feature switches. Further down: server and system (email, security, imprint)." },
      suchen: { titel: "Search", text: "With Ctrl+K (⌘K on a Mac) you can find every page, every course and every topic." },
      konto: {
        titel: "Your account",
        text: (admin) => `Profile, saved items${admin ? "" : ", membership"}, settings (light/dark) and help. Under “Settings” you can start this tour again.`,
      },
      ende: "Enjoy Prepped! Tip: you can also create exercise sheets directly as a Teams assignment. The button is on the page of each sheet.",
      links: { thema: "Create your first topic", einladen: "Invite students" },
    },
  },
};

/**
 * Kurz-Touren der Seiten (components/SeitenTour.tsx) auf Englisch: je Seite die Schritte in derselben Reihenfolge,
 * nur Titel und Text.
 */
export const SEITEN_TOUREN_EN: Partial<Record<string, Teil[]>> = {
  tutor: [
    { titel: "Your conversations", text: "On the left are your previous conversations. “+ New conversation” starts fresh." },
    {
      titel: "Choose a subject",
      text: "Choose a subject, then the tutor only searches there and answers more precisely. If you need something current or sources, it searches the web by itself and shows you the sources.",
    },
    { titel: "Ask or quick start", text: "Type your question below, with 📷 a photo from your exercise book too. Or tap a tile, e.g. “Oral quiz” or “Practice questions”." },
  ],
  thema: [
    { titel: "The sections", text: "Every topic has sections: full material, flashcards, practice, practice test. Start with the material." },
    { titel: "Practise on your own", text: "Get practice built for exactly this topic, or explain it to the AI and see what's still missing." },
  ],
  abgabe: [
    { titel: "Tick off", text: "Tap every exercise you've done. It's saved straight away. The “?” sends a question about that exercise to your teacher." },
    { titel: "Bonus exercises", text: "The gold exercises are optional. Get all of one level and you earn the plus. Your teacher sees it in their table." },
    { titel: "Your progress", text: "Here you can see how many are done and how many are needed (the line)." },
  ],
  fehlerheft: [
    { titel: "Your mistake log", text: "Whatever you got wrong in practice ends up here automatically. Get it right next time and it's done." },
    { titel: "Your typical mistakes", text: "Prepped spots which kinds of mistakes you make more often, with a tip and a practice set that targets exactly them." },
    { titel: "Mock class test", text: "From your mistakes the AI builds a mock class test with new tasks. Best done in exam mode with a timer." },
  ],
  kurs: [
    { titel: "Everything about the course", text: "Use this bar to jump to announcements, material, assignments, exams and students." },
    { titel: "What you're doing right now", text: "Tick the topics you're covering right now. Exactly these are what students see at the top under “In class”." },
    { titel: "Bring in students", text: "Show a code, send a link or create accounts yourself." },
  ],
  editor: [
    {
      titel: "Blocks",
      text: "Here you add blocks: text, key-point box, quiz, gap fill, calculations with random numbers, functions with sliders, writing tasks with AI correction and more. For tasks you can add hints in stages.",
    },
    { titel: "Save and publish", text: "Don't forget to save. Students only see the page once “published” is ticked." },
    { titel: "Preview", text: "On the right you see the page the way students see it." },
    { titel: "Audio version", text: "The page to listen to, as a conversation between two voices. You can listen to it before publishing and have it recreated." },
  ],
  stoffthema: [
    {
      titel: "New page with AI",
      text: "Choose material or paste the content as text, plus a few words for the AI if you like. To build just one kind (e.g. official Matura tasks), use the option for one specific kind.",
    },
    {
      titel: "The AI suggests",
      text: "The AI suggests which pages it will build: summary, exercises, flashcards … You tick what you want, reply to it if needed and build. Everything stays a draft until you publish it.",
    },
    { titel: "Material", text: "PDFs, photos, Word files, links and videos: the AI builds your pages from these." },
  ],
  baukasten: [
    { titel: "Left: blocks", text: "Tap them or drag them onto the page. You can also use / on the keyboard." },
    { titel: "On the right you edit what you clicked", text: "Click a block on the page, and its fields and the AI help appear on the right." },
    { titel: "Done? Publish.", text: "Until then the page is a draft. Your class sees it as soon as the topic is assigned to their course." },
  ],
  matura: [
    { titel: "Choose a subject", text: "Maths (AHS or BHS), German, English, other languages, Latin or the oral Matura." },
    { titel: "Part, area, level", text: "Like the real Matura: which exam part, which content area or language level. The AI builds new tasks in the official formats every time." },
    { titel: "Real tasks", text: "The real exams with solutions are available from the Ministry of Education. Your teacher can also make them interactive in Prepped." },
  ],
  gruppen: [
    { titel: "Your groups", text: "Your groups are listed here. Tap one: the group's exam dates, study material and files are in there." },
    { titel: "Start a group", text: "Type a name, done. Then invite the others with a code." },
    { titel: "Join with a code", text: "Type a code from friends or your teacher here, and you're in straight away." },
    { titel: "Group, class, course", text: "You start groups yourselves. Your teacher creates classes and courses, and you join with a code." },
  ],
  uebungen: [
    { titel: "New practice set", text: "Choose a topic, types of practice and difficulty, and the AI builds tasks for you. As often as you like." },
    { titel: "Mistake log", text: "Whatever you got wrong ends up here. Get it right next time and it's done." },
    { titel: "Matura training", text: "Tasks in the formats of the real Matura: maths, languages, German, Latin and oral." },
  ],
};
