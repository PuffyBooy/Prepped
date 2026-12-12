"use client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";
import { plusMarkeText, plusMarkeTitel, type PlusFunktion, type PlusPhase } from "@/lib/plus-funktionen";

/**
 * Etappe 3: kleines „Plus“-Abzeichen an Funktionen, die zu Plus gehören (im Gratis-Plan aus). Steht auch in der
 * Startphase da, damit man sieht, was später Plus ist – der Tooltip (titel) sagt dann „Startphase: Plus gratis bis …“.
 * Browser-Komponente (für die Sprache), geht trotzdem auch in Server-Komponenten.
 */
export default function PlusAbzeichen({ titel: titelVorgabe, still = false }: { titel?: string; /** für Screenreader ausblenden (z. B. wenn „Plus“ schon in der Beschreibung steht) */ still?: boolean }) {
  const t = TEXTE[useSprache()];
  const titel = titelVorgabe ?? t.plusFunktion;
  return (
    <span className="plus-abzeichen" title={titel} aria-hidden={still || undefined}>
      Plus
      {!still && <span className="sr-only"> – {titel}</span>}
    </span>
  );
}

/** Kleines „Gründer“-Abzeichen (früh dabei: Plus noch eine Zeit nach der Startphase) */
export function GruenderAbzeichen({ titel: titelVorgabe }: { titel?: string }) {
  const t = TEXTE[useSprache()];
  const titel = titelVorgabe ?? t.gruenderTitel;
  return (
    <span className="gruender-abzeichen" title={titel}>
      {t.gruender}
    </span>
  );
}

/**
 * Etappe 15 (Schalter „baukasten_modi“): Abzeichen für eine Funktion aus lib/plus-funktionen.ts – in der Startphase
 * „Plus · gerade gratis“. Sperrt nichts.
 */
export function PlusMarke({ funktion, phase }: { funktion: PlusFunktion; phase: PlusPhase }) {
  const sprache = useSprache();
  const titel = plusMarkeTitel(funktion, phase);
  return (
    <span className="plus-abzeichen plus-marke" title={titel} data-plus-marke={funktion} data-gratis={phase.gratis ? "" : undefined}>
      {sprache === "de" ? plusMarkeText(phase) : TEXTE[sprache].plusMarke(phase.gratis)}
      <span className="sr-only"> – {titel}</span>
    </span>
  );
}
