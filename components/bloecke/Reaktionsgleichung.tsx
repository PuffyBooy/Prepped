"use client";

/**
 * Baustein „Reaktionsgleichung ausgleichen“ (Schalter reaktionsgleichung): Zahlen vor den Stoffen mit − / + (oder
 * tippen) ändern, die Tabelle zählt die Atome je Element links und rechts sofort mit (grün/rot), bei Ionen auch die
 * Ladung. Ausgeglichen mit den kleinsten ganzen Zahlen → grün mit Abhak-Moment (feiern nur mit Bewegung). „Tipp“ zeigt
 * das nächste unausgeglichene Element, danach „Lösung zeigen“. Prepped rechnet selbst (lib/chemie/ausgleichen.ts).
 * Ohne Schalter steht die Gleichung mit Lösung als Text da (reaktionText).
 */
import "./chemie.css";
import { useMemo, useRef, useState } from "react";
import { bilanz, gleichungLesen, koeffizientenTeiler, MAX_KOEFFIZIENT, naechsterTipp, type Gleichung } from "@/lib/chemie/ausgleichen";
import { gleichungText, reaktionErgebnis, reaktionText, type ReaktionBlock } from "@/lib/chemie/bausteine";
import { formelUnicode, ladungText, type Formel } from "@/lib/chemie/formel";
import { useSprache } from "@/components/SprachKontext";
import { HakenZeichen } from "@/components/wow/Haken";
import { abhakMoment, feiern } from "@/components/wow/feier";
import Md from "./Md";
import { useChemieAn } from "./chemie-kontext";
import { CHEMIE_TEXTE } from "./chemie-texte";

export function ReaktionBaustein({ b }: { b: ReaktionBlock }) {
  const { reaktion: an } = useChemieAn();
  const links = useMemo(() => (b.links ?? []).map((s) => s.trim()).filter(Boolean), [b.links]);
  const rechts = useMemo(() => (b.rechts ?? []).map((s) => s.trim()).filter(Boolean), [b.rechts]);
  const g = useMemo(() => gleichungLesen(links, rechts), [links, rechts]);
  const e = useMemo(() => reaktionErgebnis({ links, rechts }), [links, rechts]);
  if (!an || !g.ok || e.status !== "ok")
    return (
      <div className="fb-ersatz" data-ersatz="reaktionsgleichung">
        <Md text={reaktionText(b)} />
        {an && <NichtLoesbar />}
      </div>
    );
  return <ReaktionUebung key={JSON.stringify([links, rechts])} b={b} g={g.gleichung} loesung={e.koeffizienten} links={links} rechts={rechts} />;
}

function NichtLoesbar() {
  const t = CHEMIE_TEXTE[useSprache()].reaktion;
  return <p className="meldung fehler">{t.nichtLoesbar}</p>;
}

/** Formel mit tief- und hochgestellten Zahlen */
export function FormelAnzeige({ f, zustand }: { f: Formel; zustand?: boolean }) {
  return (
    <span className="rg-formel" aria-label={formelUnicode(f, zustand)}>
      <span aria-hidden>
        {f.stuecke.map((s, i) => (s.art === "tief" ? <sub key={i}>{s.t}</sub> : s.art === "hoch" ? <sup key={i}>{s.t}</sup> : <span key={i}>{s.t}</span>))}
        {zustand && f.zustand && <span className="rg-zustand">({f.zustand})</span>}
      </span>
    </span>
  );
}

function ReaktionUebung({ b, g, loesung, links, rechts }: { b: ReaktionBlock; g: Gleichung; loesung: number[]; links: string[]; rechts: string[] }) {
  const t = CHEMIE_TEXTE[useSprache()].reaktion;
  const stoffe = [...g.links, ...g.rechts];
  const [k, setK] = useState<number[]>(() => stoffe.map(() => 1));
  const [tipp, setTipp] = useState<string | null>(null);
  const [tippZeile, setTippZeile] = useState<string | null>(null);
  const [tipps, setTipps] = useState(0);
  const [loesungAn, setLoesungAn] = useState(false);
  const wurzel = useRef<HTMLElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const bi = bilanz(g, k);
  const fertig = bi.ausgeglichen && bi.kleinste;
  const offen = bi.zeilen.filter((z) => !z.ok).length + (bi.ladung && !bi.ladung.ok ? 1 : 0);

  const setze = (i: number, wert: number) => {
    const neu = k.map((x, j) => (j === i ? Math.max(1, Math.min(MAX_KOEFFIZIENT, Math.round(wert) || 1)) : x));
    setK(neu);
    setTipp(null);
    setTippZeile(null);
    const nb = bilanz(g, neu);
    if (nb.ausgeglichen && nb.kleinste && !fertig) {
      abhakMoment(status.current);
      feiern(status.current);
    }
  };
  const tippGeben = () => {
    const n = naechsterTipp(g, k);
    setTipps((x) => x + 1);
    if (!n) return;
    if ("element" in n) {
      const z = bi.zeilen.find((x) => x.element === n.element)!;
      setTipp(t.tippElement(n.element, z.links, z.rechts));
      setTippZeile(n.element);
    } else {
      setTipp(t.tippLadung(ladungAnzeige(bi.ladung!.links), ladungAnzeige(bi.ladung!.rechts)));
      setTippZeile("ladung");
    }
  };

  const stoff = (f: Formel, i: number) => {
    const name = formelUnicode(f);
    return (
      <div className="rg-stoff" key={i} data-stoff={i}>
        <div className="rg-zahl">
          <button type="button" className="rg-knopf" aria-label={t.minus(name)} disabled={k[i] <= 1} onClick={() => setze(i, k[i] - 1)}>
            −
          </button>
          <input
            type="number"
            inputMode="numeric"
            className="rg-koeffizient"
            min={1}
            max={MAX_KOEFFIZIENT}
            value={k[i]}
            aria-label={t.koeffizient(name)}
            data-koeffizient={i}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n) && n >= 1) setze(i, n);
            }}
          />
          <button type="button" className="rg-knopf" aria-label={t.plus(name)} disabled={k[i] >= MAX_KOEFFIZIENT} onClick={() => setze(i, k[i] + 1)}>
            +
          </button>
        </div>
        <FormelAnzeige f={f} zustand={b.zustaende} />
        {b.zustaende && f.zustand && <span className="sr-only">{t.zustand[f.zustand]}</span>}
      </div>
    );
  };

  return (
    <section ref={wurzel} className={`bk-uebung rg-baustein${fertig ? " fertig" : ""}`} data-fertig={fertig ? "" : undefined}>
      <header className="mol-kopf">
        <span className="mol-art">{t.marke}</span>
        {b.titel?.trim() && <h3>{b.titel}</h3>}
      </header>
      {b.text?.trim() && <Md text={b.text} />}
      <div className="rg-gleichung">
        {g.links.map((f, i) => (
          <span className="rg-teil" key={`l${i}`}>
            {i > 0 && <span className="rg-plus" aria-hidden>+</span>}
            {stoff(f, i)}
          </span>
        ))}
        <span className="rg-pfeil" role="img" aria-label={t.pfeil}>
          →
        </span>
        {g.rechts.map((f, i) => (
          <span className="rg-teil" key={`r${i}`}>
            {i > 0 && <span className="rg-plus" aria-hidden>+</span>}
            {stoff(f, g.links.length + i)}
          </span>
        ))}
      </div>

      <table className="rg-tabelle">
        <caption>{t.tabelle}</caption>
        <thead>
          <tr>
            <th scope="col">{t.element}</th>
            <th scope="col">{t.links}</th>
            <th scope="col">{t.rechts}</th>
            <th scope="col">
              <span className="sr-only">✓</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {bi.zeilen.map((z) => (
            <tr key={z.element} className={z.ok ? "ok" : "nein"} data-element={z.element} data-tipp={tippZeile === z.element ? "" : undefined}>
              <th scope="row">{z.element}</th>
              <td>{z.links}</td>
              <td>{z.rechts}</td>
              <td>
                <span aria-hidden>{z.ok ? "✓" : "✗"}</span>
                <span className="sr-only">{z.ok ? t.stimmt : t.stimmtNicht}</span>
              </td>
            </tr>
          ))}
          {bi.ladung && (
            <tr className={bi.ladung.ok ? "ok" : "nein"} data-element="ladung" data-tipp={tippZeile === "ladung" ? "" : undefined}>
              <th scope="row">{t.ladung}</th>
              <td>{ladungAnzeige(bi.ladung.links)}</td>
              <td>{ladungAnzeige(bi.ladung.rechts)}</td>
              <td>
                <span aria-hidden>{bi.ladung.ok ? "✓" : "✗"}</span>
                <span className="sr-only">{bi.ladung.ok ? t.stimmt : t.stimmtNicht}</span>
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div ref={status} className="rg-status" aria-live="polite" data-status={fertig ? "fertig" : bi.ausgeglichen ? "kuerzen" : "offen"}>
        {fertig ? (
          <p className="meldung ok rg-fertig">
            <span className="wow-haken-kasten rg-haken" aria-hidden>
              <HakenZeichen />
            </span>
            {t.ausgeglichen}
          </p>
        ) : bi.ausgeglichen ? (
          <p className="meldung rg-kuerzen">{t.kuerzen(koeffizientenTeiler(k))}</p>
        ) : (
          <p className="leise rg-offen">{t.offen(offen)}</p>
        )}
        {tipp && !fertig && <p className="meldung rg-tipp">{tipp}</p>}
        {loesungAn && <p className="meldung rg-loesung">{t.loesung(gleichungText(links, rechts, loesung, b.zustaende))}</p>}
      </div>

      <div className="reihe rg-knoepfe">
        {!fertig && (
          <button type="button" className="knopf geist klein" data-knopf="tipp" onClick={tippGeben}>
            {t.tipp}
          </button>
        )}
        {!fertig && tipps > 0 && !loesungAn && (
          <button type="button" className="knopf geist klein" data-knopf="loesung" onClick={() => setLoesungAn(true)}>
            {t.loesungZeigen}
          </button>
        )}
        <button
          type="button"
          className="knopf geist klein"
          data-knopf="zuruecksetzen"
          onClick={() => {
            setK(stoffe.map(() => 1));
            setTipp(null);
            setTippZeile(null);
            setLoesungAn(false);
          }}
        >
          {t.zuruecksetzen}
        </button>
      </div>
    </section>
  );
}

function ladungAnzeige(n: number): string {
  return n === 0 ? "0" : ladungText(n).replace(/^(\D)$/, "1$1");
}
