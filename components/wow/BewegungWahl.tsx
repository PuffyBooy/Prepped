"use client";
import { useEffect, useState } from "react";
import { bewegungSetzen, bewegungWahl, type BewegungWahl as Wahl } from "./bewegung";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

// Wörter dazu: ./texte.ts (optionen)
const OPTIONEN: Wahl[] = ["auto", "voll", "ruhig"];

/** Konto → Darstellung: „Bewegung“ (Wie Gerät / Voll / Ruhig). Gleiches Aussehen wie die Farbmodus-Wahl. */
export default function BewegungWahl() {
  const [wahl, setWahl] = useState<Wahl>("auto");
  const t = TEXTE[useSprache()];
  useEffect(() => {
    const t = setTimeout(() => setWahl(bewegungWahl()), 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="farbwahl mit-text" role="radiogroup" aria-label={t.bewegung}>
      {OPTIONEN.map((wert) => ({ wert, text: t.optionen[wert] })).map((o) => (
        <button
          key={o.wert}
          type="button"
          role="radio"
          aria-checked={wahl === o.wert}
          onClick={() => {
            setWahl(o.wert);
            bewegungSetzen(o.wert);
          }}
        >
          <span>{o.text}</span>
        </button>
      ))}
    </div>
  );
}
