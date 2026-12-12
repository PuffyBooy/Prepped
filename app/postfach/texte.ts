/** Sprachdatei (lib/sprache.ts) für das Postfach (Schüler:innen und Lehrkräfte; Einträge aus lib/postfach.ts über lib/texte/meldungen) */
import type { PostfachArt } from "@/lib/postfach";
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: "Postfach",
  titel: "Postfach",
  lead: "Mitteilungen, Antworten und Fristen an einem Ort.",
  leadLehrkraft: "Fragen, Wünsche und Einreichungen aus deinen Kursen.",
  filter: "Filter",
  alles: "Alles",
  baldFaellig: "Bald fällig",
  heute: "Heute",
  dieseWoche: "Diese Woche",
  aelter: "Älter",
  leer: "Nichts Neues. Alles erledigt.",
  zuHeute: "Zu Heute",
  neu: "neu",
  bis: (datum: string) => `bis ${datum}`,
  /** Namen der Filter (lib/postfach.ts POSTFACH_ARTEN); null = Namen aus lib/ */
  arten: null as Record<PostfachArt, string> | null,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: "Inbox",
    titel: "Inbox",
    lead: "Announcements, replies and deadlines in one place.",
    leadLehrkraft: "Questions, requests and submissions from your courses.",
    filter: "Filter",
    alles: "All",
    baldFaellig: "Due soon",
    heute: "Today",
    dieseWoche: "This week",
    aelter: "Older",
    leer: "Nothing new. You're all caught up.",
    zuHeute: "Go to Today",
    neu: "new",
    bis: (datum) => `due ${datum}`,
    arten: {
      mitteilung: "Announcements",
      antwort: "Replies",
      frist: "Deadlines",
      stoff: "Topics",
      frage: "Questions",
      wunsch: "Requests",
      einreichung: "Submissions",
      vorschlag: "Suggestions",
      einladung: "Invites",
    },
  },
};
