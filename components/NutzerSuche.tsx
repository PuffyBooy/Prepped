"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { NutzerTreffer } from "@/lib/nutzer-suche";
import { LEHRKRAFT_TEXTE } from "@/components/lehrkraft-texte";
import { useSprache } from "@/components/SprachKontext";

type Props = {
  /** Server-Funktion für die Suche */
  suchen: (q: string, art: "schueler" | "lehrkraft", ohne: string[]) => Promise<NutzerTreffer[]>;
  art: "schueler" | "lehrkraft";
  /** schon dabei – nicht anzeigen */
  ohne?: string[];
  platzhalter?: string;
  knopf: string;
  onWaehle: (t: NutzerTreffer) => void;
  gesperrt?: boolean;
};

/** Suchfeld mit Vorschlägen: Name, Benutzername, E-Mail oder #Nummer eintippen, dann anklicken (oder ↑ ↓ Enter). */
export default function NutzerSuche({ suchen, art, ohne = [], platzhalter, knopf, onWaehle, gesperrt }: Props) {
  const t = LEHRKRAFT_TEXTE[useSprache()].nutzerSuche;
  const [q, setQ] = useState("");
  const [treffer, setTreffer] = useState<NutzerTreffer[]>([]);
  const [offen, setOffen] = useState(false);
  const [markiert, setMarkiert] = useState(0);
  const [sucht, setSucht] = useState(false);
  const liste = useId();
  const nr = useRef(0);
  const ohneText = ohne.join(",");

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2 && !/^#?\d+$/.test(t)) return;
    const meine = ++nr.current;
    const zeit = setTimeout(async () => {
      setSucht(true);
      const r = await suchen(t, art, ohneText ? ohneText.split(",") : []).catch(() => []);
      if (meine !== nr.current) return;
      setTreffer(r);
      setMarkiert(0);
      setOffen(true);
      setSucht(false);
    }, 180);
    return () => clearTimeout(zeit);
  }, [q, art, ohneText, suchen]);

  function waehle(t: NutzerTreffer) {
    onWaehle(t);
    setQ("");
    setTreffer([]);
    setOffen(false);
  }

  const zuKurz = q.trim().length < 2 && !/^#?\d+$/.test(q.trim());
  return (
    <div className="nutzer-suche">
      <input
        className="eingabe"
        type="search"
        role="combobox"
        aria-expanded={offen && !zuKurz}
        aria-controls={liste}
        aria-label={platzhalter ?? t.label}
        placeholder={platzhalter ?? t.platzhalter}
        value={q}
        disabled={gesperrt}
        onChange={(e) => {
          const t = e.target.value.trim();
          setQ(e.target.value);
          setOffen(true);
          // bis die Antwort da ist „Sucht …“ zeigen, nicht „Niemand gefunden“
          if (t.length >= 2 || /^#?\d+$/.test(t)) setSucht(true);
        }}
        onFocus={() => setOffen(true)}
        onBlur={() => setTimeout(() => setOffen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setMarkiert((m) => Math.min(m + 1, treffer.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setMarkiert((m) => Math.max(m - 1, 0));
          } else if (e.key === "Enter" && treffer[markiert]) {
            e.preventDefault();
            waehle(treffer[markiert]);
          } else if (e.key === "Escape") setOffen(false);
        }}
      />
      {offen && !zuKurz && (
        <ul className="nutzer-treffer" id={liste} role="listbox">
          {sucht && <li className="leise klein">{t.sucht}</li>}
          {!sucht && treffer.length === 0 && <li className="leise klein">{t.niemand}</li>}
          {treffer.map((t, i) => (
            <li
              key={t.id}
              role="option"
              aria-selected={i === markiert}
              className={i === markiert ? "an" : undefined}
              onMouseDown={(e) => {
                e.preventDefault();
                waehle(t);
              }}
              // nur echte Mausbewegung markiert – eine Liste, die unter einer ruhenden Maus aufgeht, darf die Tastaturwahl nicht verstellen
              onMouseMove={() => setMarkiert(i)}
            >
              <span>
                <b>{t.name}</b> <span className="mono leise">#{t.nummer}</span>
                <small>
                  {t.benutzername}
                  {t.email ? ` · ${t.email}` : ""}
                  {t.klassen.length ? ` · ${t.klassen.join(", ")}` : ""}
                </small>
              </span>
              <span className="knopf klein geist">{knopf}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
