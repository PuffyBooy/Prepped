"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { PhysikTyp } from "@/lib/bloecke";

/**
 * Paket C Physik: Welche der Schalter bewegung, kraefte, welle sind für die Person an? Die Seite (Server) prüft sie und
 * legt die Werte hier ab; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) steht der Baustein als kurzer Text
 * da (physikText in lib/bloecke.ts) – nie ein Fehler.
 */
export type PhysikSchalter = Record<PhysikTyp, boolean>;
export const PHYSIK_AUS: PhysikSchalter = { bewegung: false, kraefte: false, welle: false };

const PhysikKontext = createContext<PhysikSchalter>(PHYSIK_AUS);

export function PhysikAn({ an, children }: { an: PhysikSchalter; children: ReactNode }) {
  return <PhysikKontext.Provider value={an}>{children}</PhysikKontext.Provider>;
}

export function usePhysikAn(typ: PhysikTyp) {
  return useContext(PhysikKontext)[typ];
}
