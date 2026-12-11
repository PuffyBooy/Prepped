"use client";
import { useOptimistic, useState, useTransition } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { lernenZeigenSetzen } from "./lernen-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Etappe 5 · Schalter „In meinen Gruppen zeigen, was ich lerne“ (user.lernen_zeigen, Vorgabe aus; lib/wer-lernt-was.ts) */
export default function LernenZeigen({ an: start, beta = true }: { an: boolean; beta?: boolean }) {
  const t = TEXTE[useSprache()].lernenZeigen;
  const m = useMeldung();
  const [, starten] = useTransition();
  const [an, setzen] = useOptimistic(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section id="lernen-zeigen" className="panel stapel sprung-ziel" style={{ gap: 10 }}>
      <div className="reihe" style={{ gap: 8 }}>
        <h2>{t.titel}</h2>
        {beta && <BetaAbzeichen titel={t.beta} />}
      </div>
      <label className="haken">
        <input
          type="checkbox"
          id="lernen-zeigen-haken"
          checked={an}
          onChange={(e) => {
            const neu = e.target.checked;
            starten(async () => {
              setzen(neu);
              setMeldung(await lernenZeigenSetzen(neu));
            });
          }}
        />
        <span>
          <b>{t.an}</b>{" "}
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
