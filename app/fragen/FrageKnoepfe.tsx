"use client";
import { useTransition } from "react";
import { lehrerFrageGeklaert, lehrerFrageLoeschen } from "./aktionen";

/** „✓ Geklärt“ / „Wieder offen“ und „Löschen“ – nur für die eigene Frage oder den Admin. */
export default function FrageKnoepfe({ id, geklaert }: { id: number; geklaert: boolean }) {
  const [laeuft, starten] = useTransition();
  return (
    <div className="reihe" style={{ gap: 6 }}>
      <button type="button" className={`knopf klein ${geklaert ? "geist" : ""}`} disabled={laeuft} onClick={() => starten(() => lehrerFrageGeklaert(id, !geklaert))}>
        {geklaert ? "Wieder offen" : "✓ Geklärt"}
      </button>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => {
          if (window.confirm("Diese Frage löschen?")) starten(() => lehrerFrageLoeschen(id));
        }}
      >
        Löschen
      </button>
    </div>
  );
}
