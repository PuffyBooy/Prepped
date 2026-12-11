/** Sprachdatei (lib/sprache.ts) für die Wow-Momente (components/wow/*) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  bewegung: "Bewegung",
  optionen: { auto: "Wie Gerät", voll: "Voll", ruhig: "Ruhig" },
  /** Wörter beim letzten Haken einer Liste (feier.ts) */
  worte: ["Passt.", "Sitzt.", "Leiwand.", "Bereit.", "Erledigt.", "Top."],
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    bewegung: "Motion",
    optionen: { auto: "Same as device", voll: "Full", ruhig: "Calm" },
    worte: ["Nailed it.", "Sorted.", "Brilliant.", "Ready.", "Done.", "Top."],
  },
};
