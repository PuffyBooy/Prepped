"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { vorschlagEntscheiden, type Ergebnis } from "../aktionen";

export default function VorschlagEntscheiden({ id, mitSeite }: { id: number; mitSeite: boolean }) {
  const router = useRouter();
  const [antwort, setAntwort] = useState("");
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (annehmen: boolean) =>
    starten(async () => {
      const r = await vorschlagEntscheiden(id, annehmen, antwort);
      setErgebnis(r);
      if (r.ok) router.refresh();
    });
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <label className="klein" htmlFor={`antwort-${id}`}>
        Antwort an die Lehrkraft (optional)
      </label>
      <input id={`antwort-${id}`} className="eingabe" value={antwort} onChange={(e) => setAntwort(e.target.value)} maxLength={2000} />
      <div className="reihe">
        <button type="button" className="knopf" disabled={laeuft} onClick={() => los(true)}>
          {mitSeite ? "Übernehmen" : "Erledigt"}
        </button>
        <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los(false)}>
          Ablehnen
        </button>
      </div>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</p>}
    </div>
  );
}
