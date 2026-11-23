"use client";
import { createContext, useContext, useEffect, useRef } from "react";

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
export type UebungsKontextWert = { melden?: (e: UebungsErgebnis) => void; pruefung?: boolean; abgegeben?: boolean; quelle?: string | null };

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
