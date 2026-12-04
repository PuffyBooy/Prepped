import type { InputHTMLAttributes } from "react";
import "./haken.css";

/**
 * Idee 2 „Abhak-Moment“: Kästchen im Prepped-Stil, deren Haken sich beim Abhaken zeichnet (wow.css .wow-haken-strich,
 * ausgelöst von abhakMoment(zeile) in feier.ts). Beim Laden steht der Haken einfach da.
 * Mit Schalter „wow_momente“ aus sieht alles aus wie vorher (haken.css: data-wow="aus").
 */
export function HakenZeichen() {
  return (
    <svg className="wow-haken-zeichen" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path className="wow-haken-strich" d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * Echte Checkbox (Tastatur, Screenreader, Formulare bleiben gleich), nur anders gezeichnet: appearance:none + SVG-Haken
 * darüber. Größe kommt aus den bestehenden Regeln der Liste (z. B. .prep-liste li input).
 */
export function HakenFeld(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <span className="wow-haken-kasten wow-haken-feld">
      <input type="checkbox" {...props} />
      <HakenZeichen />
    </span>
  );
}
