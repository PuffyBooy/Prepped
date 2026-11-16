"use client";
import { useEffect, useState } from "react";
import { aktuellerFarbmodus, FarbSymbol, farbmodusSetzen, type Modus } from "@/components/FarbmodusKnopf";

const OPTIONEN: { wert: Modus; text: string }[] = [
  { wert: "auto", text: "Automatisch" },
  { wert: "light", text: "Hell" },
  { wert: "dark", text: "Dunkel" },
];

/**
 * Hell / Dunkel / Automatisch (wie am Gerät) als drei Knöpfe nebeneinander.
 * Mit `mitText` stehen die Wörter dabei (z. B. im Konto), sonst nur die Symbole (z. B. auf der Login-Seite).
 */
export default function FarbmodusWahl({ mitText = false }: { mitText?: boolean }) {
  const [modus, setModus] = useState<Modus>("auto");

  // erst im Browser nachsehen, was eingestellt ist (der Server kennt nur das Cookie)
  useEffect(() => {
    const t = setTimeout(() => setModus(aktuellerFarbmodus()), 0);
    const aendern = (e: Event) => setModus((e as CustomEvent<Modus>).detail);
    window.addEventListener("farbmodus", aendern);
    return () => {
      clearTimeout(t);
      window.removeEventListener("farbmodus", aendern);
    };
  }, []);

  return (
    <div className={`farbwahl${mitText ? " mit-text" : ""}`} role="radiogroup" aria-label="Darstellung">
      {OPTIONEN.map((o) => (
        <button
          key={o.wert}
          type="button"
          role="radio"
          aria-checked={modus === o.wert}
          title={o.text}
          aria-label={o.text}
          onClick={() => {
            setModus(o.wert);
            farbmodusSetzen(o.wert);
          }}
        >
          <FarbSymbol modus={o.wert} />
          {mitText && <span>{o.text}</span>}
        </button>
      ))}
    </div>
  );
}
