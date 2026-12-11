"use client";
import { useTransition } from "react";
import { mitschriftLoeschen, mitschriftStatus } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Knöpfe pro Datei: Admin kann „verarbeitet“ setzen und löschen, Mitglieder ihre neuen Dateien löschen. */
export default function MitschriftKnoepfe({ id, admin, verarbeitet, loeschbar }: { id: number; admin: boolean; verarbeitet: boolean; loeschbar: boolean }) {
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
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
            if (window.confirm(t.loeschenFrage)) starten(() => mitschriftLoeschen(id));
          }}
        >
          {t.loeschen}
        </button>
      )}
    </div>
  );
}
