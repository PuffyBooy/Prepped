"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { fehlerMeldenAktion } from "@/app/[fach]/[thema]/[bereich]/melden-aktion";
import "./fehler-melden.css";
import Ikon from "@/components/Ikon";

const TEXT_MAX = 1000;
const GRUENDE = [
  ["falsch", "Inhalt ist falsch"],
  ["unpassend", "Unpassend oder verletzend"],
  ["urheberrecht", "Urheberrecht verletzt"],
  ["anderes", "Etwas anderes"],
] as const;

/**
 * Etappe 4: Hinweis über Stoff, den die KI erstellt hat (thema_info.ki). Dezent, im Checklisten-Look unter der Leiste.
 */
export function KiHinweis() {
  return (
    <p className="ki-hinweis" role="note">
      <span className="ki-hinweis-punkt" aria-hidden />
      Von KI erstellt – kann Fehler enthalten.
    </p>
  );
}

/**
 * Etappe 4: Knopf „Fehler melden“ in der Leiste der Lernseite (nur, wenn der Schalter fehler_melden für die Person an ist –
 * das prüft app/[fach]/[thema]/[bereich]/page.tsx). Kleines Formular: Grund und Text. Thema, Seite und Gruppe bestimmt der
 * Server aus dem Pfad (lib/meldungen.ts). Danach: „Danke, wir schauen es uns an.“
 */
export default function FehlerMelden({ fach, thema, bereich }: { fach: string; thema: string; bereich: string }) {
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
      const r = await fehlerMeldenAktion(fach, thema, bereich, grund, text.trim()).catch(() => ({ ok: false, text: "Keine Verbindung. Bitte versuch es nochmal." }));
      setErgebnis(r);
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
        title="Fehler auf dieser Seite melden"
        onClick={() => {
          setOffen((o) => !o);
          if (ergebnis?.ok) setErgebnis(null);
        }}
      >
        <Ikon name="flagge" groesse={16} />
        <span className="fehler-melden-text">Fehler melden</span>
      </button>
      {offen && (
        <div ref={fenster} className="fehler-melden-fenster" role="dialog" aria-labelledby={titelId}>
          <div className="feedback-kopf">
            <b id={titelId}>Fehler melden</b>
            <button type="button" className="feedback-zu" aria-label="Schließen" onClick={zu}>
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
                <legend className="klein">Was stimmt nicht?</legend>
                {GRUENDE.map(([wert, name]) => (
                  <label key={wert} className="fehler-melden-grund">
                    <input type="radio" name="grund" value={wert} checked={grund === wert} onChange={() => setGrund(wert)} required />
                    <span>{name}</span>
                  </label>
                ))}
              </fieldset>
              <label className="klein" htmlFor={`${titelId}-text`}>
                {grund === "anderes" ? "Was ist dir aufgefallen?" : "Was genau? (freiwillig)"}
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
                placeholder="Zum Beispiel: In Aufgabe 3 ist das Ergebnis falsch."
              />
              <span className="leise klein" style={{ textAlign: "right" }}>
                {text.length}/{TEXT_MAX}
              </span>
              <p className="leise klein" style={{ margin: 0 }}>
                Mitgeschickt wird, welche Seite du meldest. Wir schauen es uns an und sagen dir in deinem Postfach Bescheid.
              </p>
              {ergebnis && !ergebnis.ok && (
                <p className="meldung fehler klein" role="alert">
                  {ergebnis.text}
                </p>
              )}
              <button type="submit" className="knopf" disabled={laeuft || !grund || (grund === "anderes" && !text.trim())}>
                {laeuft ? "Sendet …" : "Melden"}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
