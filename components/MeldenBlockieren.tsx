"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { blockierenAktion, entblockenAktion, meldenAktion, type MeldenErgebnis } from "@/app/melden-aktion";
import Ikon from "@/components/Ikon";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { MELDEN_TEXTE } from "./melden-texte";
import "./fehler-melden.css";

const TEXT_MAX = 1000;
// gleich wie KONTAKT_GRUENDE in lib/meldungen.ts (die Datei ist nur für den Server)
const GRUENDE = ["belaestigung", "unangemessen", "spam", "urheberrecht", "anderes"] as const;

export type MeldeArt = "person" | "gruppe" | "datei" | "frage" | "einladung";

/**
 * Kinderschutz (Schalter „melden“): kleiner Knopf „Melden“ an Personen, Gruppen, Dateien, Fragen und Einladungen.
 * Öffnet ein kleines Fenster (wie „Fehler melden“) mit Grund und Text. Was gemeldet wird, prüft der Server
 * (app/melden-aktion.ts → lib/meldungen.ts meldeZielLesen) – hier nur art und id.
 */
export function Melden({ art, ziel, klein = true }: { art: MeldeArt; ziel: string | number; klein?: boolean }) {
  const t = MELDEN_TEXTE[useSprache()];
  const m = useMeldung();
  const [offen, setOffen] = useState(false);
  const [grund, setGrund] = useState("");
  const [text, setText] = useState("");
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<MeldenErgebnis | null>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const fenster = useRef<HTMLDivElement>(null);
  const titelId = useId();
  const titel = t.meldenTitel(t.arten[art] ?? "");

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

  function senden(e: React.FormEvent) {
    e.preventDefault();
    if (!grund || laeuft) return;
    setErgebnis(null);
    starten(async () => {
      const r = await meldenAktion(art, String(ziel), grund, text.trim()).catch(() => ({ ok: false, text: t.keineVerbindung }));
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
        className={`knopf geist${klein ? " klein" : ""} melden-knopf`}
        aria-expanded={offen}
        aria-haspopup="dialog"
        title={titel}
        data-melden={art}
        onClick={() => {
          setOffen((o) => !o);
          if (ergebnis?.ok) setErgebnis(null);
        }}
      >
        <Ikon name="flagge" groesse={14} />
        <span>{t.melden}</span>
      </button>
      {offen && (
        <div ref={fenster} className="fehler-melden-fenster" role="dialog" aria-labelledby={titelId} data-test="melden-fenster">
          <div className="feedback-kopf">
            <b id={titelId}>{titel}</b>
            <button
              type="button"
              className="feedback-zu"
              aria-label={t.schliessen}
              onClick={() => {
                setOffen(false);
                knopf.current?.focus();
              }}
            >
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
                <legend className="klein">{t.warum}</legend>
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
                rows={3}
                maxLength={TEXT_MAX}
                required={grund === "anderes"}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.beispiel}
              />
              <p className="leise klein" style={{ margin: 0 }}>
                {t.hinweis}
              </p>
              {ergebnis && !ergebnis.ok && (
                <p className="meldung fehler klein" role="alert">
                  {ergebnis.text}
                </p>
              )}
              <button type="submit" className="knopf" disabled={laeuft || !grund || (grund === "anderes" && !text.trim())}>
                {laeuft ? t.sendet : t.senden}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}

/** Kinderschutz: Person blockieren bzw. Blockierung aufheben (mit Rückfrage). name = wie die Person angezeigt wird. */
export function Blockieren({ userId, name, blockiert }: { userId: string; name: string; blockiert: boolean }) {
  const t = MELDEN_TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<MeldenErgebnis | null>(null);
  const los = () => {
    if (!blockiert && !window.confirm(t.blockierenFrage(name))) return;
    starten(async () => {
      const r = await (blockiert ? entblockenAktion(userId) : blockierenAktion(userId)).catch(() => ({ ok: false, text: t.keineVerbindung }));
      setE(r);
      if (r.ok) router.refresh();
    });
  };
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={los} data-blockieren={blockiert ? "aufheben" : "blockieren"}>
        {blockiert ? t.aufheben : t.blockieren}
      </button>
      {e && (
        <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role={e.ok ? "status" : "alert"}>
          {m(e.text)}
        </span>
      )}
    </span>
  );
}
