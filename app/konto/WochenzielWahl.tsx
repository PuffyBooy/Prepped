"use client";
import { useOptimistic, useState, useTransition } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { WOCHEN_ZIELE, type WochenZiel } from "@/lib/wochenziel";
import { HEUTE_DRAN } from "../heute-dran-texte";
import { wochenZielSetzen } from "./wochenziel-aktionen";

/** Schalter „wochenziel“: wie viele Lerntage pro Woche (dranbleiben.wochen_ziel); die Karte steht auf „Heute“ */
export default function WochenzielWahl({ ziel: start, beta }: { ziel: WochenZiel; beta: boolean }) {
  const t = HEUTE_DRAN[useSprache()].woche;
  const m = useMeldung();
  const [, starten] = useTransition();
  const [ziel, setzen] = useOptimistic(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section className="konto-karte sprung-ziel" id="wochenziel" data-test="konto-wochenziel">
      <div>
        <h2>
          {t.konto} {beta && <BetaAbzeichen />}
        </h2>
        <p className="leise klein">{t.kontoText}</p>
      </div>
      <div className="dran-zeiten" role="radiogroup" aria-label={t.konto}>
        {WOCHEN_ZIELE.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={ziel === n}
            className={`dran-zeit${ziel === n ? " an" : ""}`}
            data-test={`wochenziel-${n}`}
            onClick={() =>
              starten(async () => {
                setzen(n);
                setMeldung(await wochenZielSetzen(n));
              })
            }
          >
            {t.kontoWahl(n)}
          </button>
        ))}
      </div>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </section>
  );
}
