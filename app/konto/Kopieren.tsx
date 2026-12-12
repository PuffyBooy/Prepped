"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Kleiner Knopf „Kopieren“ (z. B. für die Nummer #1047) */
export default function Kopieren({ text, label }: { text: string; label?: string }) {
  const t = TEXTE[useSprache()].kopieren;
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
      {ok ? t.kopiert : (label ?? t.kopieren)}
    </button>
  );
}
