/** Sprachdatei (lib/sprache.ts) für „mitdenken“ (components/mitdenken/*): Vorschau, Gespeichert, Warum falsch, Tipp, Sofort-Suche */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  vorschau: "Vorschau",
  gespeichert: {
    speichert: "Speichert …",
    ok: "Gespeichert ✓",
    fehler: "Nicht gespeichert",
    offline: "Kein Netz – nicht gespeichert",
    nochmal: "nochmal versuchen",
  },
  warum: {
    fehler: "Das hat gerade nicht geklappt. Vergleiche deine Antwort Schritt für Schritt mit der Angabe.",
    ueberlegt: "Prepped überlegt …",
    knopf: "Warum falsch?",
    ki: "· KI, zählt als 1 Tutor-Frage",
  },
  tipp: {
    text: (erster: boolean) => `Hängst du? ${erster ? "Ersten" : "Nächsten"} Tipp zeigen?`,
    zeigen: "Tipp zeigen",
    lassMich: "Lass mich",
  },
  suche: {
    tutorTitel: (q: string) => `Frag den Tutor: „${q}“`,
    tutorUnter: "Die Frage steht dann schon im Tutor – du schickst sie selbst ab.",
    nichtsGefunden: "Nichts gefunden",
    platzhalter: "z. B. Hückel, Addition, Schularbeit …",
    label: "Suchbegriff",
    suchen: "Suchen",
    treffer: "Treffer beim Tippen",
    leer: "Nichts Passendes – Enter sucht auch im Text aller Lernseiten.",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    vorschau: "Preview",
    gespeichert: {
      speichert: "Saving …",
      ok: "Saved ✓",
      fehler: "Not saved",
      offline: "No internet, not saved",
      nochmal: "try again",
    },
    warum: {
      fehler: "That didn't work just now. Compare your answer with the task step by step.",
      ueberlegt: "Prepped is thinking …",
      knopf: "Why wrong?",
      ki: "· AI, counts as 1 tutor question",
    },
    tipp: {
      text: (erster) => `Stuck? Show the ${erster ? "first" : "next"} hint?`,
      zeigen: "Show hint",
      lassMich: "Let me try",
    },
    suche: {
      tutorTitel: (q) => `Ask the tutor: “${q}”`,
      tutorUnter: "The question will already be in the tutor, you send it yourself.",
      nichtsGefunden: "Nothing found",
      platzhalter: "e.g. Hückel, addition, class test …",
      label: "Search term",
      suchen: "Search",
      treffer: "Results as you type",
      leer: "Nothing matching. Press Enter to also search the text of all study pages.",
    },
  },
};
