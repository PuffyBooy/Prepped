import { plusMarkeText, plusMarkeTitel, type PlusFunktion, type PlusPhase } from "@/lib/plus-funktionen";

/**
 * Etappe 3: kleines „Plus“-Abzeichen an Funktionen, die zu Plus gehören (im Gratis-Plan aus). Steht auch in der
 * Startphase da, damit man sieht, was später Plus ist – der Tooltip (titel) sagt dann „Startphase: Plus gratis bis …“.
 * Ohne Server-Code: geht in Server- und Browser-Komponenten.
 */
export default function PlusAbzeichen({ titel = "Plus-Funktion", still = false }: { titel?: string; /** für Screenreader ausblenden (z. B. wenn „Plus“ schon in der Beschreibung steht) */ still?: boolean }) {
  return (
    <span className="plus-abzeichen" title={titel} aria-hidden={still || undefined}>
      Plus
      {!still && <span className="sr-only"> – {titel}</span>}
    </span>
  );
}

/** Kleines „Gründer“-Abzeichen (früh dabei: Plus noch eine Zeit nach der Startphase) */
export function GruenderAbzeichen({ titel = "Gründer:in – von Anfang an dabei" }: { titel?: string }) {
  return (
    <span className="gruender-abzeichen" title={titel}>
      Gründer
    </span>
  );
}

/**
 * Etappe 15 (Schalter „baukasten_modi“): Abzeichen für eine Funktion aus lib/plus-funktionen.ts – in der Startphase
 * „Plus · gerade gratis“. Sperrt nichts.
 */
export function PlusMarke({ funktion, phase }: { funktion: PlusFunktion; phase: PlusPhase }) {
  const titel = plusMarkeTitel(funktion, phase);
  return (
    <span className="plus-abzeichen plus-marke" title={titel} data-plus-marke={funktion} data-gratis={phase.gratis ? "" : undefined}>
      {plusMarkeText(phase)}
      <span className="sr-only"> – {titel}</span>
    </span>
  );
}
