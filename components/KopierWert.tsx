"use client";
import { useState } from "react";

/**
 * Etappe 8: eine Kennung (P-ID, #Nummer, Benutzername, Mail …) in Schreibmaschinenschrift mit kleinem Kopier-Knopf.
 * `wert` landet in der Zwischenablage, `anzeige` (falls anders) steht da.
 */
export default function KopierWert({ wert, anzeige, name }: { wert: string; anzeige?: string; name: string }) {
  const [kopiert, setKopiert] = useState(false);
  return (
    <span className="reihe" style={{ gap: 6, flexWrap: "nowrap", display: "inline-flex" }}>
      <code className="mono" data-kennung={name}>
        {anzeige ?? wert}
      </code>
      <button
        type="button"
        className="knopf geist klein"
        aria-label={`${name} kopieren`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(wert);
            setKopiert(true);
            setTimeout(() => setKopiert(false), 1500);
          } catch {
            window.prompt(`${name}:`, wert);
          }
        }}
      >
        {kopiert ? "✓" : "Kopieren"}
      </button>
    </span>
  );
}
