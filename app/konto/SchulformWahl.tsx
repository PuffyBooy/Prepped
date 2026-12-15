"use client";
import { useOptimistic, useState, useTransition } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { SCHULFORM_KURZ, SCHULFORM_NAME, SCHULFORMEN, type Schulform } from "@/lib/schulform";
import { TEXTE } from "./texte";
import { schulformSetzen } from "./schulform-aktionen";

/**
 * Schalter „schulform“: Schulform wählen (user.schulform). Die erste Wahl ist „automatisch aus der Schule“ (wenn die
 * Hauptschule eine Schulform verrät) bzw. „Weiß ich nicht“ – beides speichert null.
 */
export default function SchulformWahl({ gewaehlt, ausSchule, beta, nurAnsehen }: { gewaehlt: Schulform | null; ausSchule: Schulform | null; beta: boolean; nurAnsehen?: boolean }) {
  const sprache = useSprache();
  const t = TEXTE[sprache].schule;
  const m = useMeldung();
  const [, starten] = useTransition();
  const [wahl, setzen] = useOptimistic<string>(gewaehlt ?? "");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const optionen: { wert: string; text: string }[] = [
    { wert: "", text: ausSchule ? t.schulformAuto(SCHULFORM_KURZ[ausSchule]) : t.schulformWeissNicht },
    ...SCHULFORMEN.map((f) => ({ wert: f, text: SCHULFORM_NAME[sprache][f] })),
  ];
  return (
    <section className="konto-karte sprung-ziel" id="schulform" data-test="konto-schulform">
      <div>
        <h2>
          {t.schulformTitel} {beta && <BetaAbzeichen />}
        </h2>
        <p className="leise klein">{t.schulformText}</p>
      </div>
      <div className="dran-zeiten" role="radiogroup" aria-label={t.schulformTitel}>
        {optionen.map((o) => (
          <button
            key={o.wert || "auto"}
            type="button"
            role="radio"
            aria-checked={wahl === o.wert}
            className={`dran-zeit${wahl === o.wert ? " an" : ""}`}
            data-test={`schulform-${o.wert || "auto"}`}
            disabled={nurAnsehen}
            onClick={() =>
              starten(async () => {
                setzen(o.wert);
                setMeldung(await schulformSetzen(o.wert));
              })
            }
          >
            {o.text}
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
