"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { nutzungEreignis } from "@/lib/browser/nutzung";
import { TEXTE } from "./texte";

/** Kleiner Knopf „Kopieren“ (z. B. für die Nummer #1047). einladung: es ist ein Einladungslink (Nutzungsmessung, wo er steht) */
export default function Kopieren({ text, label, einladung }: { text: string; label?: string; einladung?: "freunde" | "konto" }) {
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
          if (einladung) nutzungEreignis("einladung_geteilt", { weg: "link_kopiert", ort: einladung });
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
