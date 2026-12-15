/** Sprachdatei (lib/sprache.ts) für die Ratgeber-Karten unten auf der Lernseite (Schalter ratgeber_karten) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Tipps zum Lernen",
  ausblenden: "Ausblenden",
  ausblendenTitel: "Tipps zum Lernen 30 Tage lang ausblenden (nur in diesem Browser)",
  lesezeit: (n: number) => `${n} Min. lesen`,
  lesen: (titel: string) => `Ratgeber lesen: ${titel}`,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Study tips",
    ausblenden: "Hide",
    ausblendenTitel: "Hide study tips for 30 days (in this browser only)",
    lesezeit: (n) => `${n} min read`,
    lesen: (titel) => `Read guide: ${titel}`,
  },
};
