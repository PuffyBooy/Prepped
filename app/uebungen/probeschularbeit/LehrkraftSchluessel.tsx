"use client";
import { useState, useTransition } from "react";
import { schluesselPruefen, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";
import { pruefungsSchluesselAktion } from "./aktionen";

/** Lehrkraft auf der Prüfungsseite: Notenschlüssel der Prüfung (gilt dann für die Probeschularbeiten dazu) */
export default function LehrkraftSchluessel({ dbId, start }: { dbId: number; start: number[] | null }) {
  const [grenzen, setGrenzen] = useState<string[]>((start ?? [...STANDARD_SCHLUESSEL]).map(String));
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const s = schluesselPruefen(grenzen.map(Number));
  return (
    <details className="panel" data-test="lehrkraft-schluessel" open={Boolean(start)}>
      <summary>
        <b>Notenschlüssel für die Probeschularbeit</b> <span className="leise klein">{start ? `ab ${start.join(" / ")} %` : "Standard"}</span>
      </summary>
      <form
        className="reihe"
        style={{ gap: 10, marginTop: 10 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!s) return setMeldung({ ok: false, text: "Vier Grenzen in Prozent, von oben nach unten kleiner." });
          starten(async () => setMeldung(await pruefungsSchluesselAktion(dbId, s)));
        }}
      >
        {[1, 2, 3, 4].map((n) => (
          <label key={n} className="reihe klein" style={{ gap: 4 }}>
            {n} ab
            <input className="eingabe schmal" type="number" min={1} max={100} value={grenzen[n - 1]} name={`grenze-${n}`} style={{ width: "4.5em" }} onChange={(e) => setGrenzen((g) => g.map((x, i) => (i === n - 1 ? e.target.value : x)))} />%
          </label>
        ))}
        <button type="submit" className="knopf klein" disabled={laeuft || !s}>
          Speichern
        </button>
        {meldung && (
          <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
            {meldung.text}
          </span>
        )}
      </form>
      <p className="leise klein" style={{ marginTop: 8 }}>
        Schüler:innen sehen ihn beim Start einer Probeschularbeit zu dieser Prüfung und können ihn dort nur für sich ändern.
      </p>
    </details>
  );
}
