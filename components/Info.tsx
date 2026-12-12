"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

/**
 * Kleines ⓘ neben einer schwierigen Einstellung: ein Klick zeigt eine Erklärung in zwei, drei Sätzen.
 * Schließt mit Esc, Klick daneben oder nochmal auf ⓘ. Darf in einem <label> stehen (Knopf = eigenes Element).
 */
export default function Info({ children, titel: titelVorgabe }: { children: React.ReactNode; titel?: string }) {
  const t = TEXTE[useSprache()];
  const titel = titelVorgabe ?? t.info;
  const [offen, setOffen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!offen) return;
    const klick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOffen(false);
    const taste = (e: KeyboardEvent) => e.key === "Escape" && setOffen(false);
    document.addEventListener("click", klick);
    document.addEventListener("keydown", taste);
    return () => {
      document.removeEventListener("click", klick);
      document.removeEventListener("keydown", taste);
    };
  }, [offen]);
  return (
    <span className="info" ref={ref}>
      <button
        type="button"
        className="info-knopf"
        aria-label={titel}
        aria-expanded={offen}
        aria-controls={id}
        onClick={(e) => {
          e.preventDefault();
          setOffen((o) => !o);
        }}
      >
        i
      </button>
      {offen && (
        <span id={id} role="note" className="info-text">
          {children}
        </span>
      )}
    </span>
  );
}
