/**
 * Etappe 3c: kleines „Beta“-Abzeichen – für Tester (Kopfzeile, neben dem Namen) und an Funktionen, die noch hinter einem
 * Feature-Schalter stehen (lib/schalter.ts). Ohne Server-Code: geht in Server- und Browser-Komponenten.
 */
export const TESTER_TITEL = "Du bist Tester: Du siehst neue Funktionen zuerst.";

export default function BetaAbzeichen({ titel = TESTER_TITEL, className }: { titel?: string; className?: string }) {
  return (
    <span className={`beta-abzeichen${className ? ` ${className}` : ""}`} title={titel} data-beta="">
      Beta
      <span className="sr-only"> – {titel}</span>
    </span>
  );
}
