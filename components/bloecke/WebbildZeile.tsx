"use client";

import { useId, useState, useTransition } from "react";
import { bildMeldenAktion } from "@/app/[fach]/[thema]/[bereich]/bild-melden-aktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Lizenz-Schnappschuss eines Bildes aus einer freien Quelle (lib/freie-bilder.ts, Tabelle webbild) */
export type WebbildInfo = { titel: string; urheber: string; quelle: string; dateiSeite: string; lizenz: string; lizenzUrl: string; art: string };

const REL = "noopener noreferrer nofollow";
const GRUENDE = ["unpassend", "urheberrecht", "falsch", "anderes"] as const;

/**
 * Bildnachweis (TASL: Titel, Urheber, Quelle, Lizenz) unter einem Bild aus dem Internet und „Bild melden“
 * (für alle Angemeldeten; die Meldung landet im Admin unter Postfach → Meldungen).
 */
export default function WebbildZeile({ materialId, w }: { materialId: number; w: WebbildInfo }) {
  const t = TEXTE[useSprache()].webbild;
  const m = useMeldung();
  const [offen, setOffen] = useState(false);
  const [grund, setGrund] = useState<string>("");
  const [text, setText] = useState("");
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string } | null>(null);
  const id = useId();

  const senden = () =>
    starten(async () => {
      const r = await bildMeldenAktion(materialId, grund, text, window.location.pathname).catch(() => ({ ok: false, text: "Keine Verbindung." }));
      setErgebnis(r);
      if (r.ok) setOffen(false);
    });

  return (
    <div className="bk-bild-lizenz" data-webbild={materialId}>
      <p className="klein leise" aria-label={t.lizenzLabel}>
        „{w.titel}“ {t.von} {w.urheber},{" "}
        {w.dateiSeite ? (
          <a href={w.dateiSeite} target="_blank" rel={REL}>
            {w.quelle}
          </a>
        ) : (
          w.quelle
        )}
        ,{" "}
        {w.lizenzUrl ? (
          <a href={w.lizenzUrl} target="_blank" rel={REL} data-feld="lizenz">
            {w.lizenz}
          </a>
        ) : (
          <span data-feld="lizenz">{w.lizenz}</span>
        )}
        {" · "}
        <button type="button" className="link-knopf klein" aria-expanded={offen} aria-controls={id} onClick={() => setOffen((o) => !o)} data-aktion="bild-melden">
          {t.melden}
        </button>
      </p>
      {offen && (
        <div id={id} className="bk-bild-melden stapel" role="group" aria-label={t.meldenTitel}>
          <b className="klein">{t.meldenTitel}</b>
          {GRUENDE.map((g) => (
            <label key={g} className="reihe klein" style={{ gap: 6 }}>
              <input type="radio" name={`${id}-grund`} value={g} checked={grund === g} onChange={() => setGrund(g)} />
              {t.gruende[g]}
            </label>
          ))}
          <textarea className="eingabe" rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.textPlatzhalter} aria-label={t.textPlatzhalter} />
          <div className="reihe" style={{ gap: 6 }}>
            <button type="button" className="knopf klein" disabled={!grund || laeuft} onClick={senden}>
              {laeuft ? t.sendet : t.senden}
            </button>
            <button type="button" className="knopf geist klein" onClick={() => setOffen(false)}>
              {t.abbrechen}
            </button>
          </div>
        </div>
      )}
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
    </div>
  );
}
