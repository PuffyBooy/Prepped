"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LEHRKRAFT_TEXTE } from "@/components/lehrkraft-texte";
import { useSprache } from "@/components/SprachKontext";

export type SchulFilterOption = { id: number; name: string; ort: string; kurzId: string; anzahl: number };

type Wahl = { wert: string; titel: string; unter: string };

/**
 * Etappe 8: gemeinsamer Schul-Filter für Admin-Listen (Personen, Pläne, Feedback, Einladungen). Knopf mit der aktuellen
 * Wahl, darunter ein Suchfeld (Name, Ort oder S-ID) mit Liste: „Alle Schulen“, „Ohne Schule“, dann die Schulen.
 * Die Wahl landet in der Adresse (?schule=<id> bzw. ?schule=ohne, lib/schul-filter.ts); die Seitenzahl fällt weg.
 */
export default function SchulFilter({ schulen, wert, param = "schule", ohne = true }: { schulen: SchulFilterOption[]; wert: string; param?: string; ohne?: boolean }) {
  const tx = LEHRKRAFT_TEXTE[useSprache()].schulFilter;
  const router = useRouter();
  const pfad = usePathname();
  const sp = useSearchParams();
  const eigeneId = useId();
  const liste = `${eigeneId}-liste`;
  const [offen, setOffen] = useState(false);
  const [q, setQ] = useState("");
  const [markiert, setMarkiert] = useState(0);
  const feld = useRef<HTMLInputElement>(null);
  const rahmen = useRef<HTMLDivElement>(null);

  const alle: Wahl[] = [
    { wert: "", titel: tx.alle, unter: "" },
    ...(ohne ? [{ wert: "ohne", titel: tx.ohne, unter: "" }] : []),
    ...schulen.map((s) => ({ wert: String(s.id), titel: s.name, unter: [s.ort, `S-${s.kurzId}`, `${s.anzahl}`].filter(Boolean).join(" · ") })),
  ];
  const t = q.trim().toLowerCase();
  const treffer = t ? alle.filter((w) => w.wert && `${w.titel} ${w.unter}`.toLowerCase().includes(t)) : alle;
  const aktuell = alle.find((w) => w.wert === wert) ?? alle[0];

  useEffect(() => {
    if (!offen) return;
    setTimeout(() => feld.current?.focus(), 0);
    const zu = (e: MouseEvent) => {
      if (rahmen.current && !rahmen.current.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener("mousedown", zu);
    return () => document.removeEventListener("mousedown", zu);
  }, [offen]);

  function waehle(w: Wahl) {
    setOffen(false);
    setQ("");
    const n = new URLSearchParams(sp.toString());
    if (w.wert) n.set(param, w.wert);
    else n.delete(param);
    n.delete("seite");
    const text = n.toString();
    router.push(text ? `${pfad}?${text}` : pfad, { scroll: false });
  }

  return (
    <div className="nutzer-suche" ref={rahmen} style={{ maxWidth: 360 }} data-schul-filter={wert || "alle"}>
      <button type="button" className={`knopf klein${wert ? "" : " geist"}`} aria-haspopup="listbox" aria-expanded={offen} onClick={() => setOffen((o) => !o)}>
        {tx.knopf(aktuell.titel)}
      </button>
      {offen && (
        <div className="nutzer-treffer stapel" style={{ gap: 6 }}>
          <input
            ref={feld}
            className="eingabe"
            type="search"
            role="combobox"
            aria-label={tx.suchen}
            aria-expanded
            aria-controls={liste}
            aria-activedescendant={treffer[markiert] ? `${liste}-${markiert}` : undefined}
            placeholder={tx.platzhalter}
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setMarkiert(0);
            }}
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
          <ul id={liste} role="listbox" aria-label={tx.schulen} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 2 }}>
            {treffer.length === 0 && (
              <li className="leise klein" role="presentation">
                {tx.keine}
              </li>
            )}
            {treffer.map((w, i) => (
              <li
                key={w.wert || "alle"}
                id={`${liste}-${i}`}
                role="option"
                aria-selected={w.wert === wert}
                className={i === markiert ? "an" : undefined}
                data-wert={w.wert || "alle"}
                onMouseDown={(e) => {
                  e.preventDefault();
                  waehle(w);
                }}
                // nur echte Mausbewegung markiert – eine Liste, die unter einer ruhenden Maus aufgeht, darf die Tastaturwahl nicht verstellen
                onMouseMove={() => setMarkiert(i)}
              >
                <span>
                  <b>{w.titel}</b>
                  {w.unter && <small>{w.unter}</small>}
                </span>
                {w.wert === wert && <span aria-hidden>✓</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
