"use client";
import { useState, useTransition } from "react";
import { einladungAnnehmen } from "./aktionen";

export default function EinladungAnnehmen({ token }: { token: string }) {
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button
        type="button"
        className="knopf"
        disabled={laeuft}
        onClick={() =>
          starten(async () => {
            const r = await einladungAnnehmen(token);
            if (r?.fehler) setFehler(r.fehler);
          })
        }
      >
        {laeuft ? "Einen Moment …" : "Einladung annehmen"}
      </button>
      {fehler && (
        <p className="meldung fehler" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}
