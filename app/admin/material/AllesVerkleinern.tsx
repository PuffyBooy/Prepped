"use client";
import { useState, useTransition } from "react";
import { allesVerkleinernAktion, type Ergebnis } from "../aktionen";

/** Ältere Videos und Fotos nachträglich verkleinern lassen */
export default function AllesVerkleinern() {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setE(await allesVerkleinernAktion()))}>
        Ältere Dateien jetzt verkleinern
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </div>
  );
}
