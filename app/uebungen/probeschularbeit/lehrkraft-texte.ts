/** Sprachdatei (lib/sprache.ts) für den Notenschlüssel der Lehrkraft (LehrkraftSchluessel.tsx) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Notenschlüssel für die Probeschularbeit",
  ab: (grenzen: number[]) => `ab ${grenzen.join(" / ")} %`,
  standard: "Standard",
  ungueltig: "Vier Grenzen in Prozent, von oben nach unten kleiner.",
  note: (n: number) => `${n} ab`,
  speichern: "Speichern",
  hinweis: "Schüler:innen sehen ihn beim Start einer Probeschularbeit zu dieser Prüfung und können ihn dort nur für sich ändern.",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Grading scale for the mock class test",
    ab: (grenzen) => `from ${grenzen.join(" / ")} %`,
    standard: "Default",
    ungueltig: "Four limits in percent, getting smaller from top to bottom.",
    note: (n) => `${n} from`,
    speichern: "Save",
    hinweis: "Students see it when they start a mock class test for this exam and can only change it there for themselves.",
  },
};
