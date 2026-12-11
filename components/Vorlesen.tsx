"use client";
import Auswahl from "@/components/Auswahl";
import { useEffect, useRef, useState } from "react";
import { deutscheStimme, sprechbar, stuecke } from "@/lib/browser/vorlesen";
import Ikon from "@/components/Ikon";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/tutor-texte";

/**
 * „Vorlesen“: liest den Text der Seite mit der Sprachausgabe des Geräts vor (nichts geht an einen fremden Dienst).
 * Gut zum Wiederholen nebenbei und für alle, die lieber zuhören.
 */
export default function Vorlesen({ text }: { text: string }) {
  const t = TEXTE[useSprache()].vorlesen;
  const [da, setDa] = useState(false);
  const [zustand, setZustand] = useState<"aus" | "spricht" | "pause">("aus");
  const [tempo, setTempo] = useState(1);
  const teile = useRef<string[]>([]);
  const pos = useRef(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- erst im Browser bekannt
    setDa(typeof window !== "undefined" && "speechSynthesis" in window && text.trim().length > 0);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [text]);

  if (!da) return null;

  const weiter = (t: number) => {
    if (pos.current >= teile.current.length) {
      setZustand("aus");
      return;
    }
    const u = new SpeechSynthesisUtterance(teile.current[pos.current]);
    u.lang = "de-AT";
    const v = deutscheStimme();
    if (v) u.voice = v;
    u.rate = t;
    u.onend = () => {
      pos.current++;
      weiter(t);
    };
    window.speechSynthesis.speak(u);
  };
  const start = () => {
    window.speechSynthesis.cancel();
    teile.current = stuecke(sprechbar(text));
    pos.current = 0;
    setZustand("spricht");
    weiter(tempo);
  };

  return (
    <span className="vorlesen">
      {zustand === "aus" ? (
        <button type="button" className="knopf geist klein" onClick={start} title={t.titel}>
          <Ikon name="lautsprecher" groesse={16} /> <span className="ausblenden-mobil">{t.vorlesen}</span>
        </button>
      ) : (
        <>
          {zustand === "spricht" ? (
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                window.speechSynthesis.pause();
                setZustand("pause");
              }}
              aria-label={t.pause}
            >
              ⏸
            </button>
          ) : (
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                window.speechSynthesis.resume();
                setZustand("spricht");
              }}
              aria-label={t.weiter}
            >
              ▶
            </button>
          )}
          <button
            type="button"
            className="knopf geist klein"
            onClick={() => {
              pos.current = teile.current.length;
              window.speechSynthesis.cancel();
              setZustand("aus");
            }}
            aria-label={t.stopp}
          >
            ⏹
          </button>
          <Auswahl className="eingabe klein-eingabe" style={{ flex: "none", width: 76 }} value={tempo} onChange={(e) => setTempo(Number(e.target.value))} aria-label={t.tempo}>
            <option value={0.8}>{t.tempoText(0.8)}</option>
            <option value={1}>1×</option>
            <option value={1.2}>{t.tempoText(1.2)}</option>
            <option value={1.5}>{t.tempoText(1.5)}</option>
          </Auswahl>
        </>
      )}
    </span>
  );
}
