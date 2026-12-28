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
    privat: "Eigene Übungen sind privat, auch beim „Als Nutzer ansehen“ nicht sichtbar.",
    kicker: "Lernen",
    hinweis: (
      <>
        Fang mit <b>Neues Übungsset</b> an und wähl ein Thema. Was du falsch hast, übst du später im Fehlerheft nach.
      </>
    ) as ReactNode,
    neuTitel: "Neues Übungsset",
    neuText: "Die KI baut Aufgaben aus deinem Stoff.",
    maturaTitel: "Matura-Training",
    maturaText: "Matura-Aufgaben für Mathe, Deutsch, Sprachen und Latein.",
    fehlerheftTitel: "Fehlerheft",
    fehlerheftText: (n: number) => (n ? `${n} ${n === 1 ? "Aufgabe" : "Aufgaben"} zum Wiederholen` : "Noch leer"),
    probeTitel: "Probeschularbeit",
    probeText: "Mit Uhr, Punkten und Note.",
    pmTitel: "Probe-Matura",
    pmText: "Ganze Matura oder kurze Probe auf Zeit.",
    rechnerTitel: "Notenrechner",
    rechnerText: "Was brauche ich für den Zweier?",
    simTitel: "Simulationen",
    simText: "Wurf, Pendel, Zinseszins … mit Reglern ausprobieren.",
    genetikTitel: "Genetik zum Üben",
    genetikText: "Erbsen kreuzen und Gene mutieren – und sofort sehen, was passiert.",
    dranTitel: "Dranbleiben",
    dranText: (prozent: number, serie: number) => `Tagesziel ${prozent} % · Serie ${serie} ${serie === 1 ? "Tag" : "Tage"}`,
    erklaerLabel: "Erklär's mir",
    erklaerTitel: "Erklär's mir",
    erklaerText:
      "Du erklärst ein Thema, die KI fragt nach und sagt dir, was gefehlt hat.",
    erklaerLeer: (faecher: ReactNode): ReactNode => <>Öffne zuerst ein Thema unter {faecher}.</>,
    faecher: "Fächer",
    meineSets: "Meine Übungssets",
    keineSets: "Noch keine Übungssets.",
    setBauen: "Übungsset bauen",
  },
  // /uebungen/[id]
  set: {
    titel: "Übungsset",
    zurueck: "← Üben",
    kiHinweis: "Von der KI aus deinem Stoff gebaut. Kann Fehler enthalten.",
    und: "und",
    weitere: (n: number) => ` und ${n} weitere`,
    stoffThemen: (themen: string, mehr: string) => `Liest deinen Stoff: ${themen}${mehr}`,
    stoffFach: (fach: string) => `Liest deinen Stoff in ${fach}`,
    stoff: "Liest deinen Stoff",
    zfTitel: "Die KI schreibt deine Zusammenfassung",
    zfSchritte: ["Sucht das Wichtigste heraus", "Schreibt deine Zusammenfassung"],
    bautTitel: "Die KI baut dein Übungsset",
    fehlerheftSchauen: "Schaut in dein Fehlerheft",
    aufgabenFuer: (arten: string, mehr: boolean) => `Wählt Aufgaben für ${arten}${mehr ? " und mehr" : ""}`,
    aufgabenAnzahl: (n: number) => `Wählt ${n} passende Aufgaben`,
    loesungen: "Schreibt Lösungen und Tipps dazu",
    mischen: "Mischt von leicht nach schwer",
    ordnen: "Ordnet die Aufgaben",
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
    probeText: "Neue Aufgaben zu deinen bisherigen Fehlern.",
    pruefungsmodus: "Prüfungsmodus: keine Lösungen bis zur Abgabe.",
    abgeben: "Abgeben",
    ueben: "Üben",
    zeitLabel: "Zeit für den Prüfungsmodus",
    minuten: (m: number) => `${m} Minuten`,
    starten: "Prüfungsmodus starten",
    info: "Wie bei einer echten Prüfung: mit Uhr, ohne Lösungen zwischendurch. Am Ende siehst du Punkte, Note und was falsch war. Das kommt auch ins Fehlerheft.",
    loeschenFrage: "Dieses Übungsset löschen?",
    loeschen: "Löschen",
    note: (note: number, text: string) => `Note ${note} (${text})`,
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
    demo: "Das geht nur im eigenen Konto, nicht in der Demo.",
    brot: "Neues Übungsset",
    ueben: "Üben",
    h1: "Neues ",
    h1Mark: "Übungsset",
    lead: "Aus deinem Stoff, so oft du willst.",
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
    schwierigkeitInfo: "„Leicht“: Begriffe und einfache Aufgaben. „Mittel“: typische Übungsaufgaben. „Schwer“: auf dem Niveau der Schularbeit, mit mehreren Schritten. „Gemischt“: von leicht nach schwer, gut zum Wiederholen.",
    anzahl: "Wie viele Aufgaben?",
    mehrOptionen: "Übungsarten, Schwierigkeit, Anzahl",
    etwa: (n: number) => `etwa ${n}`,
    startet: "Wird gestartet …",
    bauen: "Übungsset bauen",
    hinweis: "Dauert meist 20–60 Sekunden. KI-Übungen können Fehler enthalten.",
  },
  // /uebungen/fehlerheft
  fehlerheft: {
    titel: "Fehlerheft",
    privat: "Das Fehlerheft ist privat, auch beim „Als Nutzer ansehen“ nicht sichtbar.",
    ohneFach: "Ohne Fach",
    sonstiges: "Sonstiges",
    ueben: "Üben",
    lead: "Deine falschen Antworten landen hier. Was du beim Üben dann richtig hast, ist erledigt.",
    leer: "Nichts offen.",
    setBauen: "Übungsset bauen",
    filterLabel: "Nach Fach filtern",
    alleFaecher: (n: number) => `Alle Fächer · ${n}`,
    typisch: "Deine typischen Fehler",
    typischText: "Aus den letzten 60 Tagen. Prepped erkennt sie an deinen Antworten (z. B. nur das Vorzeichen falsch, nur der Akzent fehlt).",
    offen: (n: number) => ` · ${n} offen`,
    gezielt: (name: string) => `Gezielt üben: ${name}`,
    probeTitel: "Probe-Schularbeit aus deinen Fehlern",
    probeText: "Neue Aufgaben zu deinen Fehlern, am besten mit Uhr.",
    probeBauen: "Probe-Schularbeit bauen",
    malFalsch: (n: number) => `${n}× falsch`,
    tipps: (n: number) => `${n} Tipp${n === 1 ? "" : "s"}`,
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
      hinweis: (
        <>
          Start with <b>New practice set</b> and pick a topic. Anything you get wrong, you can practise again later in your mistake log.
        </>
      ),
      neuTitel: "New practice set",
      neuText: "The AI builds tasks from your material.",
      maturaTitel: "Matura practice",
      maturaText: "Matura tasks for maths, German, languages and Latin.",
      fehlerheftTitel: "Mistake log",
      fehlerheftText: (n) => (n ? `${n} ${n === 1 ? "task" : "tasks"} to review` : "Still empty"),
      probeTitel: "Practice class test",
      probeText: "With a timer, points and a grade.",
      pmTitel: "Mock Matura",
      pmText: "A full Matura or a short timed trial.",
      rechnerTitel: "Grade calculator",
      rechnerText: "What do I need for a 2?",
      simTitel: "Simulations",
      simText: "Projectile, pendulum, compound interest … try them with sliders.",
      genetikTitel: "Genetics practice",
      genetikText: "Cross peas and mutate genes – and see right away what happens.",
      dranTitel: "Stay on track",
      dranText: (prozent, serie) => `Daily goal ${prozent}% · Streak ${serie} ${serie === 1 ? "day" : "days"}`,
      erklaerLabel: "Explain it to me",
      erklaerTitel: "Explain it to me",
      erklaerText:
        "You explain a topic, the AI asks questions and tells you what was missing.",
      erklaerLeer: (faecher) => <>First open a topic under {faecher}.</>,
      faecher: "Subjects",
      meineSets: "My practice sets",
      keineSets: "No practice sets yet.",
      setBauen: "Build a practice set",
    },
    set: {
      titel: "Practice set",
      zurueck: "← Practice",
      kiHinweis: "Built by AI from your material. May contain mistakes.",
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
      probeText: "New tasks on your mistakes so far.",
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
      demo: "This only works in your own account, not in the demo.",
      brot: "New practice set",
      ueben: "Practice",
      h1: "New ",
      h1Mark: "practice set",
      lead: "From your material, as often as you like.",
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
      mehrOptionen: "Exercise types, difficulty, number",
      etwa: (n) => `about ${n}`,
      startet: "Starting …",
      bauen: "Build practice set",
      hinweis: "Usually takes 20–60 seconds. AI exercises may contain mistakes.",
    },
    fehlerheft: {
      titel: "Mistake log",
      privat: "Your mistake log is private, even in “View as user” mode.",
      ohneFach: "No subject",
      sonstiges: "Other",
      ueben: "Practice",
      lead: "Your wrong answers end up here. Once you get one right while practising, it's done.",
      leer: "Nothing to do.",
      setBauen: "Build a practice set",
      filterLabel: "Filter by subject",
      alleFaecher: (n) => `All subjects · ${n}`,
      typisch: "Your typical mistakes",
      typischText: "From the last 60 days. Prepped spots them in your answers (e.g. only the sign was wrong, only the accent was missing).",
      offen: (n) => ` · ${n} open`,
      gezielt: (name) => `Practise this: ${name}`,
      probeTitel: "Practice class test from your mistakes",
      probeText: "New tasks on your mistakes, best done with a timer.",
      probeBauen: "Build practice class test",
      malFalsch: (n) => `${n}× wrong`,
      tipps: (n) => `${n} hint${n === 1 ? "" : "s"}`,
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
