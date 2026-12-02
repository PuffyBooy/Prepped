"use client";
import { useActionState } from "react";
import { gruppenPassAktion, type PassErgebnis } from "./gruppen-pass-aktionen";

/** Admin → Pläne → Gruppen-Pass: „Gruppen-Pass ab … Mitgliedern“ (Etappe 5, lib/gruppen-pass.ts) */
export default function GruppenPassFormular({ ab, min, max }: { ab: number; min: number; max: number }) {
  const [e, aktion, laeuft] = useActionState<PassErgebnis | null, FormData>(gruppenPassAktion, null);
  return (
    <form action={aktion} className="reihe" style={{ gap: 10, alignItems: "end", flexWrap: "wrap" }} id="gruppen-pass-formular">
      <div className="feld">
        <label htmlFor="gp-ab">Gruppen-Pass ab … Mitgliedern</label>
        <input className="eingabe" id="gp-ab" name="ab" type="number" min={min} max={max} required defaultValue={ab} style={{ maxWidth: 120 }} />
      </div>
      <button className="knopf" type="submit" disabled={laeuft}>
        Speichern
      </button>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {e.text}
        </p>
      )}
    </form>
  );
}
