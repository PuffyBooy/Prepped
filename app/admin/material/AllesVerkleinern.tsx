"use client";
import { useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { allesVerkleinernAktion, type Ergebnis } from "../aktionen";
import { TEXTE } from "./texte";

/** Ältere Videos und Fotos nachträglich verkleinern lassen */
export default function AllesVerkleinern() {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setE(await allesVerkleinernAktion()))}>
        {t.allesVerkleinern}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </div>
  );
}
