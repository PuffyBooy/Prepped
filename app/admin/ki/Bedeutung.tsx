"use client";
import { useState, useTransition } from "react";
import { bedeutungAktion } from "./aktionen";

/** Schalter „Suche nach Bedeutung“ (Admin → KI) */
export default function Bedeutung({ an }: { an: boolean }) {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (was: "an" | "aus" | "neu") => starten(async () => setE(await bedeutungAktion(was)));
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        {an ? (
          <>
            <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("neu")}>
              Jetzt aktualisieren
            </button>
            <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("aus")}>
              Ausschalten
            </button>
          </>
        ) : (
          <button type="button" className="knopf" disabled={laeuft} onClick={() => los("an")}>
            Einschalten
          </button>
        )}
      </div>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {e.text}
        </p>
      )}
    </div>
  );
}
