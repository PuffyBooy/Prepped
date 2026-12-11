"use client";
import { useEffect, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

export type Modus = "light" | "dark" | "auto";
const REIHENFOLGE: Modus[] = ["auto", "light", "dark"];

/** Kleine Symbole: halb gefüllter Kreis (automatisch), Sonne (hell), Mond (dunkel). */
export function FarbSymbol({ modus }: { modus: Modus }) {
  const gemeinsam = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (modus === "light")
    return (
      <svg {...gemeinsam}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  if (modus === "dark")
    return (
      <svg {...gemeinsam}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    );
  return (
    <svg {...gemeinsam}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </svg>
  );
}
// Namen der Modi: components/kleine-texte.ts (farbe.namen)

/** Setzt data-theme auf der Seite UND in der geöffneten Themen-Seite (iframe). */
export function farbmodusAnwenden(dokument: Document, modus: Modus) {
  if (modus === "auto") dokument.documentElement.removeAttribute("data-theme");
  else dokument.documentElement.setAttribute("data-theme", modus);
}

export function aktuellerFarbmodus(): Modus {
  const wert = document.documentElement.getAttribute("data-theme");
  return wert === "light" || wert === "dark" ? wert : "auto";
}

/** Modus setzen, merken (Cookie, 1 Jahr) und allen Bescheid geben (Knopf oben, Auswahl im Konto, Themen-Seiten im iframe). */
export function farbmodusSetzen(neu: Modus) {
  farbmodusAnwenden(document, neu);
  document.cookie = `farbmodus=${neu}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new CustomEvent("farbmodus", { detail: neu }));
}

/** Knopf oben rechts: wechselt zwischen automatisch, hell und dunkel. */
export default function FarbmodusKnopf({ start, className = "rund" }: { start: Modus; className?: string }) {
  const [modus, setModus] = useState<Modus>(start);
  const t = TEXTE[useSprache()].farbe;

  function wechseln() {
    const neu = REIHENFOLGE[(REIHENFOLGE.indexOf(modus) + 1) % REIHENFOLGE.length];
    setModus(neu);
    farbmodusSetzen(neu);
  }

  // Wird woanders umgestellt (z. B. im Konto), hier mitziehen
  useEffect(() => {
    const aendern = (e: Event) => setModus((e as CustomEvent<Modus>).detail);
    window.addEventListener("farbmodus", aendern);
    return () => window.removeEventListener("farbmodus", aendern);
  }, []);

  return (
    <button
      type="button"
      className={className}
      onClick={wechseln}
      title={t.titel(t.namen[modus])}
      aria-label={t.label(t.namen[modus])}
    >
      <FarbSymbol modus={modus} />
    </button>
  );
}
