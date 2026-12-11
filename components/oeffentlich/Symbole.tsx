/** Kleine Zeichen der öffentlichen Seiten (Häkchen-Kästchen, Pfeil) – die Form des Hakens steht einmal als <symbol id="h"> im Rahmen. */

/** Häkchen-Kästchen (Markenmotiv); leer = nicht abgehakt */
export function Ok({ leer = false, label }: { leer?: boolean; label?: string }) {
  return (
    <span className={`o-box${leer ? " o-leer" : ""}`} {...(label ? { role: "img", "aria-label": label } : {})}>
      {!leer && (
        <svg viewBox="0 0 24 24">
          <use href="#h" />
        </svg>
      )}
    </span>
  );
}

/** Pfeil nach rechts in Knöpfen */
export function Pfeil() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Haken hinter einer Limetten-Markierung in Überschriften */
export function MarkHaken() {
  return (
    <svg className="o-haken" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
    </svg>
  );
}

/** Plus-Abzeichen */
export function PlusAbz({ title = "Plus-Funktion" }: { title?: string }) {
  return (
    <span className="o-plus-abz" title={title}>
      PLUS
    </span>
  );
}

/** Die Symbole, auf die <use href="#h"> zeigt */
export function SymbolDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <symbol id="h" viewBox="0 0 24 24">
          <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
        </symbol>
      </defs>
    </svg>
  );
}
