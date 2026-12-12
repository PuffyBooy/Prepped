"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export default function KopierKnopf({ text, klein = true, beschriftung: eigene }: { text: string; klein?: boolean; beschriftung?: string }) {
  const t = TEXTE[useSprache()];
  const beschriftung = eigene ?? t.linkKopieren;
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
      {kopiert ? t.kopiert : beschriftung}
    </button>
  );
}
