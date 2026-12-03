"use client";
import { useOptimistic, useState, useTransition } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { lernenZeigenSetzen } from "./lernen-aktionen";

/** Etappe 5 · Schalter „In meinen Gruppen zeigen, was ich lerne“ (user.lernen_zeigen, Vorgabe aus; lib/wer-lernt-was.ts) */
export default function LernenZeigen({ an: start, beta = true }: { an: boolean; beta?: boolean }) {
  const [, starten] = useTransition();
  const [an, setzen] = useOptimistic(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section id="lernen-zeigen" className="panel stapel sprung-ziel" style={{ gap: 10 }}>
      <div className="reihe" style={{ gap: 8 }}>
        <h2>Was ich lerne</h2>
        {beta && <BetaAbzeichen titel="Neu: Wer lernt was" />}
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
          <b>In meinen Gruppen zeigen, was ich lerne</b>{" "}
          <span className="leise klein">
            – die anderen Mitglieder sehen, welches Thema du in den letzten 7 Tagen geöffnet oder geübt hast, und auf deinem Profil, an wie vielen Tagen du
            gelernt hast. Nie Punkte oder Ergebnisse. Aus, bis du es hier einschaltest.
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
