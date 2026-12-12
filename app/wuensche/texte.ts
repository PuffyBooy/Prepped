/** Sprachdatei (lib/sprache.ts) für die Wunsch-Box (/wuensche) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Stoff wünschen",
  titel: "Stoff wünschen",
  leadGruppe: (gruppe: boolean) => `Fehlt euch etwas? Nur die ${gruppe ? "Gruppe" : "Klasse"} sieht diese Wünsche.`,
  lead: "Fehlt dir etwas? Schreib es rein.",
  offen: "Offene Wünsche",
  keine: "Noch keine. Sei die oder der Erste!",
  vonDir: "von dir",
  erledigt: "Erledigt",
  erledigtAbzeichen: "✓ erledigt",
  /** lib/wuensche.ts liefert für allgemeine Wünsche „Allgemein“ */
  allgemein: "Allgemein",
  stimmenTitel: "So viele wünschen sich das",
  zurueckziehenFrage: "Deinen Wunsch wirklich zurückziehen?",
  zurueckziehen: "Zurückziehen",
  stimmeZurueck: "Stimme zurücknehmen",
  ichAuchTitel: "Das wünsche ich mir auch",
  ichAuch: "Ich auch",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Request content",
    titel: "Request content",
    leadGruppe: (gruppe) => `Missing something? Only the ${gruppe ? "group" : "class"} can see these requests.`,
    lead: "Missing something? Write it here.",
    offen: "Open requests",
    keine: "None yet. Be the first!",
    vonDir: "by you",
    erledigt: "Done",
    erledigtAbzeichen: "✓ done",
    allgemein: "General",
    stimmenTitel: "This many people want this",
    zurueckziehenFrage: "Really withdraw your request?",
    zurueckziehen: "Withdraw",
    stimmeZurueck: "Take back your vote",
    ichAuchTitel: "I want this too",
    ichAuch: "Me too",
  },
};
