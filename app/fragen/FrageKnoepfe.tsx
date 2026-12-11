"use client";
import { useTransition } from "react";
import { lehrerFrageGeklaert, lehrerFrageLoeschen } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** „✓ Geklärt“ / „Wieder offen“ und „Löschen“ – nur für die eigene Frage oder den Admin. */
export default function FrageKnoepfe({ id, geklaert }: { id: number; geklaert: boolean }) {
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  return (
    <div className="reihe" style={{ gap: 6 }}>
      <button type="button" className={`knopf klein ${geklaert ? "geist" : ""}`} disabled={laeuft} onClick={() => starten(() => lehrerFrageGeklaert(id, !geklaert))}>
        {geklaert ? t.wiederOffen : t.alsGeklaert}
      </button>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => {
          if (window.confirm(t.loeschenFrage)) starten(() => lehrerFrageLoeschen(id));
        }}
      >
        {t.loeschen}
      </button>
    </div>
  );
}
