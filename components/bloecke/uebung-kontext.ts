"use client";
import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * Verbindung zwischen den Übungen einer Seite und dem, der sie anzeigt:
 * - melden: jede ausgewertete Aufgabe (für das Fehlerheft und die Auswertung eines Übungssets)
 * - pruefung: Prüfungsmodus – keine eigenen „Prüfen“-Knöpfe, keine Erklärungen bis zur Abgabe
 * - abgegeben: im Prüfungsmodus wurde abgegeben → jede Übung wertet sich jetzt selbst aus
 */
export type UebungsErgebnis = {
  blockId: string;
  /** Nummer der Aufgabe im Block (0, 1, 2 …) */
  nr: number;
  /** Anpassen-Modus: eine Variante mit anderen Zahlen – eigener Eintrag im Fehlerheft, überschreibt nicht die Aufgabe selbst */
  variante?: boolean;
  typ: string;
  frage: string;
  deine: string;
  loesung: string;
  richtig: boolean;
  /** wie viele Tipps aufgedeckt wurden */
  tipps?: number;
};

/** quelle: "seite:45" / "set:12" – für Aktionen am Server (Foto der Rechnung, Schreibaufgabe); fehlt im Fehlerheft und in der Vorschau */
/** zahlenRunde: Startwert für die Zufallszahlen beim Rechnen („Nochmal mit neuen Zahlen“, Schalter naechster_schritt) */
export type UebungsKontextWert = { melden?: (e: UebungsErgebnis) => void; pruefung?: boolean; abgegeben?: boolean; quelle?: string | null; entwurf?: Entwurf; zahlenRunde?: number };

/**
 * Zwischenspeicher für Antworten, die noch nicht abgegeben sind (Probe-Matura, lib/probe-matura.ts): lesen beim ersten
 * Anzeigen, schreiben bei jeder Änderung. Ohne entwurf (überall sonst) merkt sich jede Übung ihre Eingaben wie bisher selbst.
 */
export type Entwurf = { lesen: (blockId: string) => unknown; schreiben: (blockId: string, wert: unknown) => void };

export const UebungsKontext = createContext<UebungsKontextWert>({});

export function useUebung() {
  return useContext(UebungsKontext);
}

/** Im Prüfungsmodus: sobald abgegeben wird, einmal auswerten */
export function useBeiAbgabe(auswerten: () => void, schonAusgewertet: boolean) {
  const { pruefung, abgegeben } = useUebung();
  const fn = useRef(auswerten);
  useEffect(() => {
    fn.current = auswerten;
  });
  useEffect(() => {
    if (pruefung && abgegeben && !schonAusgewertet) fn.current();
  }, [pruefung, abgegeben, schonAusgewertet]);
}

/** Wie useState für die Eingaben einer Übung – mit entwurf im Kontext übersteht der Stand ein Neuladen */
export function useEntwurf<T extends object>(blockId: string, start: T): [T, Dispatch<SetStateAction<T>>] {
  const { entwurf } = useUebung();
  const [wert, setWert] = useState<T>(() => {
    const w = entwurf?.lesen(blockId);
    return w && typeof w === "object" && !Array.isArray(w) ? (w as T) : start;
  });
  const gemeldet = useRef(wert);
  useEffect(() => {
    if (!entwurf || gemeldet.current === wert) return;
    gemeldet.current = wert;
    entwurf.schreiben(blockId, wert);
  }, [entwurf, blockId, wert]);
  return [wert, setWert];
}
