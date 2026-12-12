"use client";
import { useState } from "react";
import { Pfeil } from "@/components/oeffentlich/Symbole";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Kleiner Rundgang auf /demo (Vorlage demo): Schritte-Leiste, ein Bild je Schritt, Zurück/Weiter. Inhalte vom Server. */
export default function RundgangVorschau({ schritte }: { schritte: { tag: string; inhalt: React.ReactNode }[] }) {
  const [an, setAn] = useState(0);
  const t = TEXTE[useSprache()].schritte;
  const n = schritte.length;
  return (
    <>
      <ol className="o-rs-leiste" aria-label={t.label}>
        {schritte.map((s, i) => (
          <li key={i}>
            <button
              type="button"
              className={`o-rs-schritt${i < an ? " o-fertig" : i === an ? " o-an" : ""}`}
              aria-current={i === an ? "step" : "false"}
              onClick={() => setAn(i)}
            >
              <span className="o-rs-punkt">{i + 1}</span>
              <span className="o-rs-tag">{s.tag}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="o-rs-buehne">
        {schritte.map((s, i) => (
          <div key={i} className="o-rs-panel" hidden={i !== an}>
            {s.inhalt}
          </div>
        ))}
        <div className="o-rs-steuer">
          <span className="o-rs-zahl">
            <b>{an + 1}</b>
            {` / ${n}`}
          </span>
          <button className="o-knopf o-geist o-klein o-rs-zurueck" type="button" disabled={an === 0} onClick={() => setAn(an - 1)}>
            {t.zurueck}
          </button>
          <button className="o-knopf o-klein o-rs-weiter" type="button" disabled={an === n - 1} onClick={() => setAn(an + 1)}>
            {t.weiter}
            <Pfeil />
          </button>
        </div>
      </div>
    </>
  );
}
