"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useSprache } from "@/components/SprachKontext";
import { wunschErledigen, wunschLoeschen, wunschWiederOeffnen } from "../aktionen";
import { TEXTE } from "./texte";

/** Knöpfe pro Wunsch im Admin-Bereich: erledigen (mit kurzer Antwort), wieder öffnen, löschen. */
export default function WunschVerwalten({ id, erledigt }: { id: number; erledigt: boolean }) {
  const t = TEXTE[useSprache()];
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
          {t.wiederOeffnen}
        </button>
      ) : (
        <>
          <input
            className="eingabe klein-eingabe"
            value={antwort}
            onChange={(e) => setAntwort(e.target.value)}
            maxLength={300}
            placeholder={t.antwortPlatzhalter}
            aria-label={t.antwortLabel}
          />
          <button type="button" className="knopf klein" disabled={laeuft} onClick={() => los(() => wunschErledigen(id, antwort))}>
            {t.erledigt}
          </button>
        </>
      )}
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => {
          if (window.confirm(t.loeschenFrage)) los(() => wunschLoeschen(id));
        }}
      >
        {t.loeschen}
      </button>
    </div>
  );
}
