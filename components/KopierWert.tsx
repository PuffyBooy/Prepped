"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

/**
 * Etappe 8: eine Kennung (P-ID, #Nummer, Benutzername, Mail …) in Schreibmaschinenschrift mit kleinem Kopier-Knopf.
 * `wert` landet in der Zwischenablage, `anzeige` (falls anders) steht da.
 */
export default function KopierWert({ wert, anzeige, name }: { wert: string; anzeige?: string; name: string }) {
  const [kopiert, setKopiert] = useState(false);
  const t = TEXTE[useSprache()];
  return (
    <span className="kopier-wert">
      <code className="mono" data-kennung={name}>
        {anzeige ?? wert}
      </code>
      <button
        type="button"
        className="knopf geist klein"
        aria-label={t.kopieren(name)}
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
        {kopiert ? "✓" : t.kopierenKnopf}
      </button>
    </span>
  );
}
