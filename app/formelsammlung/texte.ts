/** Sprachdatei (lib/sprache.ts) für die Formelsammlung (die Formelsammlung selbst bleibt das deutsche Original) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Formelsammlung",
  mathematik: "Mathematik",
  lead: "Bei der Mathe-Matura darfst du sie verwenden. Bei Schularbeiten entscheidet deine Lehrkraft.",
  stand: (stand: string, seiten: number) => `Stand ${stand} · ${seiten} Seiten · `,
  pdfOeffnen: "PDF öffnen",
  herunterladen: "Herunterladen",
  kapitel: "Kapitel",
  seite: (n: number) => `S. ${n}`,
  neueste: "Die neueste Fassung gibt es immer auf",
  schreibweise: ".",
  /** Quelle und Lizenz (CC BY 4.0, Namensnennung) – vor und nach dem Link „CC BY 4.0“ */
  quelle: "Quelle: Bundesministerium für Bildung, matura.gv.at, Lizenz",
  quelleNach: "; Darstellung angepasst (Kapitel-Sprünge). Keine offizielle Fassung – maßgeblich ist die Fassung auf matura.gv.at.",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Formula booklet",
    mathematik: "Maths",
    lead: "You're allowed to use it in the Maths Matura (it's in German). For class tests, your teacher decides.",
    stand: (stand, seiten) => `Version ${stand} · ${seiten} pages · `,
    pdfOeffnen: "Open PDF",
    herunterladen: "Download",
    kapitel: "Chapters",
    seite: (n) => `p. ${n}`,
    neueste: "You can always find the latest version at",
    schreibweise: ".",
    quelle: "Source: Bundesministerium für Bildung (Austrian Federal Ministry of Education), matura.gv.at, licence",
    quelleNach: "; presentation adapted (chapter links). Not an official version – the version on matura.gv.at is authoritative.",
  },
};
