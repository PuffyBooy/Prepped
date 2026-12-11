"use client";
import { createContext, useContext } from "react";
import { STANDARD_SPRACHE, type Sprache } from "@/lib/sprache";
import { meldung } from "@/lib/texte/meldungen";

/**
 * Sprache der Seite für Client-Komponenten (lib/sprache.ts). Das Layout (app/layout.tsx) legt sie um die ganze Seite;
 * Client-Komponenten lesen sie mit useSprache() und nehmen ihre Texte aus einer Sprachdatei:
 *   const t = TEXTE[useSprache()];
 */
const Kontext = createContext<Sprache>(STANDARD_SPRACHE);

export function SprachRahmen({ sprache, children }: { sprache: Sprache; children: React.ReactNode }) {
  return <Kontext.Provider value={sprache}>{children}</Kontext.Provider>;
}

export function useSprache(): Sprache {
  return useContext(Kontext);
}

/** Meldung vom Server (deutscher Text) in der Sprache der Seite anzeigen: const m = useMeldung(); m(antwort.text) */
export function useMeldung() {
  const sprache = useSprache();
  return (text: string | null | undefined) => meldung(text, sprache);
}
