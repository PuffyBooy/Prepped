"use client";
import { useState } from "react";

export default function KopierKnopf({ text, klein = true }: { text: string; klein?: boolean }) {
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
          window.prompt("Link kopieren:", text);
        }
      }}
    >
      {kopiert ? "✓ kopiert" : "Link kopieren"}
    </button>
  );
}
