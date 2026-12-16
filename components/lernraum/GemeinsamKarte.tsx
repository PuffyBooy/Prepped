"use client";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { codePruefenAktion, raumStartenAktion } from "@/app/r/aktionen";
import { TEXTE } from "@/app/r/texte";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import Ikon, { type IkonName } from "@/components/Ikon";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { codeNormalisieren, MODI, type Modus } from "@/lib/lernraum-teile";
import "./lernraum.css";
import { KiZustimmenLink } from "@/components/KiZustimmen";

export const MODUS_IKON: Record<Modus, IkonName> = { kopf: "pfeil", fehler: "suche", team: "personen", probe: "stift" };

/**
 * „Gemeinsam lernen“ (Schalter gemeinsam_lernen) auf der Themenseite: Modus wählen, „Raum starten“ (KI des Erstellers baut
 * die Aufgaben) oder „Code eingeben“ (→ /r/<code>, dort „Anklopfen“). Einladen nur per Code, Link oder QR – keine Listen.
 */
export default function GemeinsamKarte({ themaId, kiGrund, beta }: { themaId: string; kiGrund: string | null; beta: boolean }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [modus, setModus] = useState<Modus>("kopf");
  const [codeOffen, setCodeOffen] = useState(false);
  const [code, setCode] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const id = useId();

  const raumStarten = () => {
    setFehler(null);
    starten(async () => {
      const r = await raumStartenAktion(themaId, modus).catch(() => ({ ok: false, text: t.keineVerbindung, code: undefined }));
      if (r.ok && r.code) router.push(`/r/${r.code}`);
      else setFehler(m(r.text) ?? r.text);
    });
  };
  const beitreten = (e: React.FormEvent) => {
    e.preventDefault();
    setFehler(null);
    const c = codeNormalisieren(code);
    if (!c) return setFehler(t.codePlatzhalter);
    starten(async () => {
      const r = await codePruefenAktion(c).catch(() => ({ ok: false, text: t.keineVerbindung, code: undefined }));
      if (r.ok && r.code) router.push(`/r/${r.code}`);
      else setFehler(m(r.text) ?? r.text);
    });
  };

  return (
    <section className="panel gl-karte" aria-labelledby={`${id}-titel`} data-test="gemeinsam-karte">
      <div className="stapel" style={{ gap: 6 }}>
        <h2 id={`${id}-titel`} className="gl-karte-titel">
          {t.karteTitel} {beta && <BetaAbzeichen />}
        </h2>
        <p className="leise">{t.karteText}</p>
      </div>
      <div className="gl-modi" role="radiogroup" aria-label={t.modusWaehlen}>
        {MODI.map((x) => (
          <button
            key={x}
            type="button"
            role="radio"
            aria-checked={modus === x}
            className={`gl-modus${modus === x ? " an" : ""}`}
            onClick={() => setModus(x)}
            data-modus={x}
          >
            <span className="gl-modus-symbol" aria-hidden>
              <Ikon name={MODUS_IKON[x]} groesse={18} />
            </span>
            <span className="gl-modus-text">
              <b>{t.modi[x].name}</b>
              <span className="leise klein">{t.modi[x].text}</span>
            </span>
          </button>
        ))}
      </div>
      {kiGrund && (
        <p className="leise klein" data-test="gemeinsam-ohne-ki">
          {t.ohneKi(kiGrund)}
          <KiZustimmenLink text={kiGrund} />
        </p>
      )}
      <div className="reihe" style={{ gap: 10 }}>
        <button type="button" className="knopf lime" onClick={raumStarten} disabled={laeuft || Boolean(kiGrund)} data-test="raum-starten">
          {laeuft && !codeOffen ? t.startet : t.raumStarten}
        </button>
        <button type="button" className="knopf hell" aria-expanded={codeOffen} onClick={() => setCodeOffen((o) => !o)} data-test="code-eingeben">
          {t.codeEingeben}
        </button>
      </div>
      {codeOffen && (
        <form className="reihe gl-code-form" onSubmit={beitreten}>
          <label className="sr-only" htmlFor={`${id}-code`}>
            {t.codeLabel}
          </label>
          <input
            id={`${id}-code`}
            className="eingabe mono gl-code-feld"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={t.codePlatzhalter}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={9}
            data-test="code-feld"
            autoFocus
          />
          <button type="submit" className="knopf" disabled={laeuft || !code.trim()} data-test="code-los">
            {t.beitreten}
          </button>
        </form>
      )}
      {fehler && (
        <p className="meldung fehler klein" role="alert">
          {fehler}
          <KiZustimmenLink text={fehler} />
        </p>
      )}
      <p className="leise klein">{t.karteHinweis}</p>
    </section>
  );
}
