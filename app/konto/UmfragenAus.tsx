"use client";
import { useOptimistic, useState, useTransition } from "react";
import { umfragenAusAktion } from "./umfragen-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Aktives Feedback: „Keine kurzen Fragen mehr zeigen“ (user.umfragen_aus) – nur, wenn der Schalter „umfragen“ an ist */
export default function UmfragenAus({ aus: start }: { aus: boolean }) {
  const t = TEXTE[useSprache()].umfragen;
  const m = useMeldung();
  const [, starten] = useTransition();
  const [aus, setzen] = useOptimistic(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section id="kurze-fragen" className="panel stapel sprung-ziel" style={{ gap: 10 }}>
      <h2>{t.titel}</h2>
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
          <b>{t.aus}</b>{" "}
          <span className="leise klein">{t.text}</span>
        </span>
      </label>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </section>
  );
}
