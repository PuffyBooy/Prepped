"use client";
import { useOptimistic, useState, useTransition } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { klassenPulsSetzen } from "./klassen-puls-aktionen";

/** Ausbau interaktiv · Klassen-Puls (user.klassen_puls_aus, lib/klassen-puls.ts): sehen und mitgezählt werden – oder beides nicht */
const TEXTE = {
  de: {
    titel: "Klassen-Puls",
    beta: "Neu: Klassen-Puls",
    an: "Klassen-Puls zeigen und mich mitzählen",
    text: "– auf „Heute“ und in deinen Gruppen steht z. B. „12 aus deiner Klasse haben heute schon für Mathe geübt.“ Nur eine Zahl, nie Namen, erst ab 5 Personen. Schaltest du es aus, siehst du die Zeile nicht mehr und wirst auch nicht mitgezählt.",
  },
  en: {
    titel: "Class pulse",
    beta: "New: class pulse",
    an: "Show the class pulse and count me in",
    text: ": on “Today” and in your groups you see e.g. “12 people in your class have already practised Maths today.” Only a number, never names, only from 5 people. If you turn it off, you won't see it and won't be counted either.",
  },
} as const;

export default function KlassenPulsWahl({ an: start, beta = true }: { an: boolean; beta?: boolean }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [, starten] = useTransition();
  const [an, setzen] = useOptimistic(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section id="klassen-puls" className="panel stapel sprung-ziel" style={{ gap: 10 }}>
      <div className="reihe" style={{ gap: 8 }}>
        <h2>{t.titel}</h2>
        {beta && <BetaAbzeichen titel={t.beta} />}
      </div>
      <label className="haken">
        <input
          type="checkbox"
          id="klassen-puls-haken"
          checked={an}
          onChange={(e) => {
            const neu = e.target.checked;
            starten(async () => {
              setzen(neu);
              setMeldung(await klassenPulsSetzen(neu));
            });
          }}
        />
        <span>
          <b>{t.an}</b> <span className="leise klein">{t.text}</span>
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
