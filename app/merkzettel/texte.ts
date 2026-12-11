/** Sprachdatei (lib/sprache.ts) für den Merkzettel (app/merkzettel) und den Stern zum Merken (components/MerkStern.tsx) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Merkzettel",
  kicker: "Lernen",
  lead: "Was du mit „Merken“ markiert hast. Gilt nur in diesem Browser.",
  leer: "Noch nichts gemerkt – tipp bei einem Thema auf „Merken“.",
  zuFaechern: "Zu den Fächern",
  notizPlatzhalter: "Notiz, z. B. „Seite 3 nochmal anschauen“",
  notizZu: (titel: string) => `Notiz zu ${titel}`,
  oeffnen: "Öffnen",
  entfernen: "Entfernen",
  // MerkStern
  wegnehmen: "Vom Merkzettel nehmen",
  drauf: "Auf den Merkzettel",
  gemerkt: " Gemerkt",
  merken: " Merken",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Saved",
    kicker: "Learn",
    lead: "Everything you marked with \"Save\". Only stored in this browser.",
    leer: "Nothing saved yet. Tap \"Save\" on a topic.",
    zuFaechern: "Go to subjects",
    notizPlatzhalter: "Note, e.g. \"look at page 3 again\"",
    notizZu: (titel) => `Note on ${titel}`,
    oeffnen: "Open",
    entfernen: "Remove",
    wegnehmen: "Remove from Saved",
    drauf: "Add to Saved",
    gemerkt: " Saved",
    merken: " Save",
  },
};
