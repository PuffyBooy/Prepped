/** Sprachdatei (lib/sprache.ts) für Admin → Wünsche */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  /** lib/wuensche.ts liefert für allgemeine Wünsche „Allgemein“ */
  allgemein: "Allgemein",
  stimmenTitel: "Stimmen (inkl. der Person, die es gewünscht hat)",
  von: "von",
  offen: (n: number) => `Offene Wünsche (${n})`,
  hinweis:
    "Die meistgewünschten stehen oben. „Erledigt“ zeigt den Wunsch (mit deiner Antwort) bei allen unter „Erledigt“ an. Die Klasse sieht nicht, wer etwas gewünscht hat, nur du.",
  keineOffenen: "Keine offenen Wünsche.",
  erledigtTitel: (n: number) => `Erledigt (${n})`,
  // WunschVerwalten.tsx
  wiederOeffnen: "Wieder öffnen",
  antwortPlatzhalter: "Antwort (optional), z. B. „Ist jetzt bei Übungen drin“",
  antwortLabel: "Antwort an die Klasse",
  erledigt: "Erledigt",
  loeschenFrage: "Diesen Wunsch löschen?",
  loeschen: "Löschen",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    allgemein: "General",
    stimmenTitel: "Votes (including the person who requested it)",
    von: "by",
    offen: (n) => `Open requests (${n})`,
    hinweis:
      "The most requested are at the top. “Done” shows the request (with your reply) to everyone under “Done”. The class can't see who requested something, only you can.",
    keineOffenen: "No open requests.",
    erledigtTitel: (n) => `Done (${n})`,
    wiederOeffnen: "Reopen",
    antwortPlatzhalter: "Reply (optional), e.g. “It's now in Exercises”",
    antwortLabel: "Reply to the class",
    erledigt: "Done",
    loeschenFrage: "Delete this request?",
    loeschen: "Delete",
  },
};
