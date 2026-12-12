/** Sprachdatei (lib/sprache.ts) für „Texte“ (Schreibaufgaben der Schüler:innen mit KI-Korrektur) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: "Texte",
  zurueck: "← Unterricht",
  titel: "Texte",
  lead: "Was deine Schüler:innen bei Schreibaufgaben geschrieben haben – mit der Korrektur der KI. Die Punkte sind ein Vorschlag, keine Note.",
  leerTitel: "Noch keine Texte",
  leerText: "Hier landen Schreibaufgaben deiner Schüler:innen samt KI-Korrektur. Dafür braucht eine Lernseite den Baustein „Schreibaufgabe“.",
  leerKnopf: "Schreibaufgabe einbauen",
  seiteBearbeiten: "Seite bearbeiten",
  punkte: (punkte: number, max: number) => `${punkte}/${max} Punkte`,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: "Written work",
    zurueck: "← Teaching",
    titel: "Written work",
    lead: "What your students wrote in writing tasks, with the AI's feedback. The points are a suggestion, not a grade.",
    leerTitel: "No texts yet",
    leerText: "Your students' writing tasks land here with the AI feedback. For that, a study page needs the “Writing task” block.",
    leerKnopf: "Add a writing task",
    seiteBearbeiten: "Edit page",
    punkte: (punkte, max) => `${punkte}/${max} points`,
  },
};
