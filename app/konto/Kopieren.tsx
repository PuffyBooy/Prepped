"use client";
import { useState } from "react";

/** Kleiner Knopf „Kopieren“ (z. B. für die Nummer #1047) */
export default function Kopieren({ text, label = "Kopieren" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="knopf geist klein"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        } catch {
          /* ohne Zwischenablage: nichts tun */
        }
      }}
    >
      {ok ? "Kopiert ✓" : label}
    </button>
  );
}
