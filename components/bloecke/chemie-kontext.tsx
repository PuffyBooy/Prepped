"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Schalter molekuel und reaktionsgleichung: Sind sie für die Person an? Die Seite (Server) prüft sie und legt die Werte
 * hier ab; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigen die Bausteine „molekuel“ und
 * „reaktionsgleichung“ nur einen kurzen Text (molekuelText / reaktionText in lib/chemie/bausteine.ts).
 */
type ChemieSchalter = { molekuel: boolean; reaktion: boolean };
const ChemieKontext = createContext<ChemieSchalter>({ molekuel: false, reaktion: false });

export function ChemieAn({ molekuel, reaktion, children }: ChemieSchalter & { children: ReactNode }) {
  return <ChemieKontext.Provider value={{ molekuel, reaktion }}>{children}</ChemieKontext.Provider>;
}

export function useChemieAn() {
  return useContext(ChemieKontext);
}
