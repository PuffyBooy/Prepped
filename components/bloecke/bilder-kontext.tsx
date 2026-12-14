"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Schalter bild_antippen und bilder_quiz: Sind sie für die Person an? Die Seite (Server) prüft sie und legt die Werte hier
 * ab; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigen die Bausteine den Text-Ersatz (Bild + nummerierte
 * Liste bzw. Fragen mit Lösung).
 */
type Bilder = { antippen: boolean; quiz: boolean };
const BilderKontext = createContext<Bilder>({ antippen: false, quiz: false });

export function BilderBausteineAn({ antippen, quiz, children }: Bilder & { children: ReactNode }) {
  return <BilderKontext.Provider value={{ antippen, quiz }}>{children}</BilderKontext.Provider>;
}

export function useBilderAn() {
  return useContext(BilderKontext);
}
