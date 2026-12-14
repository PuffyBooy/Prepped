/**
 * Sprachdatei (lib/sprache.ts) für „Dranbleiben“ auf „Heute“:
 *   zeit   – Schalter „zeit_plan“: „Wie viel Zeit hast du heute?“ und „Dein Plan für N Minuten“ (app/ZeitPlan.tsx)
 *   bereit – Schalter „bereit_tests“: „Bereit für die Tests“ (app/HeuteDranKarten.tsx)
 *   woche  – Schalter „wochenziel“: „Wochenziel“ (app/HeuteDranKarten.tsx, Konto → Darstellung)
 * Ruhig und sachlich: kein Druck, keine Schuldgefühle, keine Emojis.
 */
import type { Sprachdatei } from "@/lib/sprache";
import type { SchrittArt, Tun } from "@/lib/zeit-plan";

const de = {
  zeit: {
    frage: "Wie viel Zeit hast du heute?",
    wahlLabel: "Zeit für heute",
    min: (n: number) => `${n} Min`,
    titel: (n: number) => `Dein Plan für ${n} Minuten`,
    erledigt: (n: number, von: number) => `${n} von ${von} erledigt`,
    fertig: "Alles erledigt – stark. Mehr muss heute nicht sein.",
    fuss: "Lesen, Üben und Wiederholen wechseln sich ab. Jeder Schritt ist in ein paar Minuten machbar.",
    los: "Los",
    abhaken: (titel: string) => `${titel} erledigt`,
    gemischt: "Gemischt",
    kopf: {
      fehler: (n: number) => (n === 1 ? "1 Frage" : `${n} Fragen`),
      vokabeln: "Vokabeln",
      wiederholen: "Wiederholen",
      lesen: "Lernseite",
      quiz: "Abschluss",
    } satisfies Record<SchrittArt, unknown>,
    unter: {
      fehler: (titel: string) => (titel ? `dein letzter Fehler (${titel})` : "dein letzter Fehler"),
      vokabeln: (n: number) => `${n} ${n === 1 ? "Karte" : "Karten"}, fällig heute`,
      wiederholen: (titel: string, karten: boolean) => (karten ? `Lernkarten: ${titel}` : `nochmal: ${titel}`),
      lesen: (titel: string, neu: boolean) => `${titel}${neu ? " (neu)" : ""}`,
      quiz: (titel: string) => `${titel} – zum Festigen`,
    },
    tun: { ueben: "Üben", wiederholen: "Wiederholen", lesen: "Lesen" } satisfies Record<Tun, string>,
  },
  bereit: {
    titel: "Bereit für die Tests",
    keineThemen: "Themen fehlen",
    info: "Mittel aus deinen Themen: angeschaut, geübt, erklärt. Offene Fehler ziehen ab.",
    zeile: (fach: string, datum: string) => `${fach} · ${datum}`,
    prozent: (n: number) => `${n} %`,
  },
  woche: {
    titel: "Wochenziel",
    tage: (n: number, ziel: number) => `${n} von ${ziel} Lerntagen`,
    frei: "1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.",
    eingesetzt: (noch: number) => `Ausweichtag eingeplant – noch ${noch === 1 ? "1 Lerntag" : `${noch} Lerntage`}, dann passt die Woche.`,
    erreicht: "Wochenziel erreicht.",
    erreichtJoker: "Wochenziel erreicht – mit Ausweichtag.",
    knapp: "Jeder Lerntag zählt trotzdem. Am Montag beginnt eine neue Woche.",
    joker: "Ausweichtag",
    wochentage: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    gelernt: "gelernt",
    aendern: "Ziel ändern",
    // Konto → Darstellung
    konto: "Wochenziel",
    kontoText: "Wie viele Tage pro Woche willst du lernen? Ein Ausweichtag ist immer dabei – es zählt die Woche, nicht jeder Tag.",
    kontoWahl: (n: number) => `${n} Tage`,
  },
};

export const HEUTE_DRAN: Sprachdatei<typeof de> = {
  de,
  en: {
    zeit: {
      frage: "How much time do you have today?",
      wahlLabel: "Time for today",
      min: (n) => `${n} min`,
      titel: (n) => `Your plan for ${n} minutes`,
      erledigt: (n, von) => `${n} of ${von} done`,
      fertig: "All done – well done. That's enough for today.",
      fuss: "Reading, practising and reviewing take turns. Every step takes just a few minutes.",
      los: "Go",
      abhaken: (titel) => `${titel} done`,
      gemischt: "Mixed",
      kopf: {
        fehler: (n: number) => (n === 1 ? "1 question" : `${n} questions`),
        vokabeln: "Vocabulary",
        wiederholen: "Review",
        lesen: "Study page",
        quiz: "Wrap-up",
      },
      unter: {
        fehler: (titel) => (titel ? `your last mistake (${titel})` : "your last mistake"),
        vokabeln: (n) => `${n} ${n === 1 ? "card" : "cards"} due today`,
        wiederholen: (titel, karten) => (karten ? `Flashcards: ${titel}` : `again: ${titel}`),
        lesen: (titel, neu) => `${titel}${neu ? " (new)" : ""}`,
        quiz: (titel) => `${titel} – to consolidate`,
      },
      tun: { ueben: "Practise", wiederholen: "Review", lesen: "Read" },
    },
    bereit: {
      titel: "Ready for the tests",
      keineThemen: "No topics yet",
      info: "Average of your topics: viewed, practised, explained. Open mistakes count against it.",
      zeile: (fach, datum) => `${fach} · ${datum}`,
      prozent: (n) => `${n} %`,
    },
    woche: {
      titel: "Weekly goal",
      tage: (n, ziel) => `${n} of ${ziel} study days`,
      frei: "1 spare day left. The week counts, not every single day.",
      eingesetzt: (noch) => `Spare day planned in – ${noch === 1 ? "1 more study day" : `${noch} more study days`} and the week is done.`,
      erreicht: "Weekly goal reached.",
      erreichtJoker: "Weekly goal reached – with your spare day.",
      knapp: "Every study day still counts. A new week starts on Monday.",
      joker: "Spare day",
      wochentage: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
      gelernt: "studied",
      aendern: "Change goal",
      konto: "Weekly goal",
      kontoText: "How many days a week do you want to study? One spare day is always included – the week counts, not every day.",
      kontoWahl: (n) => `${n} days`,
    },
  },
};
