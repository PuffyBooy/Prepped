"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Schalter simulationen: Ist er für die Person an? Die Seite (Server) prüft ihn und legt den Wert hier ab; ohne diesen
 * Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigt der Baustein „simulation“ nur einen kurzen Text (simulationText).
 */
const SimulationKontext = createContext(false);

export function SimulationenAn({ an, children }: { an: boolean; children: ReactNode }) {
  return <SimulationKontext.Provider value={an}>{children}</SimulationKontext.Provider>;
}

export function useSimulationenAn() {
  return useContext(SimulationKontext);
}
