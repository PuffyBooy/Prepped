"use client";
import { useOptimistic, useState, useTransition } from "react";
import { useMeldung } from "@/components/SprachKontext";
import { umfrageStelleAktion, type Ergebnis } from "./aktionen";

type Stelle = { stelle: string; name: string; frage: string; an: boolean };

/** Admin → Postfach → Umfragen: jede Stelle einzeln an/aus */
export default function StellenSchalter({ stellen }: { stellen: Stelle[] }) {
  const m = useMeldung();
  const [, starten] = useTransition();
  const [liste, setzen] = useOptimistic(stellen, (alt, neu: { stelle: string; an: boolean }) => alt.map((s) => (s.stelle === neu.stelle ? { ...s, an: neu.an } : s)));
  const [meldung, setMeldung] = useState<Ergebnis | null>(null);
  return (
    <div className="stapel" style={{ gap: 0 }}>
      {liste.map((s) => (
        <label key={s.stelle} className="schalter-zeile" data-stelle={s.stelle}>
          <input
            type="checkbox"
            role="switch"
            checked={s.an}
            onChange={(e) => {
              const an = e.target.checked;
              starten(async () => {
                setzen({ stelle: s.stelle, an });
                setMeldung(await umfrageStelleAktion(s.stelle, an));
              });
            }}
          />
          <span>
            <b>{s.name}</b> <span className="leise klein">– „{s.frage}“</span>
          </span>
        </label>
      ))}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </div>
  );
}
