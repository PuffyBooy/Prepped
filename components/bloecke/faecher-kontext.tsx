"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Etappe 13: Ist der Schalter faecher_bausteine für die Person an? Die Seite (Server) prüft ihn und legt den Wert
 * hier ab; die Fach-Bausteine (components/bloecke/FaecherBausteine.tsx) zeigen ohne Schalter nur ihren Text.
 * Vorgabe ist „aus“ – wo niemand den Schalter mitgibt, erscheint also der Text statt der Übung (nie ein Fehler).
 */
const FaecherKontext = createContext(false);

export function FaecherBausteineAn({ an, children }: { an: boolean; children: ReactNode }) {
  return <FaecherKontext.Provider value={an}>{children}</FaecherKontext.Provider>;
}

export function useFaecherAn() {
  return useContext(FaecherKontext);
}
