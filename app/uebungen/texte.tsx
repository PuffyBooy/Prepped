/**
 * Sprachdatei (lib/sprache.ts) für „Üben“: Übersicht (/uebungen), ein Übungsset (/uebungen/[id]), neues Set
 * (/uebungen/neu) und Fehlerheft (/uebungen/fehlerheft). Dazu kleine Helfer für Datum und Noten, die auch
 * Matura, Notenrechner, Dranbleiben, Probeschularbeit und Prüfungen verwenden. Läuft am Server und im Browser.
 */
import type { ReactNode } from "react";
import { SPRACHEN, type Sprachdatei, type Sprache } from "@/lib/sprache";
import { datumKurz, datumMitZeit, ZEITZONE } from "@/lib/zeit";
import { komma, NOTE_NAME, NOTE_TEXT } from "@/lib/notenschluessel";

// ——— Helfer: Deutsch bleibt genau wie bisher (lib/zeit.ts, lib/notenschluessel.ts), Englisch mit eigenem Format ———

/** Wie datumKurz (lib/zeit.ts), aber in der Sprache der Seite */
export function datumKurzIn(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de") return datumKurz(wert);
  if (!wert) return "–";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
}

/** Wie datumMitZeit (lib/zeit.ts), aber in der Sprache der Seite */
export function datumMitZeitIn(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de") return datumMitZeit(wert);
  if (!wert) return "never";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  return d.toLocaleString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** „TT.MM.JJJJ“ aus „JJJJ-MM-TT“ (Englisch: TT/MM/JJJJ) */
export function datumZahlen(datum: string, sprache: Sprache): string {
  return datum.split("-").reverse().join(sprache === "de" ? "." : "/");
}

/** Noten 1–5 als Wort: Deutsch „Sehr gut“ …, Englisch „Very good“ … (die Zahl steht immer dabei) */
const NOTE_TEXT_EN = ["", "Very good", "Good", "Satisfactory", "Sufficient", "Not sufficient"] as const;
export function noteText(note: number, sprache: Sprache): string {
  return sprache === "de" ? NOTE_TEXT[note] : NOTE_TEXT_EN[note];
}

/** „Einser“, „Zweier“ … (Englisch: „a 1“, „a 2“ …) */
export function noteName(note: number, sprache: Sprache): string {
  return sprache === "de" ? NOTE_NAME[note] : `a ${note}`;
}

/** Zahl mit Komma (Deutsch, wie komma in lib/notenschluessel.ts) bzw. mit Punkt (Englisch) */
export function zahl(x: number, sprache: Sprache, stellen = 1): string {
  return sprache === "de" ? komma(x, stellen) : x.toFixed(stellen);
}

/** Übungsarten (SET_ARTEN in lib/uebungen.ts) auf Englisch, nach Typ */
const ARTEN_EN: Record<string, string> = {
  quiz: "Quiz (multiple choice)",
  richtigfalsch: "True or false",
  lueckentext: "Fill in the gaps",
  zuordnen: "Matching",
  reihenfolge: "Put in order",
  rechnen: "Calculations",
  fehlersuche: "Spot the mistake",
  erklaeren: "In your own words",
  vokabeln: "Vocabulary",
  lernkarten: "Flashcards",
  aufgaben: "Tasks with solutions and hints",
  schreiben: "Writing task (marked by AI)",
};
export function artName(typ: string, name: string, sprache: Sprache): string {
  return sprache === "de" ? name : (ARTEN_EN[typ] ?? name);
}

/** Schwierigkeiten (SCHWIERIGKEITEN in lib/uebungen.ts) auf Englisch, nach Wert */
const SCHWIERIGKEITEN_EN: Record<string, string> = {
  leicht: "easy",
  mittel: "medium",
  schwer: "hard (like the class test)",
  gemischt: "mixed, from easy to hard",
};
export function schwierigkeitName(wert: string, name: string, sprache: Sprache): string {
  return sprache === "de" ? name : (SCHWIERIGKEITEN_EN[wert] ?? name);
}

/** Fehlerarten (FEHLERARTEN in lib/fehlerarten.ts) auf Englisch, nach Art */
const FEHLERARTEN_EN: Record<string, { name: string; tipp: string }> = {
  vorzeichen: { name: "Signs", tipp: "A minus in front of brackets flips every sign inside, and minus times minus is plus. Write the sign down at every step." },
  komma: { name: "Decimal point and place value", tipp: "Estimate the result first: roughly 3, 30 or 300? Take extra care when converting units and multiplying decimals." },
  runden: { name: "Rounding", tipp: "Only round at the very end and keep working with exact intermediate results. The task tells you how many decimal places." },
  kehrwert: { name: "Fraction upside down (reciprocal)", tipp: "What goes on top, what goes on the bottom? Dividing by a fraction means multiplying by its reciprocal." },
  faktor2: { name: "Half or double", tipp: "Is a ½ missing (triangle, mean, trapezium) or did something get counted twice? Compare the formula with the task word by word." },
  rechenfehler: { name: "Calculation error", tipp: "Check your answer (put the result back in) or do a rough estimate. Write your steps neatly one below the other." },
  ansatz: { name: "Approach / wrong formula", tipp: "First work out: what are you looking for, what is given? Then find the right formula in the key box and match up the values." },
  klammern: { name: "Brackets and order of operations", tipp: "Multiplication and division before addition and subtraction, brackets first, powers before multiplication. When expanding, multiply every term by every term." },
  einheiten: { name: "Units", tipp: "Convert everything into the same unit before you calculate, and write the unit next to the result." },
  abschreiben: { name: "Copying mistake", tipp: "Compare the task and your steps again when you copy them over: often a different number has suddenly crept in." },
  akzente: { name: "Accents", tipp: "Accents are part of the word and often change its meaning (está – esta, sí – si). Always learn words with their accent and remember the stress rules." },
  artikel: { name: "Articles and gender", tipp: "Always learn nouns with their article (el libro, la casa). Endings help: -o is usually masculine, -a usually feminine. Learn the exceptions separately." },
  endungen: { name: "Endings (conjugation)", tipp: "The stem is right but the ending isn't: check the person and tense. Say conjugation tables out loud and practise them with example sentences." },
  rechtschreibung: { name: "Spelling / typos", tipp: "Read slowly and compare letter by letter. Write tricky words down once while you learn them." },
  verwechslung: { name: "Mix-up", tipp: "Put similar terms side by side and write down the difference in one sentence. Practise both directions with flashcards." },
  grammatik: { name: "Grammar", tipp: "Look up the rule and make 3 example sentences of your own. When proofreading, look out for just this one thing." },
  wortschatz: { name: "Vocabulary", tipp: "Collect words that fit the topic (a word field) and use them in your own sentences. Don't translate word for word from German." },
  satzbau: { name: "Sentence structure", tipp: "Compare word order with model sentences. Write short, clear sentences and then link them." },
  zeichensetzung: { name: "Punctuation", tipp: "Spanish: ¿…? and ¡…! at the start of the sentence too. Check commas before subordinate clauses." },
  inhalt: { name: "Content / task not completed", tipp: "Before you write, tick off the points in the task and make a short outline." },
};
export function fehlerart(art: string, de: { name: string; tipp: string }, sprache: Sprache): { name: string; tipp: string } {
  return sprache === "de" ? de : (FEHLERARTEN_EN[art] ?? de);
}

// ——— Texte ———

const de = {
  // /uebungen
  uebersicht: {
    titel: "Üben",
    status: { wartet: "wird gebaut …", laeuft: "wird gebaut …", fehler: "Fehler", fertig: "" } as Record<string, string>,
    privat: "Eigene Übungen sind privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.",
    kicker: "Lernen",
    lead: "Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. Was du falsch hattest, sammelt dein Fehlerheft.",
    hinweis: (
      <>
        Fang mit <b>Neues Übungsset</b> an: Thema wählen, los. Was du falsch hast, übst du später im Fehlerheft nach.
      </>
    ) as ReactNode,
    neuTitel: "Neues Übungsset",
    neuText: "Thema wählen, Übungsarten, Schwierigkeit – die KI baut dir Aufgaben.",
    maturaTitel: "Matura-Training",
    maturaText: "Aufgaben wie bei der Matura – Mathe, Sprachen, Deutsch, Latein, mündlich.",
    fehlerheftTitel: "Fehlerheft",
    fehlerheftText: (n: number) => (n ? `${n} ${n === 1 ? "Aufgabe" : "Aufgaben"} zum Wiederholen` : "Noch leer – gut so!"),
    probeTitel: "Probeschularbeit",
    probeText: "Mit Uhr, Punkten und Note – aus deinem Stoff oder für eine Prüfung.",
    pmTitel: "Probe-Matura",
    pmText: "Ganze Matura oder kurze Probe auf Zeit – Teil 1 und Teil 2, Note nach dem offiziellen Schlüssel.",
    rechnerTitel: "Notenrechner",
    rechnerText: "Was brauche ich für den Zweier?",
    simTitel: "Simulationen",
    simText: "Wurf, Pendel, Zinseszins … mit Reglern ausprobieren.",
    dranTitel: "Dranbleiben",
    dranText: (prozent: number, serie: number) => `Tagesziel ${prozent} % · Serie ${serie} ${serie === 1 ? "Tag" : "Tage"}`,
    erklaerLabel: "Erklär's mir",
    erklaerTitel: "Erklär's mir",
    erklaerText:
      "Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht und fragt nach. Am Ende sagt sie dir, was gut war und was gefehlt hat. Wer erklären kann, hat's verstanden.",
    erklaerLeer: (faecher: ReactNode): ReactNode => <>Öffne zuerst ein Thema unter {faecher} – dort gibt es den Knopf auch.</>,
    faecher: "Fächer",
    meineSets: "Meine Übungssets",
    keineSets: "Noch keine Übungssets.",
    setBauen: "Übungsset bauen",
  },
  // /uebungen/[id]
  set: {
    titel: "Übungsset",
    zurueck: "← Üben",
    kiHinweis: "Von der KI aus deinem Stoff gebaut – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.",
    und: "und",
    weitere: (n: number) => ` und ${n} weitere`,
    stoffThemen: (themen: string, mehr: string) => `Lese deinen Stoff: ${themen}${mehr}`,
    stoffFach: (fach: string) => `Lese deinen Stoff in ${fach}`,
    stoff: "Lese deinen Stoff",
    zfTitel: "Die KI schreibt deine Zusammenfassung",
    zfSchritte: ["Such das Wichtigste heraus", "Schreibe deine Zusammenfassung"],
    bautTitel: "Die KI baut dein Übungsset",
    fehlerheftSchauen: "Schau in dein Fehlerheft",
    aufgabenFuer: (arten: string, mehr: boolean) => `Wähle Aufgaben für ${arten}${mehr ? " und mehr" : ""}`,
    aufgabenAnzahl: (n: number) => `Wähle ${n} passende Aufgaben`,
    loesungen: "Schreibe Lösungen und Tipps dazu",
    mischen: "Mische von leicht nach schwer",
    ordnen: "Ordne die Aufgaben",
  },
  // SetAnsicht
  ansicht: {
    fertig: "Fertig.",
    wartenHinweis: "Das dauert meist 20–60 Sekunden. Du kannst die Seite offen lassen oder später unter „Üben“ wiederkommen.",
    baut: "Die KI baut dein Übungsset …",
    mehr: "+ Mehr Aufgaben dazu",
    nochmal: "Nochmal versuchen",
    nichtGeklappt: "Das hat nicht geklappt.",
    probeTitel: "Deine Probe-Schularbeit aus dem Fehlerheft",
    probeText: "Neue Aufgaben zu genau den Stellen, an denen du bisher Fehler gemacht hast. Am besten wie echt: Zeit wählen und „Prüfungsmodus starten“.",
    pruefungsmodus: "Prüfungsmodus: keine Lösungen bis zur Abgabe.",
    abgeben: "Abgeben",
    ueben: "Üben",
    zeitLabel: "Zeit für den Prüfungsmodus",
    minuten: (m: number) => `${m} Minuten`,
    starten: "Prüfungsmodus starten",
    info: "Wie bei einer echten Prüfung: mit Uhr, ohne Lösungen zwischendurch. Am Ende siehst du Punkte, Note und was falsch war – das kommt auch ins Fehlerheft.",
    loeschenFrage: "Dieses Übungsset löschen?",
    loeschen: "Löschen",
    note: (note: number, text: string) => `Note ${note} – ${text}`,
    ausgewertet: "Ausgewertet",
    richtig: (richtig: number, gesamt: number, prozent: number) => `${richtig} von ${gesamt} richtig (${prozent} %). Falsches steht jetzt in deinem Fehlerheft.`,
    keineBewertbar: "Keine bewertbaren Aufgaben bearbeitet.",
    wirdAusgewertet: "Wird ausgewertet …",
    neuerVersuch: "Neuer Versuch",
    zumFehlerheft: "Zum Fehlerheft",
    bisher: "Bisherige Prüfungsversuche",
    versuch: (wann: string, richtig: number, gesamt: number, note: number | null) => `${wann}: ${richtig} von ${gesamt}${note ? ` · Note ${note}` : ""}`,
  },
  // /uebungen/neu
  neu: {
    titel: "Neues Übungsset",
    demo: "In der Demo geht das nicht – an eurer Schule schon.",
    brot: "Neues Übungsset",
    ueben: "Üben",
    h1: "Neues ",
    h1Mark: "Übungsset",
    lead: "Die KI baut dir Übungen aus genau dem Stoff, den du gerade lernst.",
    leerTitel: "Lad zuerst Stoff hoch",
    leerText: "Die KI baut Übungen aus deinen Mitschriften oder dem Stoff deiner Klasse. Ein Foto vom Heft reicht schon.",
    hochladen: "Mitschrift hochladen",
    faecherAnsehen: "Fächer ansehen",
  },
  // NeuFormular
  formular: {
    pruefung: "Für eine Prüfung üben (optional)",
    keine: "– keine bestimmte –",
    fach: "Fach",
    themen: "Themen",
    keineThemen: "In diesem Fach gibt es noch keine Themen.",
    arten: "Übungsarten",
    schwierigkeit: "Schwierigkeit",
    schwierigkeitInfo: "„Leicht“: Begriffe und einfache Aufgaben. „Mittel“: typische Übungsaufgaben. „Schwer“: auf dem Niveau der Schularbeit, mit mehreren Schritten. „Gemischt“: von leicht nach schwer – gut zum Wiederholen.",
    anzahl: "Wie viele Aufgaben?",
    etwa: (n: number) => `etwa ${n}`,
    startet: "Wird gestartet …",
    bauen: "Übungsset bauen",
    hinweis: "Die KI braucht meist 20–60 Sekunden. KI-Übungen können Fehler enthalten – wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.",
  },
  // /uebungen/fehlerheft
  fehlerheft: {
    titel: "Fehlerheft",
    privat: "Das Fehlerheft ist privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.",
    ohneFach: "Ohne Fach",
    sonstiges: "Sonstiges",
    ueben: "Üben",
    lead: "Hier landet alles, was du bei Übungen falsch hattest. Übe es nochmal – was du dann richtig hast, ist erledigt.",
    leer: "Nichts offen – falsche Antworten aus Übungen landen automatisch hier.",
    setBauen: "Übungsset bauen",
    filterLabel: "Nach Fach filtern",
    alleFaecher: (n: number) => `Alle Fächer · ${n}`,
    typisch: "Deine typischen Fehler",
    typischText: "Aus den letzten 60 Tagen. Prepped erkennt sie an deinen Antworten (z. B. nur das Vorzeichen falsch, nur der Akzent fehlt).",
    offen: (n: number) => ` · ${n} offen`,
    gezielt: (name: string) => `Gezielt üben: ${name}`,
    probeTitel: "Probe-Schularbeit aus deinen Fehlern",
    probeText: "Die KI baut eine Schularbeit mit neuen Aufgaben, die genau deine Fehler trainieren. Am besten im Prüfungsmodus mit Uhr machen.",
    probeBauen: "Probe-Schularbeit bauen",
    malFalsch: (n: number) => `${n}× falsch`,
    tipps: (n: number) => `💡 ${n} Tipp${n === 1 ? "" : "s"}`,
    deineAntwort: "Deine Antwort: ",
    richtig: "Richtig: ",
    erledigt: (n: number) => `Erledigt (${n})`,
  },
  // FehlerTeile
  fehlerTeile: {
    zumWiederholen: (n: number, fach: string | null) => `${n === 1 ? "1 Aufgabe" : `${n} Aufgaben`} zum Wiederholen${fach ? ` in ${fach}` : ""}`,
    ueben: (fach: string | null) => (fach ? `Nur meine Fehler in ${fach} üben` : "Meine Fehler üben"),
    erledigt: (n: number, gesamt: number) => `${n} von ${gesamt} erledigt`,
    fertig: "Fertig",
    entfernen: "Entfernen",
    fach: "Fach",
    angelegt: "Wird angelegt …",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    uebersicht: {
      titel: "Practice",
      status: { wartet: "being built …", laeuft: "being built …", fehler: "Error", fertig: "" },
      privat: "Your own practice sets are private, even in “View as user” mode.",
      kicker: "Learning",
      lead: "Let the AI build you a practice set from your material, as often as you like, with exam mode. Anything you got wrong is collected in your mistake log.",
      hinweis: (
        <>
          Start with <b>New practice set</b>: pick a topic and go. Anything you get wrong, you can practise again later in your mistake log.
        </>
      ),
      neuTitel: "New practice set",
      neuText: "Pick topics, exercise types and difficulty, and the AI builds tasks for you.",
      maturaTitel: "Matura practice",
      maturaText: "Tasks like in the Matura: maths, languages, German, Latin, oral.",
      fehlerheftTitel: "Mistake log",
      fehlerheftText: (n) => (n ? `${n} ${n === 1 ? "task" : "tasks"} to review` : "Still empty. Nice!"),
      probeTitel: "Practice class test",
      probeText: "With a timer, points and a grade, from your material or for an exam.",
      pmTitel: "Mock Matura",
      pmText: "A full Matura or a short timed trial – Part 1 and Part 2, graded with the official marking scheme.",
      rechnerTitel: "Grade calculator",
      rechnerText: "What do I need for a 2?",
      simTitel: "Simulations",
      simText: "Projectile, pendulum, compound interest … try them with sliders.",
      dranTitel: "Stay on track",
      dranText: (prozent, serie) => `Daily goal ${prozent}% · Streak ${serie} ${serie === 1 ? "day" : "days"}`,
      erklaerLabel: "Explain it to me",
      erklaerTitel: "Explain it to me",
      erklaerText:
        "Turn the tables: you explain a topic, and Mia from your class (the AI) doesn't get it yet and asks questions. At the end she tells you what was good and what was missing. If you can explain it, you've understood it.",
      erklaerLeer: (faecher) => <>First open a topic under {faecher}. You&apos;ll find the button there too.</>,
      faecher: "Subjects",
      meineSets: "My practice sets",
      keineSets: "No practice sets yet.",
      setBauen: "Build a practice set",
    },
    set: {
      titel: "Practice set",
      zurueck: "← Practice",
      kiHinweis: "Built by AI from your material, so it may contain mistakes. If something looks odd, ask the tutor or your teacher.",
      und: "and",
      weitere: (n) => ` and ${n} more`,
      stoffThemen: (themen, mehr) => `Reading your material: ${themen}${mehr}`,
      stoffFach: (fach) => `Reading your material in ${fach}`,
      stoff: "Reading your material",
      zfTitel: "The AI is writing your summary",
      zfSchritte: ["Picking out the key points", "Writing your summary"],
      bautTitel: "The AI is building your practice set",
      fehlerheftSchauen: "Looking at your mistake log",
      aufgabenFuer: (arten, mehr) => `Choosing tasks for ${arten}${mehr ? " and more" : ""}`,
      aufgabenAnzahl: (n) => `Choosing ${n} suitable tasks`,
      loesungen: "Writing solutions and hints",
      mischen: "Mixing from easy to hard",
      ordnen: "Putting the tasks in order",
    },
    ansicht: {
      fertig: "Done.",
      wartenHinweis: "This usually takes 20–60 seconds. You can leave the page open or come back later under “Practice”.",
      baut: "The AI is building your practice set …",
      mehr: "+ Add more tasks",
      nochmal: "Try again",
      nichtGeklappt: "That didn't work.",
      probeTitel: "Your practice class test from your mistake log",
      probeText: "New tasks on exactly the things you've got wrong so far. Best done like the real thing: choose a time and press “Start exam mode”.",
      pruefungsmodus: "Exam mode: no solutions until you submit.",
      abgeben: "Submit",
      ueben: "Practice",
      zeitLabel: "Time for exam mode",
      minuten: (m) => `${m} minutes`,
      starten: "Start exam mode",
      info: "Like a real exam: with a timer and no solutions along the way. At the end you see your points, grade and what was wrong. That also goes into your mistake log.",
      loeschenFrage: "Delete this practice set?",
      loeschen: "Delete",
      note: (note, text) => `Grade ${note} (${text})`,
      ausgewertet: "Marked",
      richtig: (richtig, gesamt, prozent) => `${richtig} of ${gesamt} correct (${prozent}%). Anything wrong is now in your mistake log.`,
      keineBewertbar: "You didn't do any tasks that can be marked.",
      wirdAusgewertet: "Marking …",
      neuerVersuch: "New attempt",
      zumFehlerheft: "Go to mistake log",
      bisher: "Previous exam attempts",
      versuch: (wann, richtig, gesamt, note) => `${wann}: ${richtig} of ${gesamt}${note ? ` · Grade ${note}` : ""}`,
    },
    neu: {
      titel: "New practice set",
      demo: "This doesn't work in the demo, but it does at your school.",
      brot: "New practice set",
      ueben: "Practice",
      h1: "New ",
      h1Mark: "practice set",
      lead: "The AI builds exercises from exactly the material you're learning right now.",
      leerTitel: "Upload some material first",
      leerText: "The AI builds exercises from your notes or your class's material. A photo of your exercise book is enough.",
      hochladen: "Upload notes",
      faecherAnsehen: "View subjects",
    },
    formular: {
      pruefung: "Practise for an exam (optional)",
      keine: "– none in particular –",
      fach: "Subject",
      themen: "Topics",
      keineThemen: "There are no topics in this subject yet.",
      arten: "Exercise types",
      schwierigkeit: "Difficulty",
      schwierigkeitInfo: "“Easy”: terms and simple tasks. “Medium”: typical practice tasks. “Hard”: class test level, with several steps. “Mixed”: from easy to hard, good for revision.",
      anzahl: "How many tasks?",
      etwa: (n) => `about ${n}`,
      startet: "Starting …",
      bauen: "Build practice set",
      hinweis: "The AI usually needs 20–60 seconds. AI exercises may contain mistakes. If something looks odd, ask the tutor or your teacher.",
    },
    fehlerheft: {
      titel: "Mistake log",
      privat: "Your mistake log is private, even in “View as user” mode.",
      ohneFach: "No subject",
      sonstiges: "Other",
      ueben: "Practice",
      lead: "Everything you got wrong in exercises ends up here. Practise it again: once you get it right, it's done.",
      leer: "Nothing to do. Wrong answers from exercises land here automatically.",
      setBauen: "Build a practice set",
      filterLabel: "Filter by subject",
      alleFaecher: (n) => `All subjects · ${n}`,
      typisch: "Your typical mistakes",
      typischText: "From the last 60 days. Prepped spots them in your answers (e.g. only the sign was wrong, only the accent was missing).",
      offen: (n) => ` · ${n} open`,
      gezielt: (name) => `Practise this: ${name}`,
      probeTitel: "Practice class test from your mistakes",
      probeText: "The AI builds a class test with new tasks that train exactly your mistakes. Best done in exam mode with a timer.",
      probeBauen: "Build practice class test",
      malFalsch: (n) => `${n}× wrong`,
      tipps: (n) => `💡 ${n} hint${n === 1 ? "" : "s"}`,
      deineAntwort: "Your answer: ",
      richtig: "Correct: ",
      erledigt: (n) => `Done (${n})`,
    },
    fehlerTeile: {
      zumWiederholen: (n, fach) => `${n === 1 ? "1 task" : `${n} tasks`} to review${fach ? ` in ${fach}` : ""}`,
      ueben: (fach) => (fach ? `Practise only my mistakes in ${fach}` : "Practise my mistakes"),
      erledigt: (n, gesamt) => `${n} of ${gesamt} done`,
      fertig: "Done",
      entfernen: "Remove",
      fach: "Subject",
      angelegt: "Creating …",
    },
  },
};
