/**
 * Sprachdatei (lib/sprache.ts) für „Heute“ – Ausbau interaktives Lernen:
 *   gestern  – Schalter „heute_gestern“: Zeile mit Bezug aufs letzte Lernen (lib/heute-gestern.ts)
 *   revanche – Schalter „fehler_revanche“: Kurz-Revanche, ein fälliger Fehler zum direkt Lösen (app/HeuteInteraktiv.tsx)
 *   plan     – Schalter „plan_anpassen“: Hinweis, wenn der Lernplan ausgelassene Tage verteilt hat (Heute und Dranbleiben)
 * Kein Satz macht Schuldgefühle: keine Zahl ausgelassener Tage, schlechte Ergebnisse ohne Zahlen.
 */
import type { Sprachdatei } from "@/lib/sprache";

/** Cookie: an diesem Tag (JJJJ-MM-TT) ist die Kurz-Revanche weggeklickt (hier, nicht im Client-Modul: der Server liest es) */
export const REVANCHE_WEG_COOKIE = "revanche_weg";

const offenDe = (n: number) => (n === 1 ? "die eine offene" : `die ${n} offenen`);
const gross = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const de = {
  gestern: {
    /** wann – ohne Pause (0–2 Tage her) */
    wann: (abstand: number): string => (abstand <= 0 ? "Heute" : abstand === 1 ? "Gestern" : "Vorgestern"),
    /** wann – nach einer Pause (3+ Tage): Wochentag in der letzten Woche, sonst Datum */
    zuletzt: (tag: string) => `Zuletzt am ${tag}`,
    wochentage: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
    pauseGruss: ["Schön, dass du wieder da bist", "Willkommen zurück"],
    minuten: (n: number) => (n === 1 ? "etwa 1 Minute" : `etwa ${n} Minuten`),
    /** Ergebnis ≥ 50 %, noch Fehler offen */
    ergebnisOffen: [
      (w: string, titel: string, r: number, g: number, offen: number, min: string) => `${w}: ${titel} ${r} von ${g}. ${gross(offenDe(offen))} ${offen === 1 ? "dauert" : "dauern"} ${min}.`,
      (w: string, titel: string, r: number, g: number, offen: number, min: string) => `${w}: ${r} von ${g} bei ${titel}. Für ${offenDe(offen)} reichen ${min}.`,
      (w: string, titel: string, r: number, g: number, offen: number, min: string) => `${w}: ${titel}, ${r} von ${g}. Noch ${offen} offen – das sind ${min}.`,
    ],
    /** ohne Ergebnis-Zahl (unter 50 % oder Übung ohne Auswertung), noch Fehler offen */
    ohneZahlOffen: [
      (w: string, titel: string, offen: number, min: string) => `${w} hast du ${titel} geübt. ${offen === 1 ? "Eine Aufgabe bekommt" : `${offen} Aufgaben bekommen`} eine zweite Chance – ${min}.`,
      (w: string, titel: string, offen: number, min: string) => `${w} warst du bei ${titel} dran. ${gross(offenDe(offen))} schaffst du in ${min}.`,
    ],
    /** Ergebnis ≥ 50 %, nichts mehr offen */
    ergebnisFertig: [
      (w: string, titel: string, r: number, g: number) => `${w}: ${titel} ${r} von ${g}. Stark – Lust auf ein neues Set?`,
      (w: string, titel: string, r: number, g: number) => `${w}: ${r} von ${g} bei ${titel}. Weiter so – heute vielleicht das nächste Thema?`,
    ],
    ohneZahlFertig: (w: string, titel: string) => `${w} hast du ${titel} geübt. Heute gleich weitermachen?`,
    seite: [
      (w: string, bereich: string, thema: string) => `${w} warst du bei „${bereich}“ (${thema}). Weiter geht's genau dort.`,
      (w: string, bereich: string, thema: string) => `${w}: „${bereich}“ in ${thema}. Ein Klick, und du bist wieder drin.`,
    ],
    plan: (punkt: string, mehr: number) => `Heute im Lernplan: ${punkt}${mehr > 0 ? ` und ${mehr} mehr` : ""}.`,
    knopfOffen: (n: number) => (n === 1 ? "Die offene üben" : `Die ${n} offenen üben`),
    knopfNeu: "Neues Set",
    knopfSet: "Zum Set",
    knopfWeiter: "Weiterlesen",
    knopfPlan: "Loslegen",
  },
  revanche: {
    titel: "Kurz-Revanche",
    unter: "Eine Aufgabe aus deinem Fehlerheft – dauert etwa eine Minute.",
    neueZahlen: "Mit neuen Zahlen.",
    richtig: "Richtig! Revanche geglückt.",
    weiter: (stufe: number, max: number, tage: number | null) => `Stufe ${stufe}/${max}${tage ? ` · ${tage === 1 ? "kommt morgen wieder" : `kommt in ${tage} Tagen wieder`}` : ""}.`,
    gelernt: "Gelernt! Dieser Fehler ist erledigt.",
    falsch: "Noch nicht – kein Problem. Morgen bekommst du eine neue Chance.",
    spaeter: "Später",
    wegLabel: "Kurz-Revanche für heute ausblenden",
    training: (n: number) => (n === 1 ? "1 Fehler im Training" : `Alle ${n} im Training`),
    fehlerheft: "Zum Fehlerheft",
    stufe: (s: number, max: number) => `Stufe ${s}/${max}`,
  },
  plan: {
    titel: "Lernplan angepasst",
    verteilt: (tage: string) => `Kein Stress, ich hab's auf ${tage} verteilt.`,
    unter: (n: number, pruefung: string) => `${n === 1 ? "Ein Thema" : `${n} Themen`} von ausgelassenen Tagen · ${pruefung}`,
    eng: (tage: string) => `Es wird knapp: Ich hab die offenen Themen auf ${tage} gelegt – an manchen Tagen sind es jetzt 2 Themen. Mein Vorschlag: zuerst die schwierigeren, die anderen kurz überfliegen.`,
    nurWiederholung: (tag: string) => `Bis zur Prüfung bleibt nur noch ${tag}: Ich hab die offenen Themen dorthin gelegt. Mein Vorschlag: 2 Themen gründlich, den Rest kurz überfliegen.`,
    rueckgaengig: "Rückgängig",
    passt: "Passt",
    zumPlan: "Zum Lernplan",
    zurueckOk: "Wieder wie vorher.",
    verschoben: (tage: string) => `verschoben auf ${tage}`,
    dazu: "neu dazu",
    liste: { wochentag: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], heute: "heute", morgen: "morgen", und: "und", bis: "bis" },
  },
};

const offenEn = (n: number) => (n === 1 ? "the open one" : `the ${n} open ones`);

export const HEUTE_INTERAKTIV: Sprachdatei<typeof de> = {
  de,
  en: {
    gestern: {
      wann: (abstand) => (abstand <= 0 ? "Today" : abstand === 1 ? "Yesterday" : "The day before yesterday"),
      zuletzt: (tag) => `Last time on ${tag}`,
      wochentage: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      pauseGruss: ["Good to see you again", "Welcome back"],
      minuten: (n) => (n === 1 ? "about 1 minute" : `about ${n} minutes`),
      ergebnisOffen: [
        (w, titel, r, g, offen, min) => `${w}: ${titel} ${r} of ${g}. ${gross(offenEn(offen))} ${offen === 1 ? "takes" : "take"} ${min}.`,
        (w, titel, r, g, offen, min) => `${w}: ${r} of ${g} in ${titel}. ${gross(offenEn(offen))} only ${offen === 1 ? "needs" : "need"} ${min}.`,
        (w, titel, r, g, offen, min) => `${w}: ${titel}, ${r} of ${g}. ${offen} still open, that's ${min}.`,
      ],
      ohneZahlOffen: [
        (w, titel, offen, min) => `${w} you practised ${titel}. ${offen === 1 ? "One task gets" : `${offen} tasks get`} a second chance: ${min}.`,
        (w, titel, offen, min) => `${w} you worked on ${titel}. You can do ${offenEn(offen)} in ${min}.`,
      ],
      ergebnisFertig: [
        (w, titel, r, g) => `${w}: ${titel} ${r} of ${g}. Great! Fancy a new set?`,
        (w, titel, r, g) => `${w}: ${r} of ${g} in ${titel}. Keep it up. Maybe the next topic today?`,
      ],
      ohneZahlFertig: (w, titel) => `${w} you practised ${titel}. Carry on today?`,
      seite: [
        (w, bereich, thema) => `${w} you were at “${bereich}” (${thema}). Pick up right there.`,
        (w, bereich, thema) => `${w}: “${bereich}” in ${thema}. One click and you're back in.`,
      ],
      plan: (punkt, mehr) => `Today in your study plan: ${punkt}${mehr > 0 ? ` and ${mehr} more` : ""}.`,
      knopfOffen: (n) => (n === 1 ? "Practise the open one" : `Practise the ${n} open ones`),
      knopfNeu: "New set",
      knopfSet: "Go to set",
      knopfWeiter: "Continue reading",
      knopfPlan: "Get started",
    },
    revanche: {
      titel: "Quick rematch",
      unter: "One task from your mistake log. Takes about a minute.",
      neueZahlen: "With new numbers.",
      richtig: "Correct! Rematch won.",
      weiter: (stufe, max, tage) => `Level ${stufe}/${max}${tage ? ` · ${tage === 1 ? "back tomorrow" : `back in ${tage} days`}` : ""}.`,
      gelernt: "Learned! This mistake is done.",
      falsch: "Not yet, no problem. You'll get a new chance tomorrow.",
      spaeter: "Later",
      wegLabel: "Hide the quick rematch for today",
      training: (n) => (n === 1 ? "1 mistake in training" : `All ${n} in training`),
      fehlerheft: "Mistake log",
      stufe: (s, max) => `Level ${s}/${max}`,
    },
    plan: {
      titel: "Study plan adjusted",
      verteilt: (tage) => `No stress, I've spread it over ${tage}.`,
      unter: (n, pruefung) => `${n === 1 ? "One topic" : `${n} topics`} from skipped days · ${pruefung}`,
      eng: (tage) => `It's getting tight: I've put the open topics on ${tage}, so some days now have 2 topics. My suggestion: do the harder ones first and skim the others.`,
      nurWiederholung: (tag) => `Only ${tag} is left before the exam: I've put the open topics there. My suggestion: 2 topics properly, skim the rest.`,
      rueckgaengig: "Undo",
      passt: "OK",
      zumPlan: "Go to study plan",
      zurueckOk: "Back to how it was.",
      verschoben: (tage) => `moved to ${tage}`,
      dazu: "added",
      liste: { wochentag: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], heute: "today", morgen: "tomorrow", und: "and", bis: "to" },
    },
  },
};
