"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Etappe 12: Ist der Schalter mathe_interaktiv für die Person an? Die Seite (Server) prüft ihn und legt den Wert um die
 * Anzeige; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigen die Mathe-Bausteine nur Aufgabe und Lösung.
 */
const MatheKontext = createContext(false);

export function MatheInteraktiv({ an, children }: { an: boolean; children: ReactNode }) {
  return <MatheKontext.Provider value={an}>{children}</MatheKontext.Provider>;
}

export function useMatheInteraktiv() {
  return useContext(MatheKontext);
}
