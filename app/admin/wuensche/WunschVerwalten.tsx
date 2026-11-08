"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { wunschErledigen, wunschLoeschen, wunschWiederOeffnen } from "../aktionen";

/** Knöpfe pro Wunsch im Admin-Bereich: erledigen (mit kurzer Antwort), wieder öffnen, löschen. */
export default function WunschVerwalten({ id, erledigt }: { id: number; erledigt: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [antwort, setAntwort] = useState("");
  const los = (f: () => Promise<unknown>) =>
    starten(async () => {
      await f();
      router.refresh();
    });

  return (
    <div className="reihe" style={{ gap: 6 }}>
      {erledigt ? (
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los(() => wunschWiederOeffnen(id))}>
          Wieder öffnen
        </button>
      ) : (
        <>
          <input
            className="eingabe klein-eingabe"
            value={antwort}
            onChange={(e) => setAntwort(e.target.value)}
            maxLength={300}
            placeholder="Antwort (optional), z. B. „Ist jetzt bei Übungen drin“"
            aria-label="Antwort an die Klasse"
          />
          <button type="button" className="knopf klein" disabled={laeuft} onClick={() => los(() => wunschErledigen(id, antwort))}>
            Erledigt
          </button>
        </>
      )}
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => {
          if (window.confirm("Diesen Wunsch löschen?")) los(() => wunschLoeschen(id));
        }}
      >
        Löschen
      </button>
    </div>
  );
}
