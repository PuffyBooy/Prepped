"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Ikon, { type IkonName } from "@/components/Ikon";
import Kaestchen from "@/components/wow/Kaestchen";
import "@/components/wow/tutor.css";
import { ERKLAER_PLAN, MUENDLICH_ALLGEMEIN, START_FRAGE, UEBUNGSFRAGEN_ALLGEMEIN } from "@/lib/tutor-start";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";

/** Wechselnde Beispiele im leeren Feld – zeigen, was der Tutor kann */
const BEISPIELE = ["z. B. „Stell mir 5 Fragen zu …“", "„Was kommt bei der nächsten Schularbeit?“", "„Prüf meine Rechnung“ (mit Foto)", "„Frag mich mündlich ab“"];
const WECHSEL_MS = 3500;

/** Dieselben Schnellstarts wie in der Tutor-Begrüßung (components/Tutor.tsx) */
const SCHNELL: { text: string; ikon: IkonName; frage: string }[] = [
  { text: "Übungsfragen", ikon: "ziel", frage: UEBUNGSFRAGEN_ALLGEMEIN },
  { text: "Mündlich prüfen", ikon: "mikrofon", frage: MUENDLICH_ALLGEMEIN },
  { text: "Was kommt als Nächstes?", ikon: "kalender", frage: ERKLAER_PLAN },
];

const BEWEGUNG = "(prefers-reduced-motion: reduce)";
function useWenigBewegung() {
  return useSyncExternalStore(
    (melden) => {
      const m = window.matchMedia(BEWEGUNG);
      m.addEventListener("change", melden);
      return () => m.removeEventListener("change", melden);
    },
    () => window.matchMedia(BEWEGUNG).matches,
    () => true,
  );
}

/** Eingabefeld auf der Startseite: Frage tippen → Tutor-Seite öffnet sich und schickt sie ab. */
export default function StartFrage({ vorschlaege }: { vorschlaege: string[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [fokus, setFokus] = useState(false);
  const [nr, setNr] = useState(0);
  const ruhig = useWenigBewegung();
  // Idee 3: die Figur im Feld denkt beim Tippen mit und wird nach kurzer Pause wieder ruhig
  const [denkt, setDenkt] = useState(false);
  const ruhe = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(ruhe.current), []);
  const wechseln = !ruhig && !fokus && !text;
  useEffect(() => {
    if (!wechseln) return;
    const t = setInterval(() => setNr((n) => (n + 1) % BEISPIELE.length), WECHSEL_MS);
    return () => clearInterval(t);
  }, [wechseln]);
  const los = (frage: string) => {
    const f = frage.trim().slice(0, 2000);
    if (!f) return router.push("/tutor?neu=1");
    try {
      sessionStorage.setItem(START_FRAGE, f);
    } catch {}
    router.push("/tutor?neu=1");
  };
  return (
    <form
      className="start-frage"
      onSubmit={(e) => {
        e.preventDefault();
        los(text);
      }}
    >
      <label htmlFor="start-frage" className="sr-only">
        Frag den Tutor – zu deinem ganzen Stoff
      </label>
      <div className="start-frage-feld">
        <span className="ikon-kachel tinte ohne-wow" aria-hidden>
          <Ikon name="tutor" />
        </span>
        <span className="wt-figur nur-wow" aria-hidden>
          <Kaestchen zustand={denkt ? "denkt" : "ruhig"} groesse={38} />
        </span>
        <input
          id="start-frage"
          className="eingabe"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setDenkt(true);
            clearTimeout(ruhe.current);
            ruhe.current = setTimeout(() => setDenkt(false), 1100);
          }}
          onFocus={() => setFokus(true)}
          onBlur={() => {
            setFokus(false);
            clearTimeout(ruhe.current);
            setDenkt(false);
          }}
          placeholder={ruhig ? BEISPIELE[0] : BEISPIELE[nr]}
          autoComplete="off"
        />
        <button type="submit" className="knopf">
          Fragen
        </button>
      </div>
      {/* Schalter „mitdenken“: so sieht die getippte Mathe aus */}
      <FormelVorschau text={text} />
      <div className="start-frage-vorschlaege">
        {SCHNELL.map((s) => (
          <button key={s.text} type="button" className="start-chip" onClick={() => los(s.frage)}>
            <Ikon name={s.ikon} groesse={16} />
            {s.text}
          </button>
        ))}
        {vorschlaege.map((v) => (
          <button key={v} type="button" className="start-chip" onClick={() => los(v)}>
            {v}
          </button>
        ))}
      </div>
    </form>
  );
}
