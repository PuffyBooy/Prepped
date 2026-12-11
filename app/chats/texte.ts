/** Sprachdatei (lib/sprache.ts) für „Meine Tutor-Chats“ (/chats) und ein Gespräch zum Nachlesen (/chats/[id]). */
import type { Sprache, Sprachdatei } from "@/lib/sprache";
import { datumMitZeit, ZEITZONE } from "@/lib/zeit";

const de = {
  metaTitel: "Meine Tutor-Chats",
  metaChat: "Tutor-Chat",
  privat: "Tutor-Chats sind privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.",
  kicker: "Konto",
  titelVor: "Meine ",
  titelMark: "Tutor-Chats",
  lead: (tage: number) => `Nur du siehst sie. Nach ${tage} Tagen ohne neue Nachricht werden sie gelöscht.`,
  ganzerStoff: "Tutor · ganzer Stoff",
  alleFaecher: "alle Fächer",
  leerTitel: "Noch keine Chats",
  leerText: "Frag den Tutor, wenn du hängst – zum ganzen Stoff oder direkt auf einer Lernseite. Deine Gespräche landen dann hier.",
  tutorFragen: "Tutor fragen",
  zuFaechern: "Zu den Fächern",
  nachrichten: (n: number) => `${n} ${n === 1 ? "Nachricht" : "Nachrichten"}`,
  weiterchatten: "Weiterchatten",
  mehrZu: (titel: string) => `Mehr zu „${titel}“`,
  zurueck: "← Meine Tutor-Chats",
  mitFoto: "📷 mit Foto (nicht gespeichert) · ",
  alleLoeschenFrage: "Wirklich ALLE deine Tutor-Chats löschen?",
  loeschenFrage: "Dieses Gespräch löschen?",
  alleLoeschen: "Alle löschen",
  loeschen: "Löschen",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "My tutor chats",
    metaChat: "Tutor chat",
    privat: "Tutor chats are private and not visible when viewing as a user.",
    kicker: "Account",
    titelVor: "My ",
    titelMark: "tutor chats",
    lead: (tage) => `Only you can see them. They are deleted after ${tage} days without a new message.`,
    ganzerStoff: "Tutor · all your material",
    alleFaecher: "all subjects",
    leerTitel: "No chats yet",
    leerText: "Ask the tutor when you're stuck, about all your material or right on a study page. Your chats will then show up here.",
    tutorFragen: "Ask the tutor",
    zuFaechern: "Go to subjects",
    nachrichten: (n) => (n === 1 ? "1 message" : `${n} messages`),
    weiterchatten: "Continue chat",
    mehrZu: (titel) => `More for “${titel}”`,
    zurueck: "← My tutor chats",
    mitFoto: "📷 with photo (not saved) · ",
    alleLoeschenFrage: "Really delete ALL your tutor chats?",
    loeschenFrage: "Delete this chat?",
    alleLoeschen: "Delete all",
    loeschen: "Delete",
  },
};

/** Datum mit Uhrzeit (Deutsch wie lib/zeit.ts datumMitZeit, sonst im Format der Sprache) */
export function datumZeit(wert: Date, sprache: Sprache): string {
  if (sprache === "de") return datumMitZeit(wert);
  return wert.toLocaleString("en-GB", { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
