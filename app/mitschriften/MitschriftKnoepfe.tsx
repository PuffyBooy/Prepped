"use client";
import { useTransition } from "react";
import { mitschriftLoeschen, mitschriftStatus } from "./aktionen";

/** Knöpfe pro Datei: Admin kann „verarbeitet“ setzen und löschen, Mitglieder ihre neuen Dateien löschen. */
export default function MitschriftKnoepfe({ id, admin, verarbeitet, loeschbar }: { id: number; admin: boolean; verarbeitet: boolean; loeschbar: boolean }) {
  const [laeuft, starten] = useTransition();
  return (
    <div className="reihe" style={{ gap: 6 }}>
      {admin && (
        <>
          <a href={`/api/mitschriften/${id}`} className="knopf klein">
            ⬇ Herunterladen
          </a>
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => starten(() => mitschriftStatus(id, !verarbeitet))}>
            {verarbeitet ? "Wieder auf neu" : "✓ Verarbeitet"}
          </button>
        </>
      )}
      {loeschbar && (
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() => {
            if (window.confirm("Diese Datei löschen?")) starten(() => mitschriftLoeschen(id));
          }}
        >
          Löschen
        </button>
      )}
    </div>
  );
}
