"use client";
import { useState } from "react";

type Modus = "light" | "dark" | "auto";
const REIHENFOLGE: Modus[] = ["auto", "light", "dark"];
const SYMBOL: Record<Modus, string> = { auto: "◐", light: "☀", dark: "☾" };
const NAME: Record<Modus, string> = { auto: "wie am Gerät", light: "hell", dark: "dunkel" };

/** Setzt data-theme auf der Seite UND in der geöffneten Themen-Seite (iframe). */
export function farbmodusAnwenden(dokument: Document, modus: Modus) {
  if (modus === "auto") dokument.documentElement.removeAttribute("data-theme");
  else dokument.documentElement.setAttribute("data-theme", modus);
}

export function aktuellerFarbmodus(): Modus {
  const wert = document.documentElement.getAttribute("data-theme");
  return wert === "light" || wert === "dark" ? wert : "auto";
}

/** Knopf oben rechts: wechselt zwischen automatisch, hell und dunkel. */
export default function FarbmodusKnopf({ start }: { start: Modus }) {
  const [modus, setModus] = useState<Modus>(start);

  function wechseln() {
    const neu = REIHENFOLGE[(REIHENFOLGE.indexOf(modus) + 1) % REIHENFOLGE.length];
    setModus(neu);
    farbmodusAnwenden(document, neu);
    document.cookie = `farbmodus=${neu}; path=/; max-age=31536000; samesite=lax`;
    // Themen-Seiten im iframe Bescheid geben
    window.dispatchEvent(new CustomEvent("farbmodus", { detail: neu }));
  }

  return (
    <button
      type="button"
      className="rund"
      onClick={wechseln}
      title={`Farben: ${NAME[modus]} (klicken zum Wechseln)`}
      aria-label={`Farbmodus: ${NAME[modus]}. Klicken zum Wechseln.`}
    >
      {SYMBOL[modus]}
    </button>
  );
}
