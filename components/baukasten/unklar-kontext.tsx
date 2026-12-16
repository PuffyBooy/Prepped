"use client";

import { createContext, useContext } from "react";
import { useSprache } from "@/components/SprachKontext";
import type { Sprachdatei } from "@/lib/sprache";

/**
 * Schalter unklar_markieren im Baukasten: wie viele verschiedene Personen einen Baustein als unklar markiert haben
 * (lib/unklar.ts, ohne Namen). Der Baukasten (app/baukasten/[seite]/Baukasten.tsx) legt den Rahmen um Puck; die Vorschau
 * (lib/baukasten/puck-config.tsx) zeigt am Baustein das Abzeichen, die rechte Spalte „Erledigt“ und „Besser erklären lassen“.
 * Ohne Rahmen (Schalter aus) gibt es nichts davon.
 */
export type UnklarStand = { zahlen: Record<string, number>; erledigt: (blockId: string) => Promise<boolean> };

const Kontext = createContext<UnklarStand | null>(null);
export const UnklarZahlenAn = Kontext.Provider;
export const useUnklarZahlen = () => useContext(Kontext);

const de = {
  abzeichen: (n: number) => `${n}× unklar`,
  titel: (n: number) => (n === 1 ? "1 Person hat diese Stelle als unklar markiert" : `${n} Personen haben diese Stelle als unklar markiert`),
  bereich: "Als unklar markiert",
  text: (n: number) => (n === 1 ? "1 Person fand diese Stelle unklar (ohne Namen)." : `${n} Personen fanden diese Stelle unklar (ohne Namen).`),
  erledigt: "Erledigt",
  erledigtTitel: "Zählung für diesen Baustein zurücksetzen",
  besser: "Besser erklären lassen",
  fehler: "Das hat nicht geklappt. Bitte versuch es nochmal.",
};

export const UNKLAR_BAUKASTEN_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    abzeichen: (n) => `${n}× unclear`,
    titel: (n) => (n === 1 ? "1 person marked this part as unclear" : `${n} people marked this part as unclear`),
    bereich: "Marked as unclear",
    text: (n) => (n === 1 ? "1 person found this part unclear (no names)." : `${n} people found this part unclear (no names).`),
    erledigt: "Done",
    erledigtTitel: "Reset the count for this block",
    besser: "Get a better explanation",
    fehler: "That didn't work. Please try again.",
  },
};

/** Kleines Abzeichen „3× unklar“ am Baustein in der Vorschau des Baukastens */
export function UnklarAbzeichen({ blockId }: { blockId: string | undefined }) {
  const stand = useUnklarZahlen();
  const t = UNKLAR_BAUKASTEN_TEXTE[useSprache()];
  const n = blockId ? (stand?.zahlen[blockId] ?? 0) : 0;
  if (!n) return null;
  return (
    <span className="bkx-unklar-abzeichen" title={t.titel(n)} data-unklar={n}>
      {t.abzeichen(n)}
    </span>
  );
}
