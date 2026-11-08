"use client";
import { useTransition } from "react";
import { wunschStimmen, wunschZurueckziehen } from "./aktionen";

/** „Ich auch“-Knopf bzw. „Zurückziehen“ beim eigenen Wunsch. */
export default function WunschKnoepfe({ id, stimmen, ichAuch, vonMir }: { id: number; stimmen: number; ichAuch: boolean; vonMir: boolean }) {
  const [laeuft, starten] = useTransition();
  if (vonMir) {
    return (
      <div className="reihe" style={{ gap: 6 }}>
        <span className="abzeichen grau" title="So viele wünschen sich das">
          👍 {stimmen}
        </span>
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          onClick={() => {
            if (window.confirm("Deinen Wunsch wirklich zurückziehen?")) starten(() => wunschZurueckziehen(id));
          }}
        >
          Zurückziehen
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
      title={ichAuch ? "Stimme zurücknehmen" : "Das wünsche ich mir auch"}
    >
      👍 Ich auch · {stimmen}
    </button>
  );
}
