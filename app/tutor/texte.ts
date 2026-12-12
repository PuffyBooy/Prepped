/** Sprachdatei (lib/sprache.ts) für die Tutor-Seite (/tutor): Liste links, Fach-Wahl, Beispielfragen. */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  heute: "Heute",
  gestern: "Gestern",
  dieseWoche: "Diese Woche",
  aelter: "Älter",
  privat: "Tutor-Gespräche sind privat – beim „Als Nutzer ansehen“ gibt es keinen Tutor.",
  gespraeche: "Gespräche",
  neuesGespraech: "+ Neues Gespräch",
  alleFaecher: "Alle Fächer",
  vonLernseiten: "Gespräche von Lernseiten →",
  worum: "Worum geht's?",
  nochKeine: "Noch keine Gespräche",
  fragLos: "Frag einfach los, zum Beispiel:",
  /** Beispielfragen (gehen so an den Tutor; er antwortet in der Sprache der Frage) */
  beispiele: ["Erklär mir Genetik einfach", "Stell mir 5 Fragen zu Brüchen", "Wie lerne ich für die Schularbeit?"],
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    heute: "Today",
    gestern: "Yesterday",
    dieseWoche: "This week",
    aelter: "Older",
    privat: "Tutor chats are private, so there's no tutor when viewing as a user.",
    gespraeche: "Chats",
    neuesGespraech: "+ New chat",
    alleFaecher: "All subjects",
    vonLernseiten: "Chats from study pages →",
    worum: "What's it about?",
    nochKeine: "No chats yet",
    fragLos: "Just ask, for example:",
    beispiele: ["Explain genetics to me simply", "Ask me 5 questions about fractions", "How do I study for my class test?"],
  },
};
