/** Sprachdatei (lib/sprache.ts) für Admin → Stoff → Hochladen */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Stoff hochladen",
  hinweis:
    "Lade einfach alles hoch, was du hast: Mitschriften, PDFs, Fotos vom Heft oder der Tafel, Word, PowerPoint. Die KI erkennt selbst Fach und Themen und baut passende Seiten (Zusammenfassung, Übungen, Lernkarten, Probetest). Vorher sagt dir die KI, was sie sieht und bauen würde, und fragt nach – gebaut wird erst mit „Jetzt bauen“. Zuerst ist alles ein Entwurf. Du gibst jedes Thema einzeln frei oder verwirfst es.",
  keineKi: "Die KI ist noch nicht eingerichtet.",
  kiLink: "System → KI",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Upload material",
    hinweis:
      "Just upload everything you have: notes, PDFs, photos of exercise books or the board, Word, PowerPoint. The AI works out the subject and topics itself and builds matching pages (summary, exercises, flashcards, practice test). Before that, the AI tells you what it sees and would build, and asks questions. Nothing is built until you click “Build now”. Everything starts as a draft. You publish or discard each topic one by one.",
    keineKi: "The AI isn't set up yet.",
    kiLink: "System → AI",
  },
};
