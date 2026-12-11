"use client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

/**
 * Etappe 3c: kleines „Beta“-Abzeichen – für Tester (Kopfzeile, neben dem Namen) und an Funktionen, die noch hinter einem
 * Feature-Schalter stehen (lib/schalter.ts). Browser-Komponente (für die Sprache), geht trotzdem auch in Server-Komponenten.
 */
export const TESTER_TITEL = "Du bist Tester: Du siehst neue Funktionen zuerst.";

export default function BetaAbzeichen({ titel: titelVorgabe, className }: { titel?: string; className?: string }) {
  const t = TEXTE[useSprache()];
  const titel = titelVorgabe ?? t.tester;
  return (
    <span className={`beta-abzeichen${className ? ` ${className}` : ""}`} title={titel} data-beta="">
      Beta
      <span className="sr-only"> – {titel}</span>
    </span>
  );
}
