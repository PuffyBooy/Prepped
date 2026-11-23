"use client";
import { useState, useTransition } from "react";
import { kiPruefungAktion } from "./aktionen";

/** Knopf „Prüflauf starten“ (Admin → KI) */
export default function Prueflauf({ bereit }: { bereit: boolean }) {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={!bereit || laeuft} onClick={() => starten(async () => setE(await kiPruefungAktion()))}>
        {laeuft ? "Läuft … (bis zu einer Minute)" : "Prüflauf starten"}
      </button>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {e.text}
        </p>
      )}
    </div>
  );
}
