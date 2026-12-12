/** Sprachdatei (lib/sprache.ts) für Admin → Mitschriften */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  /** lib/mitschriften.ts liefert ohne Fach „Allgemein“ */
  allgemein: "Allgemein",
  von: "von",
  abgelehnt: "abgelehnt",
  neu: (n: number) => `Neue Mitschriften (${n})`,
  hinweis:
    "Alle Uploads von Schülern. Was an einen Kurs geht, prüft normalerweise die Lehrkraft unter Unterricht → Einreichungen (dort auch annehmen/ablehnen mit Nachricht). Die Klasse sieht die Dateien nicht.",
  nichtsNeues: "Nichts Neues.",
  erledigt: (n: number) => `Erledigt (${n})`,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    allgemein: "General",
    von: "by",
    abgelehnt: "rejected",
    neu: (n) => `New notes (${n})`,
    hinweis:
      "All uploads from students. Anything sent to a course is normally checked by the teacher under Teaching → Submissions (where they can also accept or reject with a message). The class can't see the files.",
    nichtsNeues: "Nothing new.",
    erledigt: (n) => `Done (${n})`,
  },
};
