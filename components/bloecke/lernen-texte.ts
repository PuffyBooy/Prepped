/**
 * Sprachdatei für „Interaktiver lernen“ (Schalter lernen_interaktiv): Baustein „Erst raten, dann aufdecken“ und der
 * Knopf „Erklär's mir anders“ (components/bloecke/LernenInteraktiv.tsx). Die Startnachrichten an den Tutor stehen
 * ebenfalls hier – in der Sprache der Person.
 */
import type { Sprachdatei } from "@/lib/sprache";

export type AndersArt = "vergleich" | "alltag" | "einfacher" | "zeichnung";

const de = {
  vorhersage: {
    marke: "Erst raten",
    deineVermutung: "Deine Vermutung",
    eingabeLabel: "Was glaubst du? Schreib deine Vermutung auf.",
    eingabePlatz: "Ich glaube, …",
    aufdecken: "Aufdecken",
    aufdeckenHinweis: "Erst raten – dann geht's auf.",
    weissNicht: "Ich weiß es nicht",
    weissNichtText: "Du hast nicht geraten – kein Problem.",
    richtig: "Richtig vermutet!",
    falsch: (r: string) => `Nicht ganz – richtig ist: ${r}`,
    warum: "Warum?",
    selbstFrage: "Kannst du in einem Satz selbst erklären, warum das so ist?",
    selbstPlatz: "Weil …",
    selbstFertig: "Gut! Vergleich deine Erklärung mit der oben.",
    selbstOk: "Fertig",
    tutor: "Mit dem Tutor besprechen",
    nochmal: "Nochmal raten",
  },
  anders: {
    knopf: "Anders erklären",
    titel: "Erklär's mir anders – öffnet den Tutor",
    menue: "Wie soll der Tutor es erklären?",
    arten: { vergleich: "Mit Vergleich", alltag: "Mit Alltagsbeispiel", einfacher: "Einfacher", zeichnung: "Als Zeichnung" } as Record<AndersArt, string>,
  },
  /** Schalter unklar_markieren: ersetzt den Knopf „Erklär's mir anders“ */
  unklar: {
    knopf: "Unklar?",
    markiert: "Markiert",
    titel: "Diese Stelle als unklar markieren",
    titelMarkiert: "Du hast diese Stelle als unklar markiert",
    menue: "Unklare Stelle",
    danke: "Danke, markiert – das hilft, die Erklärung zu verbessern.",
    fehler: "Das hat nicht geklappt. Bitte versuch es nochmal.",
    rueckgaengig: "Rückgängig",
    anders: "Anders erklären",
    ganzesBeispiel: "Ganzes Beispiel dazu",
  },
  start: {
    anfang: "🔄 Erklär's mir anders",
    verstehe: "Diesen Teil der Lernseite verstehe ich noch nicht ganz:",
    wunsch: {
      vergleich: "Erklär es mir bitte mit einem passenden Vergleich (einer Analogie) aus einem ganz anderen Bereich.",
      alltag: "Erklär es mir bitte mit einem Beispiel aus meinem Alltag.",
      einfacher: "Erklär es mir bitte einfacher: kurze Sätze, Schritt für Schritt, Fachwörter nur mit Erklärung.",
      zeichnung: "Erklär es mir bitte mit einer Zeichnung: Nutze dein Werkzeug „zeichnen“ und sag mir danach kurz, worauf ich schauen soll.",
    } as Record<AndersArt, string>,
    keineLoesung: "Es sind Übungen – verrate mir bitte nicht die Lösungen, gib mir lieber einen Denkanstoß.",
    schluss: "Halte dich kurz und frag mich am Ende, ob ich es jetzt verstehe.",
    vorhersage: (frage: string, vermutung: string, erklaerung: string) =>
      `🔮 Erst raten: Auf der Lernseite war die Frage „${frage}“. Meine Vermutung war: ${vermutung}.${erklaerung ? `\nDie Erklärung dort:\n"""\n${erklaerung}\n"""` : ""}\nHilf mir zu verstehen, warum es so ist – frag mich zuerst, wie ich es mir selbst erkläre, und gib mir dann Rückmeldung.`,
    keineVermutung: "ich wusste es nicht",
  },
};

export const LERNEN_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    vorhersage: {
      marke: "Guess first",
      deineVermutung: "Your guess",
      eingabeLabel: "What do you think? Write down your guess.",
      eingabePlatz: "I think …",
      aufdecken: "Reveal",
      aufdeckenHinweis: "Guess first – then it opens.",
      weissNicht: "I don't know",
      weissNichtText: "You didn't guess – no problem.",
      richtig: "Good guess!",
      falsch: (r) => `Not quite – the answer is: ${r}`,
      warum: "Why?",
      selbstFrage: "Can you explain in one sentence why this is so?",
      selbstPlatz: "Because …",
      selbstFertig: "Nice! Compare your explanation with the one above.",
      selbstOk: "Done",
      tutor: "Talk it through with the tutor",
      nochmal: "Guess again",
    },
    anders: {
      knopf: "Explain differently",
      titel: "Explain it differently – opens the tutor",
      menue: "How should the tutor explain it?",
      arten: { vergleich: "With a comparison", alltag: "With an everyday example", einfacher: "More simply", zeichnung: "As a drawing" },
    },
    unklar: {
      knopf: "Unclear?",
      markiert: "Marked",
      titel: "Mark this part as unclear",
      titelMarkiert: "You marked this part as unclear",
      menue: "Unclear part",
      danke: "Thanks, marked – this helps improve the explanation.",
      fehler: "That didn't work. Please try again.",
      rueckgaengig: "Undo",
      anders: "Explain differently",
      ganzesBeispiel: "Full example for this",
    },
    start: {
      anfang: "🔄 Explain it differently",
      verstehe: "I don't quite understand this part of the study page yet:",
      wunsch: {
        vergleich: "Please explain it with a fitting comparison (an analogy) from a completely different area.",
        alltag: "Please explain it with an example from my everyday life.",
        einfacher: "Please explain it more simply: short sentences, step by step, technical terms only with an explanation.",
        zeichnung: "Please explain it with a drawing: use your “zeichnen” (drawing) tool and then briefly tell me what to look at.",
      },
      keineLoesung: "These are exercises – please don't give away the solutions, give me a hint instead.",
      schluss: "Keep it short and ask me at the end whether I understand it now.",
      vorhersage: (frage, vermutung, erklaerung) =>
        `🔮 Guess first: On the study page the question was “${frage}”. My guess was: ${vermutung}.${erklaerung ? `\nThe explanation there:\n"""\n${erklaerung}\n"""` : ""}\nHelp me understand why – first ask me how I would explain it myself, then give me feedback.`,
      keineVermutung: "I didn't know",
    },
  },
};
