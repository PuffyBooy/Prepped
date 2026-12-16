"use client";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { UebungsKontext, type UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import type { Block } from "@/lib/bloecke";
import { fehlerGeuebtAktion, fehlerLoeschenAktion, fehlerSetAktion } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "../texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

/** Die offenen Fehler nochmal üben. Jede Aufgabe meldet sich; alles darin richtig → erledigt. */
export function FehlerUeben({ eintraege, fach = null }: { eintraege: { id: number; block: Block; titel: string }[]; /** Etappe 14: gefiltert auf ein Fach */ fach?: string | null }) {
  const t = TEXTE[useSprache()].fehlerTeile;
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
        <b>{t.zumWiederholen(eintraege.length, fach)}</b>
        <button type="button" className="knopf klein" onClick={() => setAktiv(true)}>
          {t.ueben(fach)}
        </button>
      </section>
    );
  }
  return (
    <section className="stapel">
      <div className="panel uebung-leiste">
        <b>{t.erledigt(erledigt.length, eintraege.length)}</b>
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setAktiv(false);
            router.refresh();
          }}
        >
          {t.fertig}
        </button>
      </div>
      <UebungsKontext.Provider value={kontext}>
        <BloeckeAnzeige bloecke={bloecke} materialien={{}} />
      </UebungsKontext.Provider>
    </section>
  );
}

export function FehlerLoeschen({ id }: { id: number }) {
  const t = TEXTE[useSprache()].fehlerTeile;
  const [laeuft, starten] = useTransition();
  return (
    <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(() => fehlerLoeschenAktion(id))}>
      {t.entfernen}
    </button>
  );
}

/** Knopf: Set aus den eigenen Fehlern bauen lassen (gezielt eine Fehlerart, oder Probe-Schularbeit für ein Fach) */
export function FehlerSetKnopf({ art, faecher, text, plus }: { art: string | null; faecher?: { slug: string; name: string }[]; text: string; /** Tooltip fürs Plus-Abzeichen (null = keins) */ plus?: string | null }) {
  const t = TEXTE[useSprache()].fehlerTeile;
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fach, setFach] = useState(faecher?.[0]?.slug ?? "");
  const [meldung, setMeldung] = useState<string | null>(null);
  return (
    <div className="reihe" style={{ gap: 8 }}>
      {faecher && faecher.length > 1 && (
        <Auswahl className="eingabe schmal" value={fach} onChange={(e) => setFach(e.target.value)} aria-label={t.fach}>
          {faecher.map((f) => (
            <option key={f.slug} value={f.slug}>
              {f.name}
            </option>
          ))}
        </Auswahl>
      )}
      <button
        type="button"
        className={`knopf klein${art ? " geist" : ""}`}
        disabled={laeuft}
        onClick={() =>
          starten(async () => {
            const r = await fehlerSetAktion(art, art ? null : fach);
            if (r.ok && r.id) router.push(`/uebungen/${r.id}`);
            else setMeldung(r.text);
          })
        }
      >
        {laeuft ? t.angelegt : text}
        {plus && !laeuft && <PlusAbzeichen titel={plus} />}
      </button>
      {meldung && <span className="meldung fehler klein">{m(meldung)}<KiZustimmenLink text={meldung} /></span>}
    </div>
  );
}
