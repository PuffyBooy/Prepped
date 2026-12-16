"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { fehlerMeldenAktion } from "@/app/[fach]/[thema]/[bereich]/melden-aktion";
import "./fehler-melden.css";
import Ikon from "@/components/Ikon";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

const TEXT_MAX = 1000;
// Namen der Gründe: components/kleine-texte.ts (melden.gruende)
const GRUENDE = ["falsch", "unpassend", "urheberrecht", "anderes"] as const;

/**
 * Etappe 4: Hinweis über Stoff, den die KI erstellt hat (thema_info.ki). Dezent, im Checklisten-Look unter der Leiste.
 */
export function KiHinweis({ geteilt = false }: { geteilt?: boolean }) {
  const t = TEXTE[useSprache()].melden;
  return (
    <p className="ki-hinweis" role="note" data-test={geteilt ? "selbst-geteilt-hinweis" : undefined}>
      <span className="ki-hinweis-punkt" aria-hidden />
      {/* Schalter „klasse_teilen“: von einer Schülerin/einem Schüler selbst mit der Klasse geteilt */}
      {geteilt ? t.geteiltHinweis : t.kiHinweis}
    </p>
  );
}

/**
 * Etappe 4: Knopf „Fehler melden“ in der Leiste der Lernseite (nur, wenn der Schalter fehler_melden für die Person an ist –
 * das prüft app/[fach]/[thema]/[bereich]/page.tsx). Kleines Formular: Grund und Text. Thema, Seite und Gruppe bestimmt der
 * Server aus dem Pfad (lib/meldungen.ts). Danach: „Danke, wir schauen es uns an.“
 */
export default function FehlerMelden({ fach, thema, bereich }: { fach: string; thema: string; bereich: string }) {
  const t = TEXTE[useSprache()].melden;
  const m = useMeldung();
  const [offen, setOffen] = useState(false);
  const [grund, setGrund] = useState("");
  const [text, setText] = useState("");
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string } | null>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const fenster = useRef<HTMLDivElement>(null);
  const titelId = useId();

  useEffect(() => {
    if (!offen) return;
    fenster.current?.querySelector<HTMLInputElement>("input[type=radio]")?.focus();
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOffen(false);
        knopf.current?.focus();
      }
    };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [offen]);

  const zu = () => {
    setOffen(false);
    knopf.current?.focus();
  };

  function senden(e: React.FormEvent) {
    e.preventDefault();
    if (!grund || laeuft) return;
    setErgebnis(null);
    starten(async () => {
      const r = await fehlerMeldenAktion(fach, thema, bereich, grund, text.trim()).catch(() => ({ ok: false, text: t.keineVerbindung }));
      setErgebnis({ ok: r.ok, text: m(r.text) ?? r.text });
      if (r.ok) {
        setGrund("");
        setText("");
      }
    });
  }

  return (
    <>
      <button
        ref={knopf}
        type="button"
        className="knopf geist klein fehler-melden-knopf"
        aria-expanded={offen}
        aria-haspopup="dialog"
        title={t.knopfTitel}
        onClick={() => {
          setOffen((o) => !o);
          if (ergebnis?.ok) setErgebnis(null);
        }}
      >
        <Ikon name="flagge" groesse={16} />
        <span className="fehler-melden-text">{t.knopf}</span>
      </button>
      {offen && (
        <div ref={fenster} className="fehler-melden-fenster" role="dialog" aria-labelledby={titelId}>
          <div className="feedback-kopf">
            <b id={titelId}>{t.knopf}</b>
            <button type="button" className="feedback-zu" aria-label={t.schliessen} onClick={zu}>
              ×
            </button>
          </div>
          {ergebnis?.ok ? (
            <p className="meldung ok" role="status">
              {ergebnis.text}
            </p>
          ) : (
            <form onSubmit={senden} className="stapel" style={{ gap: 8 }}>
              <fieldset className="fehler-melden-gruende">
                <legend className="klein">{t.wasStimmtNicht}</legend>
                {GRUENDE.map((wert) => (
                  <label key={wert} className="fehler-melden-grund">
                    <input type="radio" name="grund" value={wert} checked={grund === wert} onChange={() => setGrund(wert)} required />
                    <span>{t.gruende[wert]}</span>
                  </label>
                ))}
              </fieldset>
              <label className="klein" htmlFor={`${titelId}-text`}>
                {grund === "anderes" ? t.wasAufgefallen : t.wasGenau}
              </label>
              <textarea
                id={`${titelId}-text`}
                name="text"
                className="eingabe"
                rows={4}
                maxLength={TEXT_MAX}
                required={grund === "anderes"}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.beispiel}
              />
              <span className="leise klein" style={{ textAlign: "right" }}>
                {text.length}/{TEXT_MAX}
              </span>
              <p className="leise klein" style={{ margin: 0 }}>
                {t.mitgeschickt}
              </p>
              {ergebnis && !ergebnis.ok && (
                <p className="meldung fehler klein" role="alert">
                  {ergebnis.text}
                </p>
              )}
              <button type="submit" className="knopf" disabled={laeuft || !grund || (grund === "anderes" && !text.trim())}>
                {laeuft ? t.sendet : t.melden}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
