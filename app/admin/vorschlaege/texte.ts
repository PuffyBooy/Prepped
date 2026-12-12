/** Sprachdatei (lib/sprache.ts) für Admin → Stoff → Vorschläge */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Vorschläge freigeben",
  hinweis: "Lehrkräfte schlagen Änderungen am allgemeinen Stoff vor. Erst wenn du freigibst, gilt es für alle.",
  keine: "Keine offenen Vorschläge.",
  seite: "Seite",
  jetzt: "Jetzt",
  vorschlag: "Vorschlag",
  zuletzt: "Zuletzt erledigt",
  // VorschlagEntscheiden.tsx
  antwortLabel: "Antwort an die Lehrkraft (optional)",
  uebernehmen: "Übernehmen",
  erledigt: "Erledigt",
  ablehnen: "Ablehnen",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Approve suggestions",
    hinweis: "Teachers suggest changes to the general material. They only apply to everyone once you approve them.",
    keine: "No open suggestions.",
    seite: "Page",
    jetzt: "Now",
    vorschlag: "Suggestion",
    zuletzt: "Recently dealt with",
    antwortLabel: "Reply to the teacher (optional)",
    uebernehmen: "Apply",
    erledigt: "Done",
    ablehnen: "Reject",
  },
};
