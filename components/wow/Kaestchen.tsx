"use client";
import { useEffect, useRef } from "react";

/**
 * Idee 3 „Das Kästchen lebt“: das Logo-Kästchen als Figur – ohne Augen und Mund, nur Haltung.
 *   ruhig   – atmet leise (nur mit Bewegung)
 *   denkt   – wiegt sich, der Haken zeichnet sich immer wieder (z. B. Tutor rechnet, KI baut)
 *   richtig – hüpft einmal, der Haken springt
 *   falsch  – wackelt einmal, statt Haken eine Welle („noch nicht“)
 * Ohne Bewegung (Schalter aus, Konto „Ruhig“ oder Gerät) steht es still – nur der Haken bzw. die Welle wechselt.
 * Rein dekorativ (aria-hidden); was passiert, muss immer auch als Text dastehen.
 */
export type KaestchenZustand = "ruhig" | "denkt" | "richtig" | "falsch";

const HAKEN = "M36.5 52 L45.5 60.5 L62 41.5";
const WELLE = "M36 52 Q42 44 48 52 T61 50";

export default function Kaestchen({ zustand = "ruhig", groesse = 40, className }: { zustand?: KaestchenZustand; groesse?: number; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  // „richtig“/„falsch“ sollen auch dann neu abspielen, wenn derselbe Zustand zweimal hintereinander kommt:
  // die Eltern-Komponente gibt dafür einen neuen key – hier nur die Animation sauber neu starten.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.z = "";
    void el.getBoundingClientRect();
    el.dataset.z = zustand;
  }, [zustand]);
  return (
    <svg
      ref={ref}
      className={`wow-kaestchen${className ? ` ${className}` : ""}`}
      data-z={zustand}
      viewBox="0 0 100 100"
      width={groesse}
      height={groesse}
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(50 50) scale(1.32) translate(-53 -55)">
        <g className="k">
          <rect x="30" y="32" width="50" height="50" rx="12" className="s" />
          <rect x="24" y="26" width="50" height="50" rx="12" className="f" strokeWidth="6" />
          <path className="h" d={zustand === "falsch" ? WELLE : HAKEN} />
        </g>
      </g>
    </svg>
  );
}
