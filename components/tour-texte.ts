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
  /** „A, B und C“ */
  und: " und ",
  hallo: (vorname: string) => `Willkommen bei Prepped${vorname ? `, ${vorname}` : ""}!`,
  startklar: "Du bist startklar!",
  lernenListe: {
    pruefungen: "Prüfungen mit Kalender",
    abgaben: "deine Abgaben mit freiwilligen Bonus-Beispielen",
    fehlerheft: "das Fehlerheft",
    matura: "die Matura",
    formelsammlung: "die Formelsammlung",
    merkzettel: "dein Merkzettel",
  },
  neues: {
    sprachen: "Vokabeltrainer: in Sprach-Fächern Wörter tippen und Verben konjugieren, bis sie sitzen",
    probeschularbeit: "Probeschularbeit: die KI stellt eine Schularbeit mit Uhr und Note zusammen",
    notenrechner: "Notenrechner: was brauchst du bei der nächsten Schularbeit für den Zweier?",
    dranbleiben: "Dranbleiben: Tagesziel, Serie und ein Lernplan bis zur Prüfung",
    mathe: "Mathe zum Mitrechnen: Rechenweg Schritt für Schritt, Graphen mit Reglern",
    physik: "Physik zum Ausprobieren: Bewegungs-Diagramme, Kraftpfeile und Wellen mit Reglern",
    chemie: "Chemie zum Anfassen: Moleküle drehen, Reaktionsgleichungen selbst ausgleichen",
    code: "Programmieren direkt auf der Lernseite: Python oder JavaScript schreiben, ausführen und mit Tests prüfen",
    sql: "SQL üben direkt auf der Lernseite: Abfragen an einer Beispiel-Datenbank, Prepped sagt, was im Ergebnis noch fehlt",
    er: "Datenbanken: ER-Diagramm mit Relationenmodell, CREATE TABLE selbst schreiben und in einer echten Datenbank prüfen",
    karteNetz: "Karten mit Orten zum Aufdecken und Begriffsnetze zum Vervollständigen",
    bilder: "Bilder zum Antippen und Bilder-Quiz",
    ueben: "Beim Üben denkt Prepped mit: Felder melden sich sofort, vorher schätzen, am Ende ein klarer nächster Schritt",
    heute: "„Heute“ weiß, was gestern war: Kurz-Revanche für alte Fehler, der Lernplan passt sich an",
    puls: "Klassen-Puls: wie viele aus deiner Klasse heute schon geübt haben (anonym)",
  },
  gruppenExtra: { kalender: "einen gemeinsamen Prüfungskalender", challenges: "Challenges mit Rangliste" },
  konto: {
    profilAvatar: "dein Profil mit eigenem Avatar",
    profil: "dein Profil",
    chats: "deine Tutor-Chats",
    freunde: "Freunde einladen",
    rest: "Mitgliedschaft, Einstellungen (hell/dunkel) und Hilfe",
  },
  start: {
    titel: "",
    text: "Hier lernst du für Schularbeiten, Tests und die Matura – mit deinem Stoff, Übungen und einem KI-Tutor. In einer Minute zeigen wir dir, wo alles ist.",
  } as Teil,
  heute: { titel: "Heute", text: "Deine Startseite: der Countdown bis zur nächsten Prüfung, offene Abgaben und wo du zuletzt gelernt hast." } as Teil,
  tutor: {
    titel: "Frag den Tutor",
    text: "Der KI-Tutor kennt den Stoff deiner Fächer und deine Prüfungstermine. Schick ihm ruhig ein Foto aus dem Heft. Für Aktuelles oder Quellen sucht er selbst im Internet.",
  } as Teil,
  lernen: { titel: "Lernen", text: (liste: string) => `Alle Fächer mit Lernseiten, Lernkarten, Übungen und Probetests${liste ? ` – dazu ${liste}` : ""}.` },
  neuDabei: { titel: "Neu dabei", text: "Diese Funktionen sind ganz neu – probier sie aus:" } as Teil,
  hochladen: {
    titel: "Hochladen",
    mitLehrkraft: "Mitschrift oder Foto aus dem Unterricht hochladen – deine Lehrkraft macht Lernstoff daraus.",
    gruppe: "Mitschrift oder Foto hochladen. In einer Gruppe baut die KI daraus Lernseite, Lernkarten und Übungen für alle.",
    sonst: "Mitschrift oder Foto hochladen – daraus kann Lernstoff für dich und andere werden.",
    selbst: "Mitschrift oder Foto hochladen, Fach oder Lerngruppe wählen – die KI baut dir gleich Lernseiten, Lernkarten und Übungen daraus.",
  },
  gruppen: {
    titel: "Gruppen",
    text: "Deine Klassen und Lerngruppen. Gründe eine Gruppe mit deinen Freund:innen oder tritt mit einem Code bei.",
    extra: (liste: string) => `In jeder Gruppe gibt's ${liste}.`,
    lehrkraft: "Über „Frage an die Lehrkraft“ erreichst du deine Lehrkraft direkt.",
  },
  ueben: {
    titel: "Üben",
    text: (matura: boolean, fehlerheft: boolean, tagesziel: boolean) =>
      `Übungssets aus deinem Stoff${matura ? ", Matura-Training" : ""}${fehlerheft ? " und dein Fehlerheft, das deine typischen Fehler erkennt" : ""}. Oder erklär ein Thema der KI – sie fragt nach, bis es sitzt.${tagesziel ? " Hier siehst du auch, wie weit du mit deinem Tagesziel bist." : ""}`,
  },
  postfach: {
    titel: "Postfach",
    mitLehrkraft: "Die Glocke: Mitteilungen deiner Lehrkräfte, Antworten auf deine Fragen und bald fällige Abgaben.",
    sonst: "Die Glocke: Einladungen in Gruppen, Antworten und alles, was neu ist.",
  },
  suchen: { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite, jedes Thema und jede Prüfung." } as Teil,
  deinKonto: { titel: "Dein Konto", text: (liste: string) => `Hier findest du ${liste}. Unter „Einstellungen“ kannst du diese Tour nochmal starten.` },
  app: { titel: "Prepped als App", text: "Leg Prepped auf deinen Startbildschirm – dann öffnet es sich wie eine App, und gemerkte Seiten gehen auch offline." } as Teil,
  ende: "Viel Erfolg beim Lernen! Antworten auf häufige Fragen findest du unter „Hilfe“ im Konto-Menü.",
  links: { faecher: "Fächer ansehen", tutor: "Tutor fragen", freunde: "Freunde einladen" },
  /** Tour für Lehrkräfte und Admin */
  lehrkraft: {
    start: "Mit Prepped machst du aus deinem Unterrichtsmaterial Lernstoff für deine Klassen – und siehst, wo sie stehen. In einer Minute zeigen wir dir, wo du was findest.",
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
    und: " and ",
    hallo: (vorname) => `Welcome to Prepped${vorname ? `, ${vorname}` : ""}!`,
    startklar: "You're all set!",
    lernenListe: {
      pruefungen: "exams with a calendar",
      abgaben: "your assignments with optional bonus exercises",
      fehlerheft: "the mistake log",
      matura: "the Matura",
      formelsammlung: "the formula booklet",
      merkzettel: "your saved items",
    },
    neues: {
      sprachen: "Vocab trainer: in language subjects, type words and conjugate verbs until they stick",
      probeschularbeit: "Mock class test: the AI puts together a class test with a timer and a grade",
      notenrechner: "Grade calculator: what do you need in the next class test for a 2?",
      dranbleiben: "Stay on track: daily goal, streak and a study plan up to the exam",
      mathe: "Maths to work along with: step-by-step working, graphs with sliders",
      physik: "Physics to try out: motion graphs, force arrows and waves with sliders",
      chemie: "Hands-on chemistry: rotate molecules, balance chemical equations yourself",
      code: "Coding right on the learning page: write Python or JavaScript, run it and check it with tests",
      sql: "Practise SQL right on the learning page: queries against a sample database, Prepped tells you what is still missing",
      er: "Databases: ER diagram with relational model, write CREATE TABLE yourself and check it in a real database",
      karteNetz: "Maps with places to reveal and concept maps to complete",
      bilder: "Pictures to tap and picture quizzes",
      ueben: "Prepped thinks along while you practise: fields react right away, guess first, a clear next step at the end",
      heute: "“Today” remembers yesterday: quick rematch for old mistakes, the study plan adapts",
      puls: "Class pulse: how many in your class have practised today (anonymous)",
    },
    gruppenExtra: { kalender: "a shared exam calendar", challenges: "challenges with a leaderboard" },
    konto: {
      profilAvatar: "your profile with your own avatar",
      profil: "your profile",
      chats: "your tutor chats",
      freunde: "invite friends",
      rest: "membership, settings (light/dark) and help",
    },
    start: {
      titel: "",
      text: "This is where you study for class tests, tests and the Matura, with your material, practice and an AI tutor. In one minute we'll show you where everything is.",
    },
    heute: { titel: "Today", text: "Your home page: the countdown to your next exam, open assignments and where you last studied." },
    tutor: {
      titel: "Ask the tutor",
      text: "The AI tutor knows the material of your subjects and your exam dates. Feel free to send it a photo from your exercise book. For current topics or sources it searches the web by itself.",
    },
    lernen: { titel: "Learn", text: (liste) => `All subjects with study pages, flashcards, practice and practice tests${liste ? `, plus ${liste}` : ""}.` },
    neuDabei: { titel: "New", text: "These features are brand new. Try them out:" },
    hochladen: {
      titel: "Upload",
      mitLehrkraft: "Upload notes or a photo from class. Your teacher turns them into study material.",
      gruppe: "Upload notes or a photo. In a group, the AI turns them into a study page, flashcards and practice for everyone.",
      sonst: "Upload notes or a photo. They can become study material for you and others.",
      selbst: "Upload notes or a photo, pick a subject or study group, and the AI builds study pages, flashcards and practice from it right away.",
    },
    gruppen: {
      titel: "Groups",
      text: "Your classes and study groups. Start a group with your friends or join one with a code.",
      extra: (liste) => `Every group has ${liste}.`,
      lehrkraft: "With “Ask your teacher” you can reach your teacher directly.",
    },
    ueben: {
      titel: "Practice",
      text: (matura, fehlerheft, tagesziel) =>
        `Practice sets from your material${matura ? ", Matura training" : ""}${fehlerheft ? " and your mistake log, which spots your typical mistakes" : ""}. Or explain a topic to the AI: it asks questions until it sticks.${tagesziel ? " Here you can also see how far you are with your daily goal." : ""}`,
    },
    postfach: {
      titel: "Inbox",
      mitLehrkraft: "The bell: announcements from your teachers, answers to your questions and assignments due soon.",
      sonst: "The bell: invitations to groups, answers and everything that's new.",
    },
    suchen: { titel: "Search", text: "With Ctrl+K (⌘K on a Mac) you can find any page, topic and exam." },
    deinKonto: { titel: "Your account", text: (liste) => `Here you'll find ${liste}. Under “Settings” you can start this tour again.` },
    app: { titel: "Prepped as an app", text: "Put Prepped on your home screen. Then it opens like an app, and saved pages also work offline." },
    ende: "Good luck with your studies! You'll find answers to common questions under “Help” in the account menu.",
    links: { faecher: "View subjects", tutor: "Ask the tutor", freunde: "Invite friends" },
    lehrkraft: {
      start: "With Prepped you turn your teaching material into study material for your classes, and you can see where they stand. In one minute we'll show you where everything is.",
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
