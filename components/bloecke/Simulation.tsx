"use client";

/**
 * Simulationen zum Ausprobieren (Schalter simulationen): Baustein „simulation“ einer Lernseite und die großen
 * Simulationen der Galerie /uebungen/simulationen. Die Modelle (Formeln, Kennwerte, Animation) stehen in
 * lib/simulationen.ts – hier nur Anzeige und Bedienung:
 *   - je Parameter ein Regler und ein Zahlenfeld (Komma oder Punkt), der Graph ändert sich beim Ziehen sofort
 *   - „Kurve merken“: die gemerkte Einstellung bleibt blass im Graphen, ihre Kennwerte stehen daneben
 *   - Animation mit Start/Stopp; startet von selbst nur einmal, wenn sie ins Bild kommt – nie bei „Bewegung
 *     reduzieren“ (Konto) bzw. prefers-reduced-motion
 *   - optional eine Ablese-Frage mit „Prüfen“ (bewusst nicht im Fehlerheft: es geht ums Ausprobieren)
 * Ohne Schalter steht der Baustein als kurzer Text da (simulationText in lib/bloecke.ts).
 */
import "./simulation.css";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { simulationFrage, simulationText, type SimulationBlock } from "@/lib/bloecke";
import {
  achsenBereich,
  kennwertText,
  parameterText,
  SIM_FACH_NAME,
  simAntwortStimmt,
  simLoesungText,
  simModell,
  simStartwerte,
  simWertSauber,
  simZahlLesen,
  zahlDe,
  type Punkt,
  type SimErgebnis,
  type SimModell,
  type SimParameter,
  type SimSzene,
  type SimWerte,
} from "@/lib/simulationen";
import { useSprache } from "@/components/SprachKontext";
import Md from "./Md";
import { useSimulationenAn } from "./simulation-kontext";
import { SIM_TEXTE } from "./simulation-texte";

const FARBEN = ["var(--sim-1)", "var(--sim-2)", "var(--sim-3)", "var(--sim-4)"];

/** Darf sich von selbst etwas bewegen? Konto-Einstellung „Bewegung reduzieren“ (data-bewegung) vor der Geräte-Einstellung */
export function autoplayErlaubt(): boolean {
  if (typeof window === "undefined") return false;
  const wahl = document.documentElement.dataset.bewegung;
  if (wahl === "ruhig") return false;
  if (wahl === "voll") return true;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Baustein auf der Lernseite: mit Schalter interaktiv, sonst als Text */
export function SimulationBaustein({ b }: { b: SimulationBlock }) {
  const an = useSimulationenAn();
  const m = simModell(b.modell);
  if (!an || !m)
    return (
      <div className="fb-ersatz" data-ersatz="simulation">
        <Md text={simulationText(b)} />
      </div>
    );
  return <SimulationSpiel key={`${m.id}:${JSON.stringify(b.start ?? {})}`} modell={m} titel={b.titel} text={b.text} start={b.start} frage={simulationFrage(b)} />;
}

type Frage = { frage: string; antwort: number; toleranz: number; einheit: string };

export function SimulationSpiel({ modell: m, titel, text, start, frage, gross = false, autoplay = true }: { modell: SimModell; titel?: string; text?: string; start?: Record<string, number>; frage?: Frage | null; gross?: boolean; autoplay?: boolean }) {
  const t = SIM_TEXTE[useSprache()];
  const startWerte = useMemo(() => simStartwerte(m, start), [m, start]);
  const [werte, setWerte] = useState<SimWerte>(startWerte);
  const [gemerkt, setGemerkt] = useState<{ werte: SimWerte; ergebnis: SimErgebnis } | null>(null);
  const ergebnis = useMemo(() => m.rechnen(werte), [m, werte]);
  const anim = ergebnis.animation;
  const wurzel = useRef<HTMLElement>(null);
  const [zeit, setZeit] = useState<number | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const zeitRef = useRef(0);
  const dauerRef = useRef(anim?.dauer ?? 0);
  const tempoRef = useRef(anim?.tempo ?? 1);
  useEffect(() => {
    dauerRef.current = anim?.dauer ?? 0;
    tempoRef.current = anim?.tempo ?? 1;
  }, [anim]);

  // Animation: eigene Uhr mit requestAnimationFrame; endet am Ende der Dauer
  useEffect(() => {
    if (!laeuft) return;
    let vorher: number | null = null;
    let id = 0;
    const schritt = (jetzt: number) => {
      if (vorher !== null) zeitRef.current += ((jetzt - vorher) / 1000) * tempoRef.current;
      vorher = jetzt;
      if (zeitRef.current >= dauerRef.current) {
        zeitRef.current = dauerRef.current;
        setZeit(dauerRef.current);
        setLaeuft(false);
        return;
      }
      setZeit(zeitRef.current);
      id = requestAnimationFrame(schritt);
    };
    id = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(id);
  }, [laeuft]);

  // einmal von selbst abspielen, wenn die Simulation ins Bild kommt (nicht bei reduzierter Bewegung)
  const hatAnim = Boolean(anim);
  useEffect(() => {
    if (!autoplay || !hatAnim || !wurzel.current || !autoplayErlaubt() || typeof IntersectionObserver === "undefined") return;
    const el = wurzel.current;
    const beob = new IntersectionObserver(
      (eintraege) => {
        if (eintraege.some((e) => e.isIntersecting)) {
          beob.disconnect();
          zeitRef.current = 0;
          setLaeuft(true);
        }
      },
      { threshold: 0.4 },
    );
    beob.observe(el);
    return () => beob.disconnect();
  }, [autoplay, hatAnim]);

  const starten = () => {
    if (zeitRef.current >= dauerRef.current - 1e-6) zeitRef.current = 0;
    setLaeuft(true);
  };
  const setze = (name: string, wert: number) => setWerte((w) => ({ ...w, [name]: wert }));

  // kurzer Text für Screenreader, wenn die Werte eine Weile ruhig sind (nicht bei jedem Schritt des Reglers)
  const [ansage, setAnsage] = useState("");
  const erstesMal = useRef(true);
  useEffect(() => {
    if (erstesMal.current) {
      erstesMal.current = false;
      return;
    }
    const z = setTimeout(() => setAnsage(t.status(ergebnis.kennwerte.slice(0, 2).map((k) => `${k.name} ${kennwertText(k)}`).join(", "))), 700);
    return () => clearTimeout(z);
  }, [ergebnis, t]);

  const zeigeZeit = zeit !== null && anim ? Math.min(zeit, anim.dauer) : null;
  const szene = anim?.szene ? anim.szene(zeigeZeit ?? 0) : null;
  const ueberschrift = titel?.trim() || m.name;

  return (
    <section ref={wurzel} className={`bk-uebung sim-baustein${gross ? " sim-gross" : ""}`} data-sim={m.id} data-gemerkt={gemerkt ? "" : undefined}>
      <header className="sim-kopf">
        <span className="sim-art">
          {t.marke} · {SIM_FACH_NAME[m.fach]}
        </span>
        <h3>{ueberschrift}</h3>
      </header>
      <Md text={text?.trim() || m.kurz} />

      <div className={`sim-flaechen${szene ? " mit-szene" : ""}`}>
        <Graph m={m} ergebnis={ergebnis} alt={gemerkt?.ergebnis ?? null} marke={zeigeZeit !== null && anim ? anim.punkt(zeigeZeit) : null} label={t.graph(m.name, m.y.name, m.x.name)} />
        {szene && <Szene s={szene} label={t.szene(m.name)} />}
      </div>

      {(ergebnis.kurven.length > 1 || gemerkt) && (
        <ul className="sim-legende">
          {ergebnis.kurven.map((k, i) => (
            <li key={i}>
              <svg width="26" height="10" aria-hidden>
                <line x1="1" y1="5" x2="25" y2="5" stroke={FARBEN[(k.farbe ?? 0) % FARBEN.length]} strokeWidth="3" strokeDasharray={k.gestrichelt ? "5 4" : undefined} />
              </svg>
              {k.name}
            </li>
          ))}
          {gemerkt && (
            <li className="leise">
              <svg width="26" height="10" aria-hidden>
                <line x1="1" y1="5" x2="25" y2="5" stroke={FARBEN[0]} strokeWidth="3" opacity="0.35" />
              </svg>
              {t.gemerktHinweis}
            </li>
          )}
        </ul>
      )}

      <div className="sim-unten">
        <fieldset className="sim-regler">
          <legend className="sim-titel">{t.regler}</legend>
          {m.parameter.map((q) => (
            <Regler key={q.name} q={q} wert={werte[q.name]} setze={(w) => setze(q.name, w)} feldName={t.wertFeld(q.label)} />
          ))}
        </fieldset>
        <div className="sim-ergebnis">
          <b className="sim-titel">{t.ergebnis}</b>
          <dl className="sim-kennwerte">
            {ergebnis.kennwerte.map((k, i) => (
              <div key={i} className="sim-kennwert">
                <dt>{k.name}</dt>
                <dd data-kennwert={i}>
                  {kennwertText(k)}
                  {gemerkt && gemerkt.ergebnis.kennwerte[i] && (
                    <small className="sim-vorher" data-vorher={i}>
                      {t.vorher}: {kennwertText(gemerkt.ergebnis.kennwerte[i])}
                    </small>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="sr-only" role="status" aria-live="polite">
            {ansage}
          </p>
        </div>
      </div>

      <div className="reihe sim-knoepfe">
        <button type="button" className="knopf klein" data-knopf="merken" onClick={() => setGemerkt({ werte, ergebnis })}>
          {gemerkt ? t.neuMerken : t.merken}
        </button>
        {gemerkt && (
          <button type="button" className="knopf geist klein" onClick={() => setGemerkt(null)}>
            {t.vergessen}
          </button>
        )}
        {anim && (
          <button type="button" className="knopf geist klein" data-knopf="animation" aria-pressed={laeuft} onClick={() => (laeuft ? setLaeuft(false) : starten())}>
            {laeuft ? `■ ${t.stopp}` : `▶ ${zeigeZeit !== null && zeigeZeit >= anim.dauer - 1e-6 ? t.nochmal : t.start}`}
          </button>
        )}
        {anim && zeigeZeit !== null && <span className="sim-zeit mono">{t.zeit(zahlDe(zeigeZeit, 1))}</span>}
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setWerte(startWerte);
            setLaeuft(false);
            setZeit(null);
            zeitRef.current = 0;
          }}
        >
          {t.zuruecksetzen}
        </button>
      </div>

      {frage && <AbleseFrage f={frage} />}
    </section>
  );
}

/* ------------------------------ Regler ------------------------------ */

export function Regler({ q, wert, setze, feldName }: { q: SimParameter; wert: number; setze: (w: number) => void; feldName: string }) {
  const id = useId();
  const [entwurf, setEntwurf] = useState<string | null>(null);
  const [falsch, setFalsch] = useState(false);
  const text = parameterText(q, wert);
  const uebernehmen = () => {
    if (entwurf === null) return;
    const n = simZahlLesen(entwurf, q.einheit);
    if (n === null) {
      setFalsch(true);
      return;
    }
    setze(simWertSauber(q, n));
    setEntwurf(null);
    setFalsch(false);
  };
  return (
    <div className="sim-regler-zeile" data-parameter={q.name}>
      <label htmlFor={`${id}-r`} className="sim-regler-name">
        {q.label}
      </label>
      <input
        id={`${id}-r`}
        type="range"
        min={q.min}
        max={q.max}
        step={q.schritt}
        value={wert}
        aria-valuetext={`${text}${q.einheit ? ` ${q.einheit}` : ""}`}
        onChange={(e) => {
          setze(simWertSauber(q, Number(e.target.value)));
          setEntwurf(null);
          setFalsch(false);
        }}
      />
      <span className="sim-zahl">
        <input
          className="eingabe"
          inputMode="decimal"
          autoComplete="off"
          aria-label={feldName}
          aria-invalid={falsch || undefined}
          value={entwurf ?? text}
          onChange={(e) => setEntwurf(e.target.value)}
          onBlur={uebernehmen}
          onKeyDown={(e) => {
            if (e.key === "Enter") uebernehmen();
            if (e.key === "Escape") {
              setEntwurf(null);
              setFalsch(false);
            }
          }}
        />
        {q.einheit && <span className="sim-einheit">{q.einheit}</span>}
      </span>
    </div>
  );
}

/* ------------------------------ Graph ------------------------------ */

const RAND = { l: 54, r: 14, o: 26, u: 40 };

/** Breite des Graphen in echten Pixeln (Schrift bleibt auch auf dem Handy lesbar): misst den Rahmen */
export function useBreite(ref: React.RefObject<HTMLElement | null>, start: number) {
  const [breite, setBreite] = useState(start);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const beob = new ResizeObserver(() => setBreite(Math.round(Math.min(760, Math.max(280, el.clientWidth)))));
    beob.observe(el);
    return () => beob.disconnect();
  }, [ref]);
  return breite;
}

function Graph(props: { m: SimModell; ergebnis: SimErgebnis; alt: SimErgebnis | null; marke: Punkt | null; label: string }) {
  const rahmen = useRef<HTMLDivElement>(null);
  const breite = useBreite(rahmen, 560);
  return (
    <div ref={rahmen} className="sim-graph-rahmen">
      <GraphSvg {...props} W={breite} H={Math.round(Math.min(380, Math.max(230, breite * 0.56)))} />
    </div>
  );
}

function GraphSvg({ m, ergebnis, alt, marke, label, W, H }: { m: SimModell; ergebnis: SimErgebnis; alt: SimErgebnis | null; marke: Punkt | null; label: string; W: number; H: number }) {
  const alle = [...ergebnis.kurven, ...(alt?.kurven ?? [])].flatMap((k) => k.punkte);
  const xs = alle.map((q) => q[0]).concat(ergebnis.marken.map((q) => q.x));
  const ys = alle.map((q) => q[1]).concat(ergebnis.marken.map((q) => q.y));
  const bx = achsenBereich(Math.min(...xs), Math.max(...xs), W < 480 ? 4 : 6);
  const by = achsenBereich(Math.min(...ys), Math.max(...ys), H < 300 ? 4 : 6);
  const iw = W - RAND.l - RAND.r;
  const ih = H - RAND.o - RAND.u;
  const sx = (x: number) => RAND.l + ((x - bx.min) / (bx.max - bx.min)) * iw;
  const sy = (y: number) => RAND.o + ih - ((y - by.min) / (by.max - by.min)) * ih;
  const striche = (b: { min: number; max: number; schritt: number }) => {
    const aus: number[] = [];
    for (let v = b.min; v <= b.max + b.schritt * 1e-6 && aus.length < 40; v += b.schritt) aus.push(Math.round(v / b.schritt) * b.schritt);
    return aus;
  };
  const stellen = (s: number) => (s >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(s))));
  const pfad = (punkte: Punkt[]) => punkte.map((q, i) => `${i ? "L" : "M"}${sx(q[0]).toFixed(1)},${sy(q[1]).toFixed(1)}`).join("");
  const achse = (a: { name: string; einheit: string }) => (a.einheit ? `${a.name} in ${a.einheit}` : a.name);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sim-graph" role="img" aria-label={label}>
      {striche(bx).map((x) => (
        <g key={`x${x}`}>
          <line x1={sx(x)} x2={sx(x)} y1={RAND.o} y2={RAND.o + ih} className="sim-gitter" />
          <text x={sx(x)} y={RAND.o + ih + 15} textAnchor="middle" className="sim-zahl-text">
            {zahlDe(x, stellen(bx.schritt))}
          </text>
        </g>
      ))}
      {striche(by).map((y) => (
        <g key={`y${y}`}>
          <line x1={RAND.l} x2={RAND.l + iw} y1={sy(y)} y2={sy(y)} className="sim-gitter" />
          <text x={RAND.l - 6} y={sy(y) + 4} textAnchor="end" className="sim-zahl-text">
            {zahlDe(y, stellen(by.schritt))}
          </text>
        </g>
      ))}
      {by.min < 0 && by.max > 0 && <line x1={RAND.l} x2={RAND.l + iw} y1={sy(0)} y2={sy(0)} className="sim-achse" />}
      <line x1={RAND.l} x2={RAND.l} y1={RAND.o} y2={RAND.o + ih} className="sim-achse" />
      <line x1={RAND.l} x2={RAND.l + iw} y1={RAND.o + ih} y2={RAND.o + ih} className="sim-achse" />
      <text x={RAND.l + iw} y={H - 6} textAnchor="end" className="sim-achsen-text">
        {achse(m.x)}
      </text>
      <text x={8} y={14} className="sim-achsen-text">
        {achse(m.y)}
      </text>
      {alt?.kurven.map((k, i) => (
        <path key={`a${i}`} d={pfad(k.punkte)} className="sim-kurve" data-alt="" fill="none" stroke={FARBEN[(k.farbe ?? 0) % FARBEN.length]} strokeDasharray={k.gestrichelt ? "6 5" : undefined} opacity={0.3} />
      ))}
      {ergebnis.kurven.map((k, i) => (
        <path key={i} d={pfad(k.punkte)} className="sim-kurve" fill="none" stroke={FARBEN[(k.farbe ?? 0) % FARBEN.length]} strokeDasharray={k.gestrichelt ? "6 5" : undefined} />
      ))}
      {ergebnis.marken.map((q, i) => (
        <g key={`m${i}`} className="sim-marke">
          <circle cx={sx(q.x)} cy={sy(q.y)} r={4} />
          <text x={Math.min(sx(q.x) + 7, W - RAND.r - 2)} y={sy(q.y) - 7} textAnchor={sx(q.x) > W - 90 ? "end" : "start"} className="sim-marken-text">
            {q.text}
          </text>
        </g>
      ))}
      {marke && <circle cx={sx(marke[0])} cy={sy(marke[1])} r={7} className="sim-punkt" data-animation="" />}
    </svg>
  );
}

/* ------------------------------ Bild der Animation ------------------------------ */

function Szene({ s, label }: { s: SimSzene; label: string }) {
  return (
    <svg viewBox={`0 0 ${s.breite} ${s.hoehe}`} className="sim-szene" role="img" aria-label={label}>
      {s.teile.map((x, i) => {
        switch (x.art) {
          case "linie":
            return <line key={i} x1={x.x1} y1={x.y1} x2={x.x2} y2={x.y2} className={x.leise ? "sim-s-leise" : "sim-s-linie"} strokeDasharray={x.gestrichelt ? "3 3" : undefined} />;
          case "kreis":
            return <circle key={i} cx={x.x} cy={x.y} r={x.r} className={x.akzent ? "sim-s-akzent" : "sim-s-flaeche"} />;
          case "flaeche":
            return <polygon key={i} points={x.punkte.map((q) => q.join(",")).join(" ")} className={x.akzent ? "sim-s-akzent" : "sim-s-flaeche"} />;
          case "pfad":
            return <polyline key={i} points={x.punkte.map((q) => q.join(",")).join(" ")} className="sim-s-linie" fill="none" />;
          case "text":
            return (
              <text key={i} x={x.x} y={x.y} className="sim-s-text">
                {x.text}
              </text>
            );
        }
      })}
    </svg>
  );
}

/* ------------------------------ Ablese-Frage ------------------------------ */

function AbleseFrage({ f }: { f: Frage }) {
  const t = SIM_TEXTE[useSprache()];
  const feld = useId();
  const [eingabe, setEingabe] = useState("");
  const [ergebnis, setErgebnis] = useState<boolean | null>(null);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [loesung, setLoesung] = useState(false);
  const pruefen = () => {
    if (!eingabe.trim()) return setHinweis(t.leer);
    if (simZahlLesen(eingabe, f.einheit) === null) return setHinweis(t.keineZahl);
    setHinweis(null);
    setErgebnis(simAntwortStimmt(f, eingabe));
  };
  const geprueft = ergebnis !== null;
  return (
    <div className="sim-frage" data-ergebnis={geprueft ? (ergebnis ? "richtig" : "falsch") : undefined}>
      <b className="sim-titel" id={`${feld}-titel`}>
        {t.frage}
      </b>
      <Md text={f.frage} />
      <div className="reihe sim-frage-eingabe">
        <input
          id={feld}
          className="eingabe"
          inputMode="decimal"
          autoComplete="off"
          aria-labelledby={`${feld}-titel`}
          placeholder={t.deineAntwort}
          value={eingabe}
          readOnly={geprueft}
          onChange={(e) => setEingabe(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !geprueft) pruefen();
          }}
        />
        {f.einheit.trim() && <span className="sim-einheit">{f.einheit}</span>}
        {!geprueft && (
          <button type="button" className="knopf klein" onClick={pruefen}>
            {t.pruefen}
          </button>
        )}
      </div>
      <div aria-live="polite" className="sim-live">
        {hinweis && <p className="meldung fehler klein">{hinweis}</p>}
        {geprueft && <p className={`meldung ${ergebnis ? "ok" : "fehler"}`}>{ergebnis ? t.richtig : t.falsch}</p>}
        {geprueft && (ergebnis || loesung) && <p className="klein">{t.loesung(simLoesungText(f))}</p>}
      </div>
      {geprueft && (
        <div className="reihe sim-knoepfe">
          {!ergebnis && !loesung && (
            <button type="button" className="knopf geist klein" onClick={() => setLoesung(true)}>
              {t.loesungZeigen}
            </button>
          )}
          <button
            type="button"
            className="knopf geist klein"
            onClick={() => {
              setErgebnis(null);
              setLoesung(false);
              setEingabe("");
            }}
          >
            {t.nochmalFrage}
          </button>
        </div>
      )}
    </div>
  );
}

/** Für Server-Seiten (Galerie): Modell über seine id, groß, mit der Beispiel-Frage des Modells */
export function SimulationNachId({ id }: { id: string }) {
  const t = SIM_TEXTE[useSprache()];
  const m = simModell(id);
  if (!m) return <p className="meldung fehler">{t.unbekannt}</p>;
  return <SimulationSpiel key={m.id} modell={m} frage={m.beispiel} gross />;
}
