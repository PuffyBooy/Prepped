/** Sprachdatei (lib/sprache.ts) für Leiste, Kopf und rechte Spalte einer Lernseite (components/seite/*) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  weg: "Weg",
  zurueckZu: (titel: string) => `Zurück zu ${titel}`,
  unsichtbar: " · unsichtbar (nur Admin)",
  bereiche: "Bereiche dieses Themas",
  /** Kurznamen der Reiter (lib/stile/seite.ts, KURZ) */
  kurz: { stoff: "Stoff", lernkarten: "Lernkarten", uebungen: "Übungen", probetest: "Probetest" } as Record<string, string>,
  gleichUeben: "Gleich üben",
  vokabelnVerben: "Vokabeln & Verben",
  tippen: "tippen und konjugieren",
  unter: {
    lernkarten: "umdrehen und bewerten",
    uebungen: "immer neue Zahlen",
    probetest: "mit Uhr und Note",
    stoff: "zum Nachschlagen",
  } as Record<string, string>,
  oeffnen: "öffnen",
  minuten: (n: number) => `ca. ${n} Min.`,
  abschnitte: (n: number) => `${n} ${n === 1 ? "Abschnitt" : "Abschnitte"}`,
  prepListe: "Deine Prep-Liste",
  abgehakt: "Abgehakt",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    weg: "Path",
    zurueckZu: (titel) => `Back to ${titel}`,
    unsichtbar: " · hidden (admin only)",
    bereiche: "Sections of this topic",
    kurz: { stoff: "Material", lernkarten: "Flashcards", uebungen: "Exercises", probetest: "Practice test" },
    gleichUeben: "Practise now",
    vokabelnVerben: "Vocab & verbs",
    tippen: "type and conjugate",
    unter: {
      lernkarten: "flip and rate",
      uebungen: "always new numbers",
      probetest: "with timer and grade",
      stoff: "to look things up",
    },
    oeffnen: "open",
    minuten: (n) => `approx. ${n} min`,
    abschnitte: (n) => (n === 1 ? "1 section" : `${n} sections`),
    prepListe: "Your prep list",
    abgehakt: "Ticked off",
  },
};

/** Reiter-Titel in der Sprache: nur die festen Kurznamen (Stoff, Lernkarten …) werden übersetzt, eigene Titel bleiben */
export function reiterTitel(r: { art: string; titel: string }, t: typeof de): string {
  return r.art !== "andere" && r.titel === de.kurz[r.art] ? (t.kurz[r.art] ?? r.titel) : r.titel;
}
