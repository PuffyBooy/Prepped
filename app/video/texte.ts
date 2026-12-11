/** Sprachdatei (lib/sprache.ts) für Videos ab einer Stelle (app/video) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Video",
  zurueck: "← Zurück",
  ab: (zeit: string) => `ab ${zeit}`,
  transkript: "Transkript (zum Springen auf eine Zeit tippen)",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Video",
    zurueck: "← Back",
    ab: (zeit) => `from ${zeit}`,
    transkript: "Transcript (tap a time to jump there)",
  },
};
