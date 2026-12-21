"use client";

/**
 * Baustein „Begriffsnetz“ / Concept-Map (Schalter begriffsnetz). Rechnungen und Layout in lib/begriffsnetz.ts.
 *   - Anzeige: Pfeile (SVG) mit Beschriftung, Begriffe als HTML-Kästen darüber (Text bricht sauber um)
 *   - breit = Layout quer, schmal (Handy) = dasselbe Layout gekippt (hochkant)
 *   - „Lücken-Begriffe“: Begriffe aus der Ablage per Ziehen ODER Antippen + Antippen (auch Tastatur: Tab, Enter) einsetzen
 *   - „Verbindung beschriften“: je Lücke eine Auswahl
 *   - Prüfen mit Rückmeldung je Lücke, „Lösung zeigen“, „Nochmal“
 * Ohne Schalter: „A – Verbindung → B“ als Text (netzAlsText).
 */
import Auswahl from "@/components/Auswahl";
import "./begriffsnetz.css";
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gemischt, type BegriffsnetzBlock } from "@/lib/bloecke";
import { FLAECHE, lueckenKanten, lueckenKnoten, netzAlsText, netzInFlaeche, netzPlaetze, netzSaeubern, netzStimmt, randPunkt, type NetzArt } from "@/lib/begriffsnetz";
import { useSprache } from "@/components/SprachKontext";
import Md from "./Md";
import { useBegriffsnetzAn } from "./karte-netz-kontext";
import { KARTE_NETZ_TEXTE } from "./karte-netz-texte";

export function BegriffsnetzBaustein({ b }: { b: BegriffsnetzBlock }) {
  const an = useBegriffsnetzAn();
  const s = useMemo(() => netzSaeubern(b), [b]);
  if (!an || s.knoten.length < 2)
    return (
      <div className="fb-ersatz" data-ersatz="begriffsnetz">
        <Md text={netzAlsText(b)} />
      </div>
    );
  return <NetzSpiel key={`${b.id}:${b.modus}:${JSON.stringify(s.knoten)}`} b={b} netz={s} />;
}

/** Breite des Bausteins beobachten → quer oder hochkant */
function useArt(ref: React.RefObject<HTMLElement | null>): NetzArt {
  const [art, setArt] = useState<NetzArt>("quer");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pruefen = () => setArt(el.clientWidth < 560 ? "hoch" : "quer");
    pruefen();
    const ro = new ResizeObserver(pruefen);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return art;
}

/** Ein Begriff wird gerade gezogen */
type Ziehen = { begriff: string; x: number; y: number; start: { x: number; y: number }; aktiv: boolean };

export function NetzSpiel({ b, netz: s }: { b: BegriffsnetzBlock; netz: BegriffsnetzBlock }) {
  const t = KARTE_NETZ_TEXTE[useSprache()].netz;
  const wurzel = useRef<HTMLElement>(null);
  const art = useArt(wurzel);
  const pfeilId = useId().replace(/:/g, "");
  const { b: B, kb, kh } = FLAECHE[art];
  const { plaetze } = useMemo(() => netzPlaetze(s), [s]);
  const { p: pos, hoehe: H } = useMemo(() => netzInFlaeche(plaetze, art), [plaetze, art]);
  const lk = useMemo(() => lueckenKnoten(s, b.modus), [s, b.modus]);
  const lv = useMemo(() => lueckenKanten(s, b.modus), [s, b.modus]);
  const lueckeNr = new Map(lk.map((x, i) => [x, i + 1]));
  const ablenker = useMemo(() => b.ablenker ?? [], [b.ablenker]);
  const vorrat = useMemo(() => gemischt([...new Set([...lk, ...ablenker.filter((a) => !s.knoten.some((k) => k.begriff === a))])], `${b.id}:begriffe`), [lk, ablenker, s.knoten, b.id]);
  const verbindungsWahl = useMemo(() => gemischt([...new Set([...lv.map((i) => s.kanten[i].text), ...ablenker])], `${b.id}:verbindungen`), [lv, ablenker, s.kanten, b.id]);

  const [belegt, setBelegt] = useState<Record<string, string>>({});
  const [kantenWahl, setKantenWahl] = useState<Record<number, string>>({});
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [geprueft, setGeprueft] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [ziehen, setZiehen] = useState<Ziehen | null>(null);
  const gezogen = useRef(false);

  const imSpiel = new Set(Object.values(belegt));
  const ablage = vorrat.filter((x) => !imSpiel.has(x));
  const uebung = lk.length > 0 || lv.length > 0;
  const anzahl = lk.length + lv.length;
  const richtigeK = lk.filter((x) => netzStimmt(belegt[x], x)).length;
  const richtigeV = lv.filter((i) => netzStimmt(kantenWahl[i], s.kanten[i].text)).length;

  const einsetzen = (luecke: string, begriff: string) => {
    setBelegt((alt) => {
      const neu = Object.fromEntries(Object.entries(alt).filter(([, v]) => v !== begriff));
      neu[luecke] = begriff;
      return neu;
    });
    setGewaehlt(null);
    setHinweis("");
  };
  const lueckeAntippen = (luecke: string) => {
    if (geprueft) return;
    if (gewaehlt) einsetzen(luecke, gewaehlt);
    else if (belegt[luecke])
      setBelegt((alt) => {
        const neu = { ...alt };
        delete neu[luecke];
        return neu;
      });
  };

  // Ziehen mit Maus, Finger oder Stift (Pointer-Events: geht auch am Handy); ohne Bewegung = Antippen (onClick)
  const ziehStart = (e: ReactPointerEvent<HTMLButtonElement>, begriff: string) => {
    if (geprueft || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gezogen.current = false;
    setZiehen({ begriff, x: e.clientX, y: e.clientY, start: { x: e.clientX, y: e.clientY }, aktiv: false });
  };
  const ziehBewegen = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!ziehen) return;
    const aktiv = ziehen.aktiv || Math.hypot(e.clientX - ziehen.start.x, e.clientY - ziehen.start.y) > 6;
    setZiehen({ ...ziehen, x: e.clientX, y: e.clientY, aktiv });
  };
  const ziehEnde = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!ziehen) return;
    if (ziehen.aktiv) {
      gezogen.current = true;
      const ziel = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.luecke !== undefined) as HTMLElement | undefined;
      if (ziel?.dataset.luecke) einsetzen(ziel.dataset.luecke, ziehen.begriff);
    }
    setZiehen(null);
  };

  const prozent = (x: number, gesamt: number) => `${(x / gesamt) * 100}%`;
  const kantenGeo = s.kanten.map((k) => {
    const a = pos.get(k.von)!, z = pos.get(k.nach)!;
    const p1 = randPunkt(a, z, kb, kh, 2);
    const p2 = randPunkt(z, a, kb, kh, 5);
    return { p1, p2, m: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } };
  });

  return (
    <section ref={wurzel} className="bk-uebung bn-baustein" data-art={art} data-modus={b.modus} data-geprueft={geprueft ? "" : undefined}>
      <div className="bn-kopf">
        <span className="bn-marke">{t.marke}</span>
        {b.titel && <h3>{b.titel}</h3>}
      </div>
      {b.text.trim() && <Md text={b.text} />}

      <div className="bn-flaeche" style={{ aspectRatio: `${B} / ${H}` }} role="group" aria-label={t.bildLabel(b.titel, s.knoten.length, s.kanten.length)}>
        <svg className="bn-svg" viewBox={`0 0 ${B} ${H}`} aria-hidden preserveAspectRatio="none">
          <defs>
            <marker id={`bn-pfeil-${pfeilId}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="bn-spitze" />
            </marker>
          </defs>
          {kantenGeo.map((g, i) => (
            <line key={i} className="bn-kante" x1={g.p1.x} y1={g.p1.y} x2={g.p2.x} y2={g.p2.y} markerEnd={`url(#bn-pfeil-${pfeilId})`} />
          ))}
        </svg>
        {s.kanten.map((k, i) => {
          const g = kantenGeo[i];
          const stil = { left: prozent(g.m.x, B), top: prozent(g.m.y, H) };
          const nr = lv.indexOf(i);
          if (nr < 0)
            return k.text ? (
              <span key={i} className="bn-label" style={stil} aria-hidden>
                {k.text}
              </span>
            ) : null;
          const ok = netzStimmt(kantenWahl[i], k.text);
          return (
            <span key={i} className={`bn-label bn-label-luecke${geprueft ? (ok ? " richtig" : " falsch") : ""}`} style={stil} data-kante={i}>
              <Auswahl className="eingabe" value={kantenWahl[i] ?? ""} disabled={geprueft} aria-label={t.verbindungWahl(k.von, k.nach)} aria-invalid={geprueft && !ok ? true : undefined} onChange={(e) => (setKantenWahl((w) => ({ ...w, [i]: e.target.value })), setHinweis(""))}>
                <option value="">{t.waehlen}</option>
                {verbindungsWahl.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </Auswahl>
              {geprueft && !ok && <span className="bn-loesung">{t.richtigIst(k.text)}</span>}
            </span>
          );
        })}
        {s.knoten.map((k) => {
          const p = pos.get(k.begriff)!;
          const stil = { left: prozent(p.x - kb / 2, B), top: prozent(p.y - kh / 2, H), width: prozent(kb, B), height: prozent(kh, H) };
          const nr = lueckeNr.get(k.begriff);
          if (!nr)
            return (
              <div key={k.begriff} className="bn-knoten" style={stil} data-begriff={k.begriff}>
                <span>{k.begriff}</span>
              </div>
            );
          const drin = belegt[k.begriff];
          const ok = netzStimmt(drin, k.begriff);
          const ueber = ziehen?.aktiv && document.elementsFromPoint(ziehen.x, ziehen.y).some((el) => el instanceof HTMLElement && el.dataset.luecke === k.begriff);
          return (
            <button
              key={k.begriff}
              type="button"
              className={`bn-knoten bn-luecke${drin ? " belegt" : ""}${gewaehlt ? " bereit" : ""}${ueber ? " ueber" : ""}${geprueft ? (ok ? " richtig" : " falsch") : ""}`}
              style={stil}
              data-luecke={k.begriff}
              data-nr={nr}
              aria-label={drin ? t.belegt(nr, drin) : t.leer(nr)}
              aria-invalid={geprueft && !ok ? true : undefined}
              disabled={geprueft}
              onClick={() => lueckeAntippen(k.begriff)}
            >
              <span>{drin || <span className="bn-nr" aria-hidden>{nr}</span>}</span>
              {geprueft && !ok && <span className="bn-loesung">{t.richtigIst(k.begriff)}</span>}
            </button>
          );
        })}
      </div>

      {lk.length > 0 && (
        <div className="bn-ablage">
          <span className="klein">
            <b>{t.ablage}</b> – {t.ablageHinweis}
          </span>
          <div className="bn-chips" role="group" aria-label={t.ablage}>
            {ablage.map((x) => (
              <button
                key={x}
                type="button"
                className={`bn-chip${gewaehlt === x ? " gewaehlt" : ""}${ziehen?.aktiv && ziehen.begriff === x ? " zieht" : ""}`}
                aria-pressed={gewaehlt === x}
                data-chip={x}
                disabled={geprueft}
                onPointerDown={(e) => ziehStart(e, x)}
                onPointerMove={ziehBewegen}
                onPointerUp={ziehEnde}
                onPointerCancel={() => setZiehen(null)}
                onClick={() => {
                  if (gezogen.current) {
                    gezogen.current = false;
                    return;
                  }
                  setGewaehlt(gewaehlt === x ? null : x);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <span className="sr-only" role="status">
            {gewaehlt ? t.gewaehlt(gewaehlt) : ""}
          </span>
        </div>
      )}
      {ziehen?.aktiv && (
        <span className="bn-chip bn-geist" style={{ left: ziehen.x, top: ziehen.y }} aria-hidden>
          {ziehen.begriff}
        </span>
      )}

      {uebung && (
        <div className="reihe bn-knoepfe">
          {geprueft ? (
            <>
              <b className="bn-ergebnis" role="status" data-richtig={richtigeK + richtigeV}>
                {richtigeK + richtigeV === anzahl ? t.allesRichtig : t.richtigVon(richtigeK + richtigeV, anzahl)}
              </b>
              {richtigeK + richtigeV < anzahl && (
                <button
                  type="button"
                  className="knopf geist klein"
                  onClick={() => {
                    setBelegt(Object.fromEntries(lk.map((x) => [x, x])));
                    setKantenWahl(Object.fromEntries(lv.map((i) => [i, s.kanten[i].text])));
                  }}
                >
                  {t.loesungZeigen}
                </button>
              )}
              <button
                type="button"
                className="knopf geist klein"
                onClick={() => {
                  setBelegt({});
                  setKantenWahl({});
                  setGeprueft(false);
                  setGewaehlt(null);
                }}
              >
                {t.nochmal}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="knopf klein"
                data-knopf="pruefen"
                onClick={() => {
                  if (!Object.keys(belegt).length && !Object.values(kantenWahl).some(Boolean)) setHinweis(t.zuerst);
                  else setGeprueft(true);
                }}
              >
                {t.pruefen}
              </button>
              {hinweis && (
                <span className="meldung fehler" role="status">
                  {hinweis}
                </span>
              )}
            </>
          )}
        </div>
      )}

      {/* für Screenreader: das Netz als Liste (Lücken bleiben Lücken) */}
      <ul className="sr-only">
        {s.kanten.map((k, i) => {
          const name = (x: string) => (lueckeNr.has(x) ? belegt[x] || t.leer(lueckeNr.get(x)!) : x);
          return <li key={i}>{`${name(k.von)} – ${lv.includes(i) ? kantenWahl[i] || "?" : k.text || "…"} → ${name(k.nach)}`}</li>;
        })}
      </ul>
    </section>
  );
}
