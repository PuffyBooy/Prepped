"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Schalter karte und begriffsnetz (Paket D): Sind sie für die Person an? Die Seite (Server) prüft sie und legt die
 * Werte hier ab; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigen die Bausteine „karte“ und
 * „begriffsnetz“ nur ihren Text-Ersatz (karteAlsText bzw. netzAlsText).
 */
const Kontext = createContext({ karte: false, begriffsnetz: false });

export function KarteNetzAn({ karte, begriffsnetz, children }: { karte: boolean; begriffsnetz: boolean; children: ReactNode }) {
  return <Kontext.Provider value={{ karte, begriffsnetz }}>{children}</Kontext.Provider>;
}

export function useKarteAn() {
  return useContext(Kontext).karte;
}

export function useBegriffsnetzAn() {
  return useContext(Kontext).begriffsnetz;
}
