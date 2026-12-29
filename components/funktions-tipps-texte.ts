/** Sprachdatei (lib/sprache.ts) für die Funktions-Tipps (components/FunktionsTipp.tsx): kurz, ein Satz plus Knopf. */
import type { Sprachdatei } from "@/lib/sprache";
import type { TippId } from "@/lib/funktions-tipps-regeln";

type TippText = { text: string; knopf?: string };

const de = {
  label: "Tipp",
  kicker: "Tipp",
  probieren: "Ausprobieren",
  verstanden: "Verstanden",
  ausblenden: "Tipp ausblenden",
  tipps: {
    tutor: { text: "Etwas nicht ganz klar? Der Tutor unten rechts kennt diese Seite und erklärt es dir anders." },
    unklar: { text: "Bei einem Abschnitt hängst du? Tippe darunter auf „Unklar?“. Dann merkt sich Prepped die Stelle und erklärt sie dir anders." },
    erklaeren: { text: "Teste, ob es wirklich sitzt: Erklär ein Thema in eigenen Worten und Prepped zeigt dir die Lücken.", knopf: "Erklären" },
    fehlertraining: { text: "Im Fehlerheft warten ein paar Aufgaben. Das Fehler-Training zeigt sie dir genau dann wieder, wenn sie sitzen sollten.", knopf: "Training starten" },
    pruefung: { text: "Trag deine nächste Prüfung ein. Dann weiß Prepped, was wann drankommt, und plant dein Lernen darauf.", knopf: "Prüfung eintragen" },
  } as Record<TippId, TippText>,
};

export const TIPP_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    label: "Tip",
    kicker: "Tip",
    probieren: "Try it",
    verstanden: "Got it",
    ausblenden: "Hide tip",
    tipps: {
      tutor: { text: "Not quite clear? The tutor at the bottom right knows this page and explains it another way." },
      unklar: { text: "Stuck on a section? Tap “Unclear?” underneath. Prepped remembers the spot and explains it differently." },
      erklaeren: { text: "Check that it really sticks: explain a topic in your own words and Prepped shows you the gaps.", knopf: "Explain" },
      fehlertraining: { text: "A few tasks are waiting in your mistakes notebook. Mistake training brings them back just when you should know them.", knopf: "Start training" },
      pruefung: { text: "Add your next exam. Then Prepped knows what is coming up and when, and plans your studying around it.", knopf: "Add exam" },
    },
  },
};
