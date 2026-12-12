"use client";
import { useActionState } from "react";
import { gruppenPassAktion, type PassErgebnis } from "./gruppen-pass-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Admin → Pläne → Gruppen-Pass: „Gruppen-Pass ab … Mitgliedern“ (Etappe 5, lib/gruppen-pass.ts) */
export default function GruppenPassFormular({ ab, min, max }: { ab: number; min: number; max: number }) {
  const [e, aktion, laeuft] = useActionState<PassErgebnis | null, FormData>(gruppenPassAktion, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="reihe" style={{ gap: 10, alignItems: "end", flexWrap: "wrap" }} id="gruppen-pass-formular">
      <div className="feld">
        <label htmlFor="gp-ab">{t.passAb}</label>
        <input className="eingabe" id="gp-ab" name="ab" type="number" min={min} max={max} required defaultValue={ab} style={{ maxWidth: 120 }} />
      </div>
      <button className="knopf" type="submit" disabled={laeuft}>
        {t.speichern}
      </button>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
    </form>
  );
}
