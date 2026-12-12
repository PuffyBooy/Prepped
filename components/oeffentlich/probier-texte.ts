/**
 * Sprachdatei (lib/sprache.ts) für „Probier's gleich“ (components/oeffentlich/ProbierGleich.tsx, Startseite).
 * Läuft im Browser.
 */
import type { Sprachdatei } from "@/lib/sprache";

export type ProbierAntwort = { text: string; tipp?: string };
export type ProbierAufgabe = { frage: string; vorgelesen: string; antworten: ProbierAntwort[]; richtig: string };

const de = {
  aufgaben: [
    {
      frage: "(x + 3)² = ?",
      vorgelesen: "x plus 3, zum Quadrat",
      antworten: [
        { text: "x² + 9", tipp: "Noch nicht. Was passiert mit dem 2ab in der Mitte?" },
        { text: "x² + 6x + 9" },
        { text: "x² + 3x + 9", tipp: "Fast. Das Mischglied heißt 2ab, nicht ab." },
      ],
      richtig: "Richtig. Die 6x sind das Mischglied 2 · x · 3.",
    },
    {
      frage: "(a − 5)² = ?",
      vorgelesen: "a minus 5, zum Quadrat",
      antworten: [
        { text: "a² − 25", tipp: "Noch nicht. Was passiert mit dem 2ab in der Mitte?" },
        { text: "a² + 10a + 25", tipp: "Fast. Welches Vorzeichen hat das Mischglied bei einer Differenz?" },
        { text: "a² − 10a + 25" },
      ],
      richtig: "Genau. Minus in der Klammer, minus beim Mischglied.",
    },
    {
      frage: "(2x + 1)² = ?",
      vorgelesen: "2x plus 1, zum Quadrat",
      antworten: [
        { text: "4x² + 4x + 1" },
        { text: "2x² + 4x + 1", tipp: "Fast. Wird die 2 vor dem x mitquadriert?" },
        { text: "4x² + 2x + 1", tipp: "Fast. Rechne das Mischglied nach: 2 · 2x · 1." },
      ],
      richtig: "Sitzt. (2x)² ist 4x², das Mischglied 4x.",
    },
  ] as ProbierAufgabe[],
  start: "Daneben? Dann gibt's einen Tipp, keine Lösung.",
  titel: "Probier's gleich",
  vorlesen: (nr: number, von: number, vorgelesen: string) => `Aufgabe ${nr} von ${von}: ${vorgelesen}. Welche Antwort stimmt?`,
  richtigSr: " (richtig)",
  falschSr: " (falsch)",
  naechste: "Nächste",
  fertig: " Alle drei selbst gelöst. So übst du mit Prepped, nur eben mit deinem eigenen Stoff. ",
  starten: "Kostenlos starten",
};

export const PROBIER_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    aufgaben: [
      {
        frage: "(x + 3)² = ?",
        vorgelesen: "x plus 3, squared",
        antworten: [
          { text: "x² + 9", tipp: "Not yet. What happens to the 2ab in the middle?" },
          { text: "x² + 6x + 9" },
          { text: "x² + 3x + 9", tipp: "Close. The middle term is 2ab, not ab." },
        ],
        richtig: "Correct. The 6x is the middle term 2 · x · 3.",
      },
      {
        frage: "(a − 5)² = ?",
        vorgelesen: "a minus 5, squared",
        antworten: [
          { text: "a² − 25", tipp: "Not yet. What happens to the 2ab in the middle?" },
          { text: "a² + 10a + 25", tipp: "Close. Which sign does the middle term get with a difference?" },
          { text: "a² − 10a + 25" },
        ],
        richtig: "Exactly. Minus in the brackets, minus in the middle term.",
      },
      {
        frage: "(2x + 1)² = ?",
        vorgelesen: "2x plus 1, squared",
        antworten: [
          { text: "4x² + 4x + 1" },
          { text: "2x² + 4x + 1", tipp: "Close. Does the 2 in front of the x get squared too?" },
          { text: "4x² + 2x + 1", tipp: "Close. Check the middle term: 2 · 2x · 1." },
        ],
        richtig: "Nailed it. (2x)² is 4x², the middle term is 4x.",
      },
    ],
    start: "Got it wrong? Then you get a hint, not the answer.",
    titel: "Try it now",
    vorlesen: (nr, von, vorgelesen) => `Task ${nr} of ${von}: ${vorgelesen}. Which answer is correct?`,
    richtigSr: " (correct)",
    falschSr: " (wrong)",
    naechste: "Next",
    fertig: " You solved all three yourself. That's how you practise with Prepped, just with your own material. ",
    starten: "Start for free",
  },
};
