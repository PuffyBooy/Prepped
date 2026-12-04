"use client";
import { useEffect, useState } from "react";
import { bewegungSetzen, bewegungWahl, type BewegungWahl as Wahl } from "./bewegung";

const OPTIONEN: { wert: Wahl; text: string }[] = [
  { wert: "auto", text: "Wie Gerät" },
  { wert: "voll", text: "Voll" },
  { wert: "ruhig", text: "Ruhig" },
];

/** Konto → Darstellung: „Bewegung“ (Wie Gerät / Voll / Ruhig). Gleiches Aussehen wie die Farbmodus-Wahl. */
export default function BewegungWahl() {
  const [wahl, setWahl] = useState<Wahl>("auto");
  useEffect(() => {
    const t = setTimeout(() => setWahl(bewegungWahl()), 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="farbwahl mit-text" role="radiogroup" aria-label="Bewegung">
      {OPTIONEN.map((o) => (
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
