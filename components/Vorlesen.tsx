"use client";
import Auswahl from "@/components/Auswahl";
import { useEffect, useRef, useState } from "react";

/** Formeln und Markdown so umschreiben, dass die Sprachausgabe sie halbwegs sinnvoll liest */
function sprechbar(text: string) {
  return text
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1 durch $2")
    .replace(/\\sqrt\{([^{}]*)\}/g, "Wurzel aus $1")
    .replace(/\^\{?2\}?/g, " hoch 2")
    .replace(/\^\{?3\}?/g, " hoch 3")
    .replace(/\^\{([^{}]*)\}/g, " hoch $1")
    .replace(/\\cdot|\\times/g, " mal ")
    .replace(/\\int/g, "Integral ")
    .replace(/\\(pi|alpha|beta|gamma|Delta|delta)/g, " $1 ")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}$\\*#_|]/g, " ")
    .replace(/\s*=\s*/g, " gleich ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** In Stücke an Satzgrenzen teilen (manche Browser brechen lange Texte sonst ab) */
function stuecke(text: string) {
  const saetze = text.split(/(?<=[.!?:])\s+|\n+/).filter((s) => s.trim());
  const aus: string[] = [];
  let akt = "";
  for (const s of saetze) {
    if ((akt + " " + s).length > 220 && akt) {
      aus.push(akt);
      akt = s;
    } else akt = akt ? `${akt} ${s}` : s;
  }
  if (akt) aus.push(akt);
  return aus;
}

/**
 * „Vorlesen“: liest den Text der Seite mit der Sprachausgabe des Geräts vor (nichts geht an einen fremden Dienst).
 * Gut zum Wiederholen nebenbei und für alle, die lieber zuhören.
 */
export default function Vorlesen({ text }: { text: string }) {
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

  const stimme = () => {
    const stimmen = window.speechSynthesis.getVoices();
    return stimmen.find((v) => v.lang === "de-AT") ?? stimmen.find((v) => v.lang.startsWith("de"));
  };
  const weiter = (t: number) => {
    if (pos.current >= teile.current.length) {
      setZustand("aus");
      return;
    }
    const u = new SpeechSynthesisUtterance(teile.current[pos.current]);
    u.lang = "de-AT";
    const v = stimme();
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
        <button type="button" className="knopf geist klein" onClick={start} title="Seite vorlesen lassen">
          🔊 <span className="ausblenden-mobil">Vorlesen</span>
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
              aria-label="Pause"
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
              aria-label="Weiter"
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
            aria-label="Stopp"
          >
            ⏹
          </button>
          <Auswahl className="eingabe klein-eingabe" style={{ flex: "none", width: 76 }} value={tempo} onChange={(e) => setTempo(Number(e.target.value))} aria-label="Tempo">
            <option value={0.8}>0,8×</option>
            <option value={1}>1×</option>
            <option value={1.2}>1,2×</option>
            <option value={1.5}>1,5×</option>
          </Auswahl>
        </>
      )}
    </span>
  );
}
