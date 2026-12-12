"use client";
import { useTransition } from "react";
import { wunschStimmen, wunschZurueckziehen } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** „Ich auch“-Knopf bzw. „Zurückziehen“ beim eigenen Wunsch. */
export default function WunschKnoepfe({ id, stimmen, ichAuch, vonMir }: { id: number; stimmen: number; ichAuch: boolean; vonMir: boolean }) {
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  if (vonMir) {
    return (
      <div className="reihe" style={{ gap: 6 }}>
        <span className="abzeichen grau" title={t.stimmenTitel}>
          👍 {stimmen}
        </span>
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          onClick={() => {
            if (window.confirm(t.zurueckziehenFrage)) starten(() => wunschZurueckziehen(id));
          }}
        >
          {t.zurueckziehen}
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      className={`knopf klein ${ichAuch ? "" : "geist"}`}
      aria-pressed={ichAuch}
      disabled={laeuft}
      onClick={() => starten(() => wunschStimmen(id, !ichAuch))}
      title={ichAuch ? t.stimmeZurueck : t.ichAuchTitel}
    >
      👍 {t.ichAuch} · {stimmen}
    </button>
  );
}
