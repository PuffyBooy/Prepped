"use client";
import { useOptimistic, useState, useTransition } from "react";
import { umfragenAusAktion } from "./umfragen-aktionen";

/** Aktives Feedback: „Keine kurzen Fragen mehr zeigen“ (user.umfragen_aus) – nur, wenn der Schalter „umfragen“ an ist */
export default function UmfragenAus({ aus: start }: { aus: boolean }) {
  const [, starten] = useTransition();
  const [aus, setzen] = useOptimistic(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section id="kurze-fragen" className="panel stapel sprung-ziel" style={{ gap: 10 }}>
      <h2>Kurze Fragen</h2>
      <label className="schalter-zeile">
        <input
          type="checkbox"
          role="switch"
          id="umfragen-aus-haken"
          checked={aus}
          onChange={(e) => {
            const neu = e.target.checked;
            starten(async () => {
              setzen(neu);
              setMeldung(await umfragenAusAktion(neu));
            });
          }}
        />
        <span>
          <b>Keine kurzen Fragen mehr zeigen</b>{" "}
          <span className="leise klein">
            – ab und zu fragen wir „Wie war das?“, etwa nach einer Übung (höchstens einmal am Tag). Antworten ist immer freiwillig. Die 👍/👎 unter
            Tutor-Antworten bleiben, die tippst du nur, wenn du willst.
          </span>
        </span>
      </label>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {meldung.text}
        </p>
      )}
    </section>
  );
}
