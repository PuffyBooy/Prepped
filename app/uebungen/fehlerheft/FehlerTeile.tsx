"use client";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { UebungsKontext, type UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import type { Block } from "@/lib/bloecke";
import { fehlerGeuebtAktion, fehlerLoeschenAktion } from "../aktionen";

/** Die offenen Fehler nochmal üben. Jede Aufgabe meldet sich; alles darin richtig → erledigt. */
export function FehlerUeben({ eintraege }: { eintraege: { id: number; block: Block; titel: string }[] }) {
  const router = useRouter();
  const [aktiv, setAktiv] = useState(false);
  const [erledigt, setErledigt] = useState<number[]>([]);
  const puffer = useRef(new Map<number, boolean[]>());
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);

  const melden = useCallback((e: UebungsErgebnis) => {
    const id = Number(e.blockId.replace(/^fh-/, ""));
    if (!Number.isInteger(id)) return;
    puffer.current.set(id, [...(puffer.current.get(id) ?? []), e.richtig]);
    if (zeit.current) clearTimeout(zeit.current);
    zeit.current = setTimeout(() => {
      for (const [eintrag, liste] of puffer.current) {
        const ok = liste.every(Boolean);
        fehlerGeuebtAktion(eintrag, ok).catch(() => {});
        if (ok) setErledigt((x) => (x.includes(eintrag) ? x : [...x, eintrag]));
      }
      puffer.current = new Map();
    }, 400);
  }, []);
  const kontext = useMemo(() => ({ melden }), [melden]);
  const bloecke = useMemo(() => eintraege.map((e) => ({ ...e.block, id: `fh-${e.id}` }) as Block), [eintraege]);

  if (!aktiv) {
    return (
      <section className="panel uebung-leiste">
        <b>{eintraege.length === 1 ? "1 Aufgabe" : `${eintraege.length} Aufgaben`} zum Wiederholen</b>
        <button type="button" className="knopf klein" onClick={() => setAktiv(true)}>
          Meine Fehler üben
        </button>
      </section>
    );
  }
  return (
    <section className="stapel">
      <div className="panel uebung-leiste">
        <b>
          {erledigt.length} von {eintraege.length} erledigt
        </b>
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setAktiv(false);
            router.refresh();
          }}
        >
          Fertig
        </button>
      </div>
      <UebungsKontext.Provider value={kontext}>
        <BloeckeAnzeige bloecke={bloecke} materialien={{}} />
      </UebungsKontext.Provider>
    </section>
  );
}

export function FehlerLoeschen({ id }: { id: number }) {
  const [laeuft, starten] = useTransition();
  return (
    <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(() => fehlerLoeschenAktion(id))}>
      Entfernen
    </button>
  );
}
