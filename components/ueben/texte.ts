/** Sprachdatei (lib/sprache.ts) für „Feld meldet sich sofort“, „Ergebnis mit nächstem Schritt“, „Vorher schätzen“ (components/ueben/*) */
import type { Sprachdatei } from "@/lib/sprache";
import type { Gefuehl, Vergleich } from "@/lib/naechster-schritt";

const zahl = (n: number) => n.toLocaleString("de-AT");

const de = {
  feld: {
    schauen: "nochmal schauen",
    passt: "sieht gut aus",
  },
  schritt: {
    kicker: "Nächster Schritt",
    fehler: (n: number, min: number, training: boolean) =>
      `${n === 1 ? "1 Fehler ist" : `${zahl(n)} Fehler sind`} im Fehlerheft – ${training ? `in ${zahl(min)} Min. wiederholen` : `in ${zahl(min)} Min. anschauen`}.`,
    fehlerKnopf: (training: boolean): string => (training ? "Fehler wiederholen" : "Zum Fehlerheft"),
    thema: (titel: string) => `Alles richtig! Nächstes Thema: ${titel}`,
    set: (titel: string) => `Alles richtig! Weiter: ${titel}`,
    themaKnopf: "Weiter",
    nochmal: (neu: boolean): string => (neu ? "Ganz knapp! Gleich nochmal – mit neuen Zahlen." : "Ganz knapp! Gleich nochmal – diesmal ohne Fehler."),
    nochmalKnopf: (neu: boolean): string => (neu ? "Nochmal mit neuen Zahlen" : "Nochmal"),
    neuesSet: "ein neues Übungsset",
    ergebnis: (r: number, g: number) => `${zahl(r)} von ${zahl(g)} richtig`,
    fertig: "Runde fertig",
  },
  selbst: {
    frage: "Wie sicher fühlst du dich?",
    gefuehl: { unsicher: "unsicher", mittel: "geht so", sicher: "sicher" } as Record<Gefuehl, string>,
    ueberspringen: "Überspringen",
    gewaehlt: (g: string) => `Deine Einschätzung: ${g}`,
    aendern: "ändern",
    vergleich: (g: Gefuehl, v: Vergleich, r: number, ges: number): string => {
      const von = `${zahl(r)} von ${zahl(ges)}`;
      const vorher = g === "unsicher" ? "Du warst unsicher" : g === "mittel" ? "Du warst dir halbwegs sicher" : "Du warst sicher";
      if (v === "unterschaetzt") return `${vorher} und hast ${von} – du kannst mehr, als du denkst.`;
      if (v === "ueberschaetzt") return `${vorher}, aber ${von} – schau dir die Fehler an.`;
      return g === "unsicher" ? `${vorher}, ${von} – gut eingeschätzt. Mit den Fehlern wird's besser.` : `${vorher} – zu Recht: ${von}.`;
    },
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    feld: {
      schauen: "take another look",
      passt: "looks good",
    },
    schritt: {
      kicker: "Next step",
      fehler: (n, min, training) => `${n === 1 ? "1 mistake is" : `${n} mistakes are`} in your mistake log – ${training ? `review them in ${min} min.` : `look at them in ${min} min.`}`,
      fehlerKnopf: (training) => (training ? "Review mistakes" : "Open mistake log"),
      thema: (titel) => `All correct! Next topic: ${titel}`,
      set: (titel) => `All correct! Next: ${titel}`,
      themaKnopf: "Go on",
      nochmal: (neu) => (neu ? "So close! Try again – with new numbers." : "So close! Try again – this time without mistakes."),
      nochmalKnopf: (neu) => (neu ? "Again with new numbers" : "Again"),
      neuesSet: "a new practice set",
      ergebnis: (r, g) => `${r} of ${g} correct`,
      fertig: "Round done",
    },
    selbst: {
      frage: "How confident do you feel?",
      gefuehl: { unsicher: "unsure", mittel: "so-so", sicher: "confident" },
      ueberspringen: "Skip",
      gewaehlt: (g) => `Your guess: ${g}`,
      aendern: "change",
      vergleich: (g, v, r, ges) => {
        const von = `${r} of ${ges}`;
        const vorher = g === "unsicher" ? "You felt unsure" : g === "mittel" ? "You felt fairly confident" : "You felt confident";
        if (v === "unterschaetzt") return `${vorher} and got ${von} – you know more than you think.`;
        if (v === "ueberschaetzt") return `${vorher}, but got ${von} – have a look at the mistakes.`;
        return g === "unsicher" ? `${vorher}, ${von} – well judged. Working through the mistakes will help.` : `${vorher} – rightly so: ${von}.`;
      },
    },
  },
};
