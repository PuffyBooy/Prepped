"use client";
import { useState } from "react";

export default function KopierKnopf({ text, klein = true, beschriftung = "Link kopieren" }: { text: string; klein?: boolean; beschriftung?: string }) {
  const [kopiert, setKopiert] = useState(false);
  return (
    <button
      type="button"
      className={`knopf geist${klein ? " klein" : ""}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setKopiert(true);
          setTimeout(() => setKopiert(false), 1800);
        } catch {
          window.prompt(`${beschriftung}:`, text);
        }
      }}
    >
      {kopiert ? "✓ kopiert" : beschriftung}
    </button>
  );
}
