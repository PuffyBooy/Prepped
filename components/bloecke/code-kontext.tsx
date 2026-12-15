"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Schalter code_feld: Ist das Code-Feld für die Person an? Die Lernseite (Server) prüft den Schalter und legt den Wert
 * hier ab; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigt der Baustein „code“ Aufgabe, Startcode und
 * Lösung als Text (codeText in lib/code/baustein.ts). Der Baukasten zeigt die Vorschau selbst (lib/baukasten/puck-config.tsx).
 */
const CodeKontext = createContext(false);

export function CodeAn({ an, children }: { an: boolean; children: ReactNode }) {
  return <CodeKontext.Provider value={an}>{children}</CodeKontext.Provider>;
}

export function useCodeAn() {
  return useContext(CodeKontext);
}
