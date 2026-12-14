"use client";

/**
 * Paket C Physik: drei Lernseiten-Bausteine, je mit eigenem Schalter (bewegung, kraefte, welle). Die Rechnung steht in
 * lib/physik.ts; hier nur Zeichnung (SVG, selbst gezeichnet) und Bedienung:
 *   bewegung  oben fährt ein Auto (oder eine Kugel), darunter wachsen s-t-, v-t- (und a-t-)Diagramm mit; Abspielen,
 *             Stopp, Schritt, Zeitzeiger (Regler oder im Diagramm ziehen), Regler für v₀ und a; Ansicht „Diagramm
 *             deuten“ zeigt nur die fertigen Diagramme
 *   kraefte   Kraftpfeile an einem Körper: Spitze ziehen (Maus/Finger) oder mit Pfeiltasten, Zahlenfelder; resultierende
 *             Kraft sofort, Zerlegung zuschaltbar, Kräftegleichgewicht erkannt; Vorlagen frei/schiefe Ebene/Seile/Tisch
 *   welle     Sinus-Welle oder Schwingung mit Reglern, zweite Welle und Summe, stehende Welle, Teilchen-Punkt
 * Bewegung startet von selbst nur ohne „Bewegung reduzieren“ (Konto) bzw. prefers-reduced-motion – sonst per Knopf.
 * Die Frage darunter ist die Frage zur Grafik (components/bloecke/Anschaulich.tsx, Fehlerheft/Prüfungsmodus wie dort).
 * Ohne Schalter steht der Baustein als Text da (physikText in lib/bloecke.ts).
 */
import "./simulation.css";
import "./physik.css";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { physikText, type BewegungBlock, type KraefteBlock, type PhysikBlock, type WelleBlock } from "@/lib/bloecke";
import {
  abschnittGrenzen,
  abschnitteSauber,
  begrenzt,
  BEWEGUNG,
  bewegungDauer,
  bewegungKennwerte,
  bewegungKurven,
  bewegungStuecke,
  bewegungZustand,
  KRAEFTE,
  kraefteRechnen,
  knoten,
  massstabSchritt,
  pfeileSauber,
  physikZahlLesen,
  richtungSauber,
  richtungVon,
  ueberlagerung,
  WELLE,
  welleAuslenkung,
  welleKennwerte,
  welleWerteSauber,
  wertText,
  zerlegen,
  type Kraft,
  type Pfeil,
  type WelleWerte,
} from "@/lib/physik";
import { achsenBereich, zahlDe, type Punkt, type SimParameter } from "@/lib/simulationen";
import { useSprache } from "@/components/SprachKontext";
import Md from "./Md";
import { FrageZurGrafik } from "./Anschaulich";
import { autoplayErlaubt, Regler, useBreite } from "./Simulation";
import { usePhysikAn } from "./physik-kontext";
import { PHYSIK_TEXTE } from "./physik-texte";

type T = (typeof PHYSIK_TEXTE)["de"];

/** Baustein auf der Lernseite: mit Schalter interaktiv, sonst als Text */
export function PhysikBaustein({ b }: { b: PhysikBlock }) {
  const an = usePhysikAn(b.typ);
  if (!an)
    return (
      <div className="fb-ersatz" data-ersatz={b.typ}>
        <Md text={physikText(b)} />
      </div>
    );
  // neuer Schlüssel bei jeder Änderung im Baukasten: Regler und Zeit beginnen von vorn
  const key = JSON.stringify(b);
  switch (b.typ) {
    case "bewegung":
      return <Bewegung key={key} b={b} />;
    case "kraefte":
      return <Kraefte key={key} b={b} />;
    case "welle":
      return <Welle key={key} b={b} />;
  }
}

/* ------------------------------ gemeinsame Teile ------------------------------ */

/** Uhr mit requestAnimationFrame: ruft `tick` mit der vergangenen Zeit (Sekunden) auf, solange `laeuft` */
function useUhr(laeuft: boolean, tick: (dt: number) => void) {
  const ref = useRef(tick);
  useEffect(() => {
    ref.current = tick;
  });
  useEffect(() => {
    if (!laeuft) return;
    let vorher: number | null = null;
    let id = 0;
    const schritt = (jetzt: number) => {
      if (vorher !== null) ref.current(Math.min(0.1, (jetzt - vorher) / 1000));
      vorher = jetzt;
      id = requestAnimationFrame(schritt);
    };
    id = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(id);
  }, [laeuft]);
}

/** Ist das Element (zu 20 %) im Bild? */
function useImBild(ref: React.RefObject<HTMLElement | null>) {
  const [sichtbar, setSichtbar] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const beob = new IntersectionObserver((e) => setSichtbar(e.some((x) => x.isIntersecting)), { threshold: 0.2 });
    beob.observe(el);
    return () => beob.disconnect();
  }, [ref]);
  return sichtbar;
}

/** Ansage für Screenreader erst, wenn die Werte eine Weile ruhig sind */
function useRuhigeAnsage(text: string) {
  const [ansage, setAnsage] = useState("");
  const erstesMal = useRef(true);
  useEffect(() => {
    if (erstesMal.current) {
      erstesMal.current = false;
      return;
    }
    const z = setTimeout(() => setAnsage(text), 700);
    return () => clearTimeout(z);
  }, [text]);
  return ansage;
}

const param = (name: string, label: string, zeichen: string, einheit: string, g: { min: number; max: number; schritt: number }, start: number): SimParameter => ({ name, label, zeichen, einheit, min: g.min, max: g.max, schritt: g.schritt, start });

function Kopf({ art, titel }: { art: string; titel: string }) {
  return (
    <header className="sim-kopf">
      <span className="sim-art">{art}</span>
      {titel.trim() && <h3>{titel}</h3>}
    </header>
  );
}

/* ------------------------------ Diagramm (Achsen, Kurven, Zeitzeiger) ------------------------------ */

type Achse = { name: string; einheit: string; min: number; max: number; schritt: number };
type DKurve = { punkte: Punkt[]; klasse: string; gestrichelt?: boolean; name?: string };
const RAND = { l: 54, r: 14, o: 24, u: 38 };

function striche(b: { min: number; max: number; schritt: number }) {
  const aus: number[] = [];
  for (let v = b.min; v <= b.max + b.schritt * 1e-6 && aus.length < 40; v += b.schritt) aus.push(Math.round(v / b.schritt) * b.schritt);
  return aus;
}
const stellen = (s: number) => (s >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(s) - 1e-9)));
const achsenText = (a: { name: string; einheit: string }) => (a.einheit ? `${a.name} in ${a.einheit}` : a.name);

function Diagramm(props: {
  x: Achse;
  y: Achse;
  kurven: DKurve[];
  label: string;
  hoehe: (w: number) => number;
  zeiger?: number | null;
  punkte?: { x: number; y: number; klasse: string }[];
  senkrechte?: number[];
  knoten?: number[];
  onX?: (x: number) => void;
  daten?: string;
}) {
  const { x, y, kurven, label, hoehe, zeiger, punkte = [], senkrechte = [], onX, daten } = props;
  const rahmen = useRef<HTMLDivElement>(null);
  const W = useBreite(rahmen, 560);
  const H = Math.round(hoehe(W));
  const svg = useRef<SVGSVGElement>(null);
  const ziehen = useRef(false);
  const iw = W - RAND.l - RAND.r;
  const ih = H - RAND.o - RAND.u;
  const sx = (v: number) => RAND.l + ((v - x.min) / (x.max - x.min || 1)) * iw;
  const sy = (v: number) => RAND.o + ih - ((v - y.min) / (y.max - y.min || 1)) * ih;
  const pfad = (p: Punkt[]) => p.map((q, i) => `${i ? "L" : "M"}${sx(q[0]).toFixed(1)},${sy(q[1]).toFixed(1)}`).join("");
  const zuX = (clientX: number) => {
    const r = svg.current!.getBoundingClientRect();
    const vx = ((clientX - r.left) / r.width) * W;
    return Math.min(x.max, Math.max(x.min, x.min + ((vx - RAND.l) / iw) * (x.max - x.min)));
  };
  return (
    <div ref={rahmen} className="sim-graph-rahmen">
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className={`sim-graph${onX ? " phy-ziehbar" : ""}`}
        role="img"
        aria-label={label}
        data-diagramm={daten}
        onPointerDown={(e) => {
          if (!onX) return;
          ziehen.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          onX(zuX(e.clientX));
        }}
        onPointerMove={(e) => ziehen.current && onX?.(zuX(e.clientX))}
        onPointerUp={() => (ziehen.current = false)}
        onPointerCancel={() => (ziehen.current = false)}
      >
        {striche(x).map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} x2={sx(v)} y1={RAND.o} y2={RAND.o + ih} className="sim-gitter" />
            <text x={sx(v)} y={RAND.o + ih + 15} textAnchor="middle" className="sim-zahl-text">
              {zahlDe(v, stellen(x.schritt))}
            </text>
          </g>
        ))}
        {striche(y).map((v) => (
          <g key={`y${v}`}>
            <line x1={RAND.l} x2={RAND.l + iw} y1={sy(v)} y2={sy(v)} className="sim-gitter" />
            <text x={RAND.l - 6} y={sy(v) + 4} textAnchor="end" className="sim-zahl-text">
              {zahlDe(v, stellen(y.schritt))}
            </text>
          </g>
        ))}
        {senkrechte.map((v, i) => (
          <line key={`s${i}`} x1={sx(v)} x2={sx(v)} y1={RAND.o} y2={RAND.o + ih} className="phy-grenze" />
        ))}
        {y.min < 0 && y.max > 0 && <line x1={RAND.l} x2={RAND.l + iw} y1={sy(0)} y2={sy(0)} className="sim-achse" />}
        <line x1={RAND.l} x2={RAND.l} y1={RAND.o} y2={RAND.o + ih} className="sim-achse" />
        <line x1={RAND.l} x2={RAND.l + iw} y1={RAND.o + ih} y2={RAND.o + ih} className="sim-achse" />
        <text x={RAND.l + iw} y={H - 5} textAnchor="end" className="sim-achsen-text">
          {achsenText(x)}
        </text>
        <text x={8} y={14} className="sim-achsen-text">
          {achsenText(y)}
        </text>
        {kurven.map((k, i) =>
          k.punkte.length > 1 ? <path key={i} d={pfad(k.punkte)} className={`sim-kurve ${k.klasse}`} fill="none" strokeDasharray={k.gestrichelt ? "7 5" : undefined} data-kurve={k.name} /> : null,
        )}
        {(props.knoten ?? []).map((v, i) => (
          <rect key={`k${i}`} x={sx(v) - 4} y={sy(0) - 4} width={8} height={8} className="phy-knoten" data-knoten="" />
        ))}
        {zeiger !== null && zeiger !== undefined && <line x1={sx(zeiger)} x2={sx(zeiger)} y1={RAND.o - 4} y2={RAND.o + ih} className="phy-zeiger" data-zeiger="" />}
        {punkte.map((q, i) => (
          <circle key={`p${i}`} cx={sx(q.x)} cy={sy(q.y)} r={6} className={q.klasse} />
        ))}
      </svg>
    </div>
  );
}

/** Kurve bis zur Zeit t (die Diagramme „wachsen mit“) */
function bis(punkte: Punkt[], t: number, wert: number): Punkt[] {
  const aus = punkte.filter((p) => p[0] < t - 1e-9);
  aus.push([t, wert]);
  return aus.length > 1 ? aus : [[0, wert], [t, wert]];
}

/** Zahl eintippen (Komma oder Punkt): übernimmt bei Enter oder beim Verlassen */
function ZahlFeld({ wert, text, setze, label, einheit }: { wert: number; text: string; setze: (n: number) => void; label: string; einheit: string }) {
  const [entwurf, setEntwurf] = useState<string | null>(null);
  const [falsch, setFalsch] = useState(false);
  const uebernehmen = () => {
    if (entwurf === null) return;
    const n = physikZahlLesen(entwurf, einheit);
    if (n === null) return setFalsch(true);
    setze(n);
    setEntwurf(null);
    setFalsch(false);
  };
  void wert;
  return (
    <span className="sim-zahl">
      <input
        className="eingabe"
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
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
      <span className="sim-einheit">{einheit}</span>
    </span>
  );
}

/* ================================================================== */
/* Bewegung                                                            */
/* ================================================================== */

function Bewegung({ b }: { b: BewegungBlock }) {
  const t = PHYSIK_TEXTE[useSprache()];
  const deuten = b.ansicht === "deuten";
  const basis = useMemo(() => abschnitteSauber(b.abschnitte), [b.abschnitte]);
  const v0Start = begrenzt(b.v0, BEWEGUNG.v0.min, BEWEGUNG.v0.max, 0);
  const aStart = useMemo(() => basis.map((x) => (x.art === "bremsen" ? Math.min(BEWEGUNG.a.max, Math.max(0.5, Math.abs(x.a))) : x.a)), [basis]);
  const [v0, setV0] = useState(v0Start);
  const [aWerte, setAWerte] = useState(aStart);
  const abschnitte = useMemo(() => basis.map((x, i) => ({ ...x, a: aWerte[i] ?? x.a })), [basis, aWerte]);
  const stuecke = useMemo(() => bewegungStuecke(v0, abschnitte), [v0, abschnitte]);
  const dauer = bewegungDauer(stuecke);
  const kenn = useMemo(() => bewegungKennwerte(stuecke), [stuecke]);
  const kurven = useMemo(() => bewegungKurven(stuecke), [stuecke]);
  const grenzen = useMemo(() => abschnittGrenzen(abschnitte), [abschnitte]);

  const [zeit, setZeitRoh] = useState(deuten ? dauer : 0);
  const zeitRef = useRef(zeit);
  const setZeit = (z: number) => {
    zeitRef.current = Math.min(dauer, Math.max(0, z));
    setZeitRoh(zeitRef.current);
  };
  const [laeuft, setLaeuft] = useState(false);
  const tempo = Math.max(1, dauer / 15);
  useUhr(laeuft, (dt) => {
    const n = zeitRef.current + dt * tempo;
    if (n >= dauer) {
      setZeit(dauer);
      setLaeuft(false);
    } else setZeit(n);
  });
  const wurzel = useRef<HTMLElement>(null);
  const sichtbar = useImBild(wurzel);
  const schonGestartet = useRef(false);
  useEffect(() => {
    if (deuten || !sichtbar || schonGestartet.current || !autoplayErlaubt()) return;
    schonGestartet.current = true;
    setLaeuft(true);
  }, [sichtbar, deuten]);

  const jetzt = bewegungZustand(stuecke, deuten ? dauer : zeit);
  const schritt = dauer <= 20 ? 0.5 : 1;
  const sB = achsenBereich(0, Math.max(1, ...kurven.s.map((p) => p[1])), 5);
  const vB = achsenBereich(0, Math.max(1, kenn.vMax), 5);
  const aB = achsenBereich(Math.min(0, ...kurven.a.map((p) => p[1])), Math.max(0, ...kurven.a.map((p) => p[1]), 0.5), 4);
  const tB = { min: 0, max: Math.max(0.5, dauer), schritt: achsenBereich(0, Math.max(0.5, dauer), 6).schritt };
  const tAchse: Achse = { name: "t", einheit: "s", ...tB };
  const z = jetzt.t;
  const zeigen = (art: "s" | "v" | "a") => b.graphen.includes(art);
  const onX = deuten
    ? undefined
    : (x: number) => {
        setLaeuft(false);
        setZeit(x);
      };
  const hoehe = (w: number) => Math.min(240, Math.max(170, w * 0.36));
  const ansage = useRuhigeAnsage(laeuft ? "" : t.jetzt(wertText(z, "s", 1), wertText(jetzt.s, "m", 1), wertText(jetzt.v, "m/s", 1)));
  const zuruecksetzen = () => {
    setLaeuft(false);
    setV0(v0Start);
    setAWerte(aStart);
    setZeit(0);
  };

  return (
    <section ref={wurzel} className="bk-uebung phy-baustein" data-physik="bewegung" data-ansicht={b.ansicht}>
      <Kopf art={deuten ? t.marke.deuten : t.marke.bewegung} titel={b.titel} />
      {b.text.trim() && <Md text={b.text} />}
      {!deuten && <Strecke koerper={b.koerper} s={jetzt.s} v={jetzt.v} sMax={sB.max} vMax={Math.max(1, kenn.vMax)} t={t} />}
      <div className="phy-diagramme">
        {zeigen("s") && (
          <Diagramm
            daten="s"
            x={tAchse}
            y={{ name: "s", einheit: "m", ...sB }}
            kurven={[{ punkte: deuten ? kurven.s : bis(kurven.s, z, jetzt.s), klasse: "phy-k1", name: "s" }]}
            label={t.diagramm("s-t")}
            hoehe={hoehe}
            zeiger={deuten ? null : z}
            punkte={deuten ? [] : [{ x: z, y: jetzt.s, klasse: "sim-punkt" }]}
            senkrechte={grenzen.slice(1).map((g) => g.t0)}
            onX={onX}
          />
        )}
        {zeigen("v") && (
          <Diagramm
            daten="v"
            x={tAchse}
            y={{ name: "v", einheit: "m/s", ...vB }}
            kurven={[{ punkte: deuten ? kurven.v : bis(kurven.v, z, jetzt.v), klasse: "phy-k2", name: "v" }]}
            label={t.diagramm("v-t")}
            hoehe={hoehe}
            zeiger={deuten ? null : z}
            punkte={deuten ? [] : [{ x: z, y: jetzt.v, klasse: "sim-punkt" }]}
            senkrechte={grenzen.slice(1).map((g) => g.t0)}
            onX={onX}
          />
        )}
        {zeigen("a") && (
          <Diagramm
            daten="a"
            x={tAchse}
            y={{ name: "a", einheit: "m/s²", ...aB }}
            kurven={[{ punkte: deuten ? kurven.a : bis(kurven.a, z, jetzt.a), klasse: "phy-k3", name: "a" }]}
            label={t.diagramm("a-t")}
            hoehe={(w) => Math.min(180, Math.max(140, w * 0.26))}
            zeiger={deuten ? null : z}
            senkrechte={grenzen.slice(1).map((g) => g.t0)}
            onX={onX}
          />
        )}
      </div>

      {!deuten && (
        <>
          <div className="reihe sim-knoepfe">
            <button
              type="button"
              className="knopf klein"
              data-knopf="abspielen"
              aria-pressed={laeuft}
              onClick={() => {
                if (laeuft) return setLaeuft(false);
                if (zeitRef.current >= dauer - 1e-6) setZeit(0);
                setLaeuft(true);
              }}
            >
              {laeuft ? `■ ${t.stopp}` : `▶ ${t.start}`}
            </button>
            <button
              type="button"
              className="knopf geist klein"
              data-knopf="schritt"
              onClick={() => {
                setLaeuft(false);
                setZeit(Math.round((zeitRef.current + schritt) / schritt) * schritt);
              }}
            >
              {t.schritt(zahlDe(schritt, schritt < 1 ? 1 : 0))}
            </button>
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                setLaeuft(false);
                setZeit(0);
              }}
            >
              {t.vonVorn}
            </button>
          </div>
          <div className="sim-regler-zeile phy-zeitzeiger" data-feld="zeitzeiger">
            <label htmlFor={`${b.id}-zeit`} className="sim-regler-name">
              {t.zeitzeiger}
            </label>
            <span className="sim-zahl mono">{wertText(z, "s", 1)}</span>
            <input
              id={`${b.id}-zeit`}
              type="range"
              min={0}
              max={dauer}
              step={0.1}
              value={Math.round(z * 10) / 10}
              aria-valuetext={t.jetzt(wertText(z, "s", 1), wertText(jetzt.s, "m", 1), wertText(jetzt.v, "m/s", 1))}
              aria-describedby={`${b.id}-zeit-hilfe`}
              onChange={(e) => {
                setLaeuft(false);
                setZeit(Number(e.target.value));
              }}
            />
          </div>
          <p id={`${b.id}-zeit-hilfe`} className="leise klein phy-hilfe">
            {t.zeigerHilfe}
          </p>
          <div className="sim-unten">
            {b.regler ? (
              <fieldset className="sim-regler">
                <legend className="sim-titel">{t.regler}</legend>
                <Regler q={param("v0", t.v0, "v₀", "m/s", BEWEGUNG.v0, v0Start)} wert={v0} setze={setV0} feldName={`${t.v0}`} />
                {abschnitte.map((x, i) =>
                  x.art === "beschleunigt" || x.art === "bremsen" ? (
                    <Regler
                      key={i}
                      q={param(`a${i}`, x.art === "bremsen" ? t.bremsAbschnitt(i + 1) : t.aAbschnitt(i + 1, t.abschnittName[x.art]), "a", "m/s²", x.art === "bremsen" ? { min: 0.5, max: BEWEGUNG.a.max, schritt: BEWEGUNG.a.schritt } : BEWEGUNG.a, aStart[i])}
                      wert={aWerte[i]}
                      setze={(w) => setAWerte((alt) => alt.map((y, j) => (j === i ? w : y)))}
                      feldName={x.art === "bremsen" ? t.bremsAbschnitt(i + 1) : t.aAbschnitt(i + 1, t.abschnittName[x.art])}
                    />
                  ) : null,
                )}
              </fieldset>
            ) : (
              <ol className="phy-abschnitte">
                {abschnitte.map((x, i) => (
                  <li key={i} data-aktiv={jetzt.nr === i ? "" : undefined}>
                    {t.abschnittName[x.art]} · {wertText(x.dauer, "s")}
                    {x.art === "beschleunigt" ? ` · a = ${wertText(x.a, "m/s²")}` : x.art === "bremsen" ? ` · a = ${wertText(-Math.abs(x.a), "m/s²")}` : ""}
                  </li>
                ))}
              </ol>
            )}
            <div className="sim-ergebnis">
              <b className="sim-titel">{t.werte}</b>
              <dl className="sim-kennwerte">
                <Wert name={t.zeit} wert={wertText(z, "s", 1)} k="t" />
                <Wert name={t.ort} wert={wertText(jetzt.s, "m", 1)} k="s" />
                <Wert name={t.geschw} wert={`${wertText(jetzt.v, "m/s", 1)} (${wertText(jetzt.v * 3.6, "km/h", 0)})`} k="v" />
                <Wert name={t.beschl} wert={wertText(jetzt.a, "m/s²", 2)} k="a" />
                <Wert name={t.abschnitt} wert={`${jetzt.nr + 1}: ${t.abschnittName[abschnitte[jetzt.nr]?.art ?? "gleichfoermig"]}`} k="abschnitt" />
                <Wert name={t.gesamtweg} wert={wertText(kenn.weg, "m", 1)} k="weg" />
              </dl>
              <p className="sr-only" role="status" aria-live="polite">
                {ansage}
              </p>
            </div>
          </div>
          <div className="reihe sim-knoepfe">
            <button type="button" className="knopf geist klein" onClick={zuruecksetzen}>
              {t.zuruecksetzen}
            </button>
          </div>
        </>
      )}
      <FrageZurGrafik blockId={b.id} typ={b.typ} f={b.frage} />
    </section>
  );
}

function Wert({ name, wert, k }: { name: string; wert: string; k: string }) {
  return (
    <div className="sim-kennwert">
      <dt>{name}</dt>
      <dd data-wert={k}>{wert}</dd>
    </div>
  );
}

/** Strecke oben: Auto oder Kugel an der Stelle s, kleiner Pfeil für die Geschwindigkeit */
function Strecke({ koerper, s, v, sMax, vMax, t }: { koerper: "auto" | "kugel"; s: number; v: number; sMax: number; vMax: number; t: T }) {
  const rahmen = useRef<HTMLDivElement>(null);
  const W = useBreite(rahmen, 560);
  const H = 92;
  const l = 30;
  const r = W - 34;
  const teil = achsenBereich(0, sMax, W < 480 ? 4 : 8);
  const sx = (x: number) => l + (x / (teil.max || 1)) * (r - l);
  const boden = 60;
  const x = sx(s);
  const pfeil = v > 0.01 ? 8 + (v / vMax) * 46 : 0;
  return (
    <div ref={rahmen} className="sim-graph-rahmen">
      <svg viewBox={`0 0 ${W} ${H}`} className="sim-szene phy-strecke" role="img" aria-label={t.strecke(wertText(s, "m", 1), wertText(v, "m/s", 1))} data-strecke={s.toFixed(2)}>
        <rect x={0} y={boden} width={W} height={H - boden} className="phy-boden" />
        <line x1={l} x2={r} y1={boden + 7} y2={boden + 7} className="phy-mittellinie" />
        {striche(teil).map((m) => (
          <g key={m}>
            <line x1={sx(m)} x2={sx(m)} y1={boden} y2={boden + 12} className="sim-s-leise" />
            <text x={sx(m)} y={H - 4} textAnchor="middle" className="sim-zahl-text">
              {zahlDe(m, 0)} m
            </text>
          </g>
        ))}
        <g transform={`translate(${x.toFixed(1)} ${boden})`} data-koerper={koerper}>
          {koerper === "auto" ? (
            <>
              <path d="M-26,-8 L-26,-20 L-14,-21 L-7,-31 L11,-31 L18,-21 L26,-18 L26,-8 Z" className="phy-auto" />
              <path d="M-5,-29 L9,-29 L14,-21 L-11,-21 Z" className="phy-fenster" />
              <circle cx={-15} cy={-7} r={6.5} className="phy-rad" />
              <circle cx={15} cy={-7} r={6.5} className="phy-rad" />
            </>
          ) : (
            <circle cx={0} cy={-11} r={11} className="phy-auto" />
          )}
          {pfeil > 0 && (
            <g className="phy-v-pfeil">
              <line x1={0} x2={pfeil} y1={-40} y2={-40} />
              <path d={`M${pfeil + 7},-40 L${pfeil},-44 L${pfeil},-36 Z`} />
              <text x={pfeil + 10} y={-36} className="sim-s-text">
                v
              </text>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

/* ================================================================== */
/* Kräfte                                                              */
/* ================================================================== */

const KW = 360;
const KH = 300;

function Kraefte({ b }: { b: KraefteBlock }) {
  const t = PHYSIK_TEXTE[useSprache()];
  const hilfeId = useId();
  const startPfeile = useMemo(() => pfeileSauber(b.pfeile), [b.pfeile]);
  const [pfeile, setPfeile] = useState<Pfeil[]>(startPfeile);
  const [zerl, setZerl] = useState(b.zerlegung);
  const [auswahl, setAuswahl] = useState<number | null>(null);
  const e = useMemo(() => kraefteRechnen({ vorlage: b.vorlage, masse: b.masse, winkel: b.winkel, reibung: b.reibung, pfeile }), [b.vorlage, b.masse, b.winkel, b.reibung, pfeile]);
  // Maßstab bleibt fest (aus den Startwerten), damit die Pfeile beim Ziehen nicht springen
  const groesste = useMemo(() => {
    const s = kraefteRechnen({ vorlage: b.vorlage, masse: b.masse, winkel: b.winkel, reibung: b.reibung, pfeile: startPfeile });
    return Math.max(1, ...s.kraefte.map((k) => k.betrag), s.res.betrag);
  }, [b.vorlage, b.masse, b.winkel, b.reibung, startPfeile]);
  const proN = 115 / groesste;
  const schrittN = massstabSchritt(groesste / 100);
  const maxN = Math.min(KRAEFTE.betrag.max, 140 / proN);
  const winkel = e.ebene?.winkel ?? 0;
  const C = { x: 180, y: b.vorlage === "seil" ? 175 : 150 };
  const bild = (k: { x: number; y: number }) => ({ x: C.x + k.x * proN, y: C.y - k.y * proN });
  const svg = useRef<SVGSVGElement>(null);
  const ziehen = useRef<number | null>(null);

  const setze = (i: number, neu: Partial<Pfeil>) =>
    setPfeile((alt) =>
      alt.map((p, j) => {
        if (j !== i || p.fest) return p;
        const betrag = neu.betrag === undefined ? p.betrag : Math.min(maxN, Math.max(0, Math.round(neu.betrag / schrittN) * schrittN));
        return { ...p, betrag: Number(betrag.toFixed(4)), richtung: neu.richtung === undefined ? p.richtung : richtungSauber(Math.round(neu.richtung)) };
      }),
    );
  const ausZeiger = (clientX: number, clientY: number) => {
    const ctm = svg.current?.getScreenCTM();
    if (!ctm) return null;
    const q = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const dx = q.x - C.x;
    const dy = C.y - q.y;
    return { betrag: Math.hypot(dx, dy) / proN, richtung: richtungVon(dx, dy) };
  };
  const taste = (i: number, ev: React.KeyboardEvent) => {
    const p = pfeile[i];
    const gross = ev.shiftKey;
    const neu: Partial<Pfeil> | null =
      ev.key === "ArrowUp" ? { betrag: p.betrag + schrittN * (gross ? 10 : 1) } : ev.key === "ArrowDown" ? { betrag: p.betrag - schrittN * (gross ? 10 : 1) } : ev.key === "ArrowLeft" ? { richtung: p.richtung + (gross ? 15 : 5) } : ev.key === "ArrowRight" ? { richtung: p.richtung - (gross ? 15 : 5) } : null;
    if (!neu) return;
    ev.preventDefault();
    setze(i, neu);
  };

  const N = (n: number) => wertText(n, "N", 1);
  const R = (r: number) => wertText(r, "°", 0);
  const ergebnisText = e.gleichgewicht ? t.gleichgewicht : t.keinGleichgewicht(N(e.res.betrag), R(e.res.richtung));
  const ansage = useRuhigeAnsage(ergebnisText);
  const res = bild(e.res);
  const gewichtsKraft = e.kraefte.find((x) => x.art === "gewicht");
  // Beschriftungen der Pfeile: hinter der Spitze; liegen zwei fast aufeinander (gleiche Richtung), rückt die spätere weg
  const beschriftung: { x: number; y: number; anker: "start" | "middle" | "end" }[] = [];
  for (const k of e.kraefte) {
    const sp = bild(k);
    const dx = sp.x - C.x;
    const dy = sp.y - C.y;
    const l = Math.hypot(dx, dy) || 1;
    const pos = { x: Math.min(KW - 4, Math.max(4, sp.x + (dx / l) * 14)), y: Math.min(KH - 4, Math.max(12, sp.y + (dy / l) * 14 + 4)), anker: (Math.abs(dx) < 6 ? "middle" : dx > 0 ? "start" : "end") as "start" | "middle" | "end" };
    for (let n = 0; n < 4 && beschriftung.some((q) => Math.abs(q.x - pos.x) < 30 && Math.abs(q.y - pos.y) < 15); n++) pos.y = Math.min(KH - 4, pos.y + 16);
    beschriftung.push(pos);
  }
  const vorlageName = b.vorlage === "ebene" ? `${t.vorlage.ebene} ${R(winkel)}` : t.vorlage[b.vorlage];
  const mitZerl = (k: { x: number; y: number }, klasse: string, key: string) => {
    const z = zerlegen(k, winkel);
    const d = { x: Math.cos((-winkel * Math.PI) / 180), y: Math.sin((-winkel * Math.PI) / 180) };
    const n = { x: -d.y, y: d.x };
    const ecke = winkel ? { x: z.a * d.x, y: z.a * d.y } : { x: z.a, y: 0 };
    const spitze = winkel ? { x: ecke.x + z.b * n.x, y: ecke.y + z.b * n.y } : { x: z.a, y: z.b };
    return (
      <g key={key} className={`phy-zerlegung ${klasse}`} data-zerlegung={key}>
        <PfeilLinie von={C} bis={bild(ecke)} />
        <PfeilLinie von={bild(ecke)} bis={bild(spitze)} />
      </g>
    );
  };

  return (
    <section className="bk-uebung phy-baustein" data-physik="kraefte" data-vorlage={b.vorlage} data-gleichgewicht={e.gleichgewicht ? "" : undefined}>
      <Kopf art={t.marke.kraefte} titel={b.titel} />
      {b.text.trim() && <Md text={b.text} />}
      <div className="phy-kraefte-flaeche">
        <svg
          ref={svg}
          viewBox={`0 0 ${KW} ${KH}`}
          className="sim-graph phy-kraefte-bild"
          role="group"
          aria-label={t.bild(vorlageName)}
          aria-describedby={hilfeId}
          onPointerMove={(ev) => {
            if (ziehen.current === null) return;
            const w = ausZeiger(ev.clientX, ev.clientY);
            if (w) setze(ziehen.current, w);
          }}
          onPointerUp={() => (ziehen.current = null)}
          onPointerCancel={() => (ziehen.current = null)}
        >
          <Umgebung vorlage={b.vorlage} winkel={winkel} C={C} pfeile={e.kraefte} proN={proN} />
          {/* Gewicht zerlegt (schiefe Ebene): Hangabtrieb und Normalanteil gestrichelt */}
          {e.ebene && winkel > 0 && gewichtsKraft && mitZerl(gewichtsKraft, "phy-zerl-g", "gewicht")}
          {zerl && auswahl !== null && e.kraefte.find((k) => k.index === auswahl) && mitZerl(e.kraefte.find((k) => k.index === auswahl)!, "phy-zerl-eigen", "auswahl")}
          {zerl && e.res.betrag > 1e-6 && mitZerl(e.res, "phy-zerl-res", "res")}
          {e.kraefte.map((k, i) => (
            <KraftPfeil key={`${k.art}${k.index ?? i}`} k={k} von={C} bis={bild(k)} text={beschriftung[i]} />
          ))}
          {e.res.betrag > 1e-6 && !e.gleichgewicht && (
            <g className="phy-res" data-pfeil="res">
              <PfeilLinie von={C} bis={res} dick />
              <text x={res.x + (res.x >= C.x ? 8 : -8)} y={res.y - 8} textAnchor={res.x >= C.x ? "start" : "end"} className="phy-pfeil-text">
                F_res
              </text>
            </g>
          )}
          {e.gleichgewicht && <circle cx={C.x} cy={C.y} r={9} className="phy-gg-punkt" />}
          {/* Griffe an den Pfeilspitzen (nur ziehbare Pfeile) */}
          {pfeile.map((p, i) => {
            if (p.fest) return null;
            const k = e.kraefte.find((x) => x.index === i)!;
            const s = bild(k);
            return (
              <g
                key={`griff${i}`}
                className="phy-griff"
                data-griff={i}
                tabIndex={0}
                role="slider"
                aria-label={p.name}
                aria-valuemin={0}
                aria-valuemax={Math.round(maxN)}
                aria-valuenow={Number(p.betrag.toFixed(2))}
                aria-valuetext={t.pfeilWert(p.name, N(p.betrag), R(p.richtung))}
                aria-describedby={hilfeId}
                onFocus={() => setAuswahl(i)}
                onKeyDown={(ev) => taste(i, ev)}
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  ziehen.current = i;
                  setAuswahl(i);
                  svg.current?.setPointerCapture(ev.pointerId);
                  (ev.currentTarget as SVGGElement).focus({ preventScroll: true });
                }}
              >
                <circle cx={s.x} cy={s.y} r={18} className="phy-griff-flaeche" />
                <circle cx={s.x} cy={s.y} r={6} className="phy-griff-punkt" />
              </g>
            );
          })}
          <Massstab proN={proN} />
        </svg>
      </div>
      <p id={hilfeId} className="leise klein phy-hilfe">
        {t.pfeilHilfe}
      </p>
      <p className={`meldung ${e.gleichgewicht ? "ok" : "phy-info"} phy-ergebnis`} data-ergebnis={e.gleichgewicht ? "gleichgewicht" : "resultierend"}>
        {ergebnisText}
        {e.ebene && b.reibung > 0 && e.kraefte.some((x) => x.art === "normal") ? ` ${e.ebene.haftet ? t.haftet : t.gleitet}` : ""}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {ansage}
      </p>
      <label className="phy-schalter">
        <input type="checkbox" checked={zerl} onChange={(ev) => setZerl(ev.target.checked)} data-feld="zerlegung" /> {winkel ? t.zerlegungEbene : t.zerlegung}
      </label>
      <ul className="phy-kraft-liste">
        {e.kraefte.map((k, i) => {
          const z = zerlegen(k, winkel);
          const p = k.index !== null ? pfeile[k.index] : null;
          return (
            <li key={`${k.art}${k.index ?? i}`} className={`phy-kraft phy-art-${k.art}`} data-kraft={k.name} data-aktiv={k.index !== null && k.index === auswahl ? "" : undefined}>
              <span className="phy-kraft-name">
                <b>{k.name}</b> <span className="leise klein">{k.art === "eigen" ? (k.fest ? t.fest : "") : t.art[k.art]}</span>
              </span>
              {p && !p.fest ? (
                <span className="phy-kraft-felder">
                  <ZahlFeld key={`b${p.betrag}`} wert={p.betrag} text={wertText(p.betrag, "", 2)} setze={(n) => setze(k.index!, { betrag: n })} label={`${p.name}: ${t.betrag}`} einheit="N" />
                  <ZahlFeld key={`r${p.richtung}`} wert={p.richtung} text={wertText(p.richtung, "", 0)} setze={(n) => setze(k.index!, { richtung: n })} label={`${p.name}: ${t.richtung}`} einheit="°" />
                </span>
              ) : (
                <span className="mono">
                  {N(k.betrag)} · {R(k.richtung)}
                </span>
              )}
              {zerl && (
                <span className="mono leise klein phy-komponenten">
                  {winkel ? `∥ ${N(z.a)} · ⊥ ${N(z.b)}` : `x: ${N(z.a)} · y: ${N(z.b)}`}
                </span>
              )}
            </li>
          );
        })}
        <li className="phy-kraft phy-art-res" data-kraft="F_res">
          <span className="phy-kraft-name">
            <b>F_res</b> <span className="leise klein">{t.resultierend}</span>
          </span>
          <span className="mono" data-wert="res">
            {N(e.gleichgewicht ? 0 : e.res.betrag)}
            {!e.gleichgewicht && e.res.betrag > 1e-6 ? ` · ${R(e.res.richtung)}` : ""}
          </span>
          {zerl && (
            <span className="mono leise klein phy-komponenten">
              {winkel ? `∥ ${N(zerlegen(e.res, winkel).a)} · ⊥ ${N(zerlegen(e.res, winkel).b)}` : `x: ${N(e.res.x)} · y: ${N(e.res.y)}`}
            </span>
          )}
        </li>
        {e.ebene && winkel > 0 && (
          <li className="phy-kraft leise klein">
            {t.hangabtrieb}: {N(e.ebene.hangabtrieb)} · {t.normalanteil}: {N(e.ebene.normalanteil)}
          </li>
        )}
      </ul>
      <div className="reihe sim-knoepfe">
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setPfeile(startPfeile);
            setZerl(b.zerlegung);
          }}
        >
          {t.zuruecksetzen}
        </button>
      </div>
      <FrageZurGrafik blockId={b.id} typ={b.typ} f={b.frage} />
    </section>
  );
}

function PfeilLinie({ von, bis, dick = false }: { von: { x: number; y: number }; bis: { x: number; y: number }; dick?: boolean }) {
  const dx = bis.x - von.x;
  const dy = bis.y - von.y;
  const l = Math.hypot(dx, dy);
  if (l < 3) return null;
  const ux = dx / l;
  const uy = dy / l;
  const kopf = Math.min(l * 0.6, dick ? 14 : 11);
  const breit = dick ? 7 : 5.5;
  const bx = bis.x - ux * kopf;
  const by = bis.y - uy * kopf;
  return (
    <>
      <line x1={von.x} y1={von.y} x2={bx} y2={by} strokeWidth={dick ? 4.5 : 3} />
      <path d={`M${bis.x.toFixed(1)},${bis.y.toFixed(1)} L${(bx - uy * breit).toFixed(1)},${(by + ux * breit).toFixed(1)} L${(bx + uy * breit).toFixed(1)},${(by - ux * breit).toFixed(1)} Z`} />
    </>
  );
}

function KraftPfeil({ k, von, bis, text }: { k: Kraft; von: { x: number; y: number }; bis: { x: number; y: number }; text: { x: number; y: number; anker: "start" | "middle" | "end" } }) {
  const l = Math.hypot(bis.x - von.x, bis.y - von.y);
  return (
    <g className={`phy-pfeil phy-art-${k.art}${k.fest && k.art === "eigen" ? " phy-fest" : ""}`} data-pfeil={k.name}>
      <PfeilLinie von={von} bis={bis} />
      {l > 3 && (
        <text x={text.x} y={text.y} textAnchor={text.anker} className="phy-pfeil-text">
          {k.name}
        </text>
      )}
    </g>
  );
}

/** Körper und Umgebung je Vorlage: Kiste, schiefe Ebene, Seile an der Decke, Tisch */
function Umgebung({ vorlage, winkel, C, pfeile, proN }: { vorlage: string; winkel: number; C: { x: number; y: number }; pfeile: Kraft[]; proN: number }) {
  void proN;
  if (vorlage === "ebene") {
    const a = (winkel * Math.PI) / 180;
    const d = { x: Math.cos(a), y: Math.sin(a) };
    const P = { x: C.x - 22 * Math.sin(a), y: C.y + 22 * Math.cos(a) };
    const L = 260;
    const p1 = { x: P.x - L * d.x, y: P.y - L * d.y };
    const p2 = { x: P.x + L * d.x, y: P.y + L * d.y };
    return (
      <g>
        <polygon points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p1.x},${Math.max(p2.y, KH + 10)}`} className="phy-unterlage" />
        <rect x={C.x - 30} y={C.y - 22} width={60} height={44} rx={4} className="phy-koerper" transform={`rotate(${winkel} ${C.x} ${C.y})`} />
        <text x={24} y={KH - 12} className="sim-s-text">
          α = {wertText(winkel, "°")}
        </text>
      </g>
    );
  }
  if (vorlage === "tisch")
    return (
      <g>
        <rect x={40} y={C.y + 22} width={280} height={10} className="phy-unterlage" />
        <rect x={56} y={C.y + 32} width={10} height={KH - C.y - 40} className="phy-unterlage" />
        <rect x={294} y={C.y + 32} width={10} height={KH - C.y - 40} className="phy-unterlage" />
        <rect x={C.x - 30} y={C.y - 22} width={60} height={44} rx={4} className="phy-koerper" />
      </g>
    );
  if (vorlage === "seil") {
    const decke = 18;
    return (
      <g>
        <rect x={0} y={0} width={KW} height={decke} className="phy-unterlage" />
        {pfeile
          .filter((k) => k.art === "eigen" && k.y > 1e-6)
          .map((k, i) => {
            const f = (C.y - decke) / (k.y / Math.hypot(k.x, k.y));
            const ex = C.x + (k.x / Math.hypot(k.x, k.y)) * f;
            return <line key={i} x1={C.x} y1={C.y} x2={ex} y2={decke} className="phy-seil" />;
          })}
        <circle cx={C.x} cy={C.y} r={20} className="phy-koerper" />
      </g>
    );
  }
  return <rect x={C.x - 28} y={C.y - 28} width={56} height={56} rx={6} className="phy-koerper" />;
}

function Massstab({ proN }: { proN: number }) {
  const n = massstabSchritt(40 / proN);
  const l = n * proN;
  return (
    <g className="phy-massstab" aria-hidden>
      <line x1={KW - 12 - l} x2={KW - 12} y1={KH - 14} y2={KH - 14} />
      <line x1={KW - 12 - l} x2={KW - 12 - l} y1={KH - 18} y2={KH - 10} />
      <line x1={KW - 12} x2={KW - 12} y1={KH - 18} y2={KH - 10} />
      <text x={KW - 12 - l / 2} y={KH - 20} textAnchor="middle" className="sim-s-text">
        {wertText(n, "N")}
      </text>
    </g>
  );
}

/* ================================================================== */
/* Schwingung und Welle                                                */
/* ================================================================== */

function Welle({ b }: { b: WelleBlock }) {
  const t = PHYSIK_TEXTE[useSprache()];
  const welle = b.art === "welle";
  const start = useMemo(() => welleWerteSauber(b), [b]);
  const bereich = begrenzt(b.bereich, WELLE.bereich.min, WELLE.bereich.max, 6);
  const [w, setW] = useState<WelleWerte>(start);
  const [zweite, setZweite] = useState(b.zweite);
  const [stehend, setStehend] = useState(welle && b.stehend);
  const [laeuft, setLaeuft] = useState(false);
  const [zeit, setZeit] = useState(0);
  const zeitRef = useRef(0);
  const wurzel = useRef<HTMLElement>(null);
  const sichtbar = useImBild(wurzel);
  const schonGestartet = useRef(false);
  useEffect(() => {
    if (!sichtbar || schonGestartet.current || !autoplayErlaubt()) return;
    schonGestartet.current = true;
    setLaeuft(true);
  }, [sichtbar]);
  const tempo = w.f > 1 ? 1 / w.f : 1;
  // läuft nur, solange sie zu sehen ist
  useUhr(laeuft && sichtbar, (dt) => {
    zeitRef.current += dt * tempo;
    setZeit(zeitRef.current);
  });
  const e = { art: b.art, bereich, zweite, stehend: welle && zweite && stehend };
  const k = welleKennwerte(w);
  const n = 240;
  const xs = Array.from({ length: n + 1 }, (_, i) => (bereich * i) / n);
  // Welle: Momentbild zur Zeit t; Schwingung: der ganze Verlauf über t (der Punkt wandert mit)
  const werte = xs.map((x) => (welle ? welleAuslenkung(w, e, x, zeit) : welleAuslenkung(w, e, 0, x)));
  const m = Math.max(1, w.A + (zweite ? w.A2 : 0));
  const yB = achsenBereich(-m, m, 4);
  const xB = achsenBereich(0, bereich, 6);
  const kurven: DKurve[] = [{ punkte: xs.map((x, i) => [x, werte[i].y1]), klasse: zweite ? "phy-k1 phy-duenn" : "phy-k1", name: "y1" }];
  if (zweite) {
    kurven.push({ punkte: xs.map((x, i) => [x, werte[i].y2]), klasse: "phy-k2 phy-duenn", gestrichelt: true, name: "y2" });
    kurven.push({ punkte: xs.map((x, i) => [x, werte[i].summe]), klasse: "phy-k3", name: "summe" });
  }
  const xT = welle ? bereich * 0.25 : ((zeit % bereich) + bereich) % bereich;
  const yT = welle ? welleAuslenkung(w, e, xT, zeit) : welleAuslenkung(w, e, 0, xT);
  const yTeilchen = zweite ? yT.summe : yT.y1;
  const u = ueberlagerung(w);
  const gleicheA = Math.abs(w.A - w.A2) < 1e-9;
  const knotenListe = e.stehend && gleicheA ? knoten(w, bereich) : [];
  const setze = (name: keyof WelleWerte) => (v: number) => setW((alt) => ({ ...alt, [name]: v }));
  const ansageText = zweite && !e.stehend ? t.ueberlagerung[u.art] : "";
  const ansage = useRuhigeAnsage(ansageText);
  return (
    <section ref={wurzel} className="bk-uebung phy-baustein" data-physik="welle" data-art={b.art}>
      <Kopf art={t.marke.welle} titel={b.titel} />
      {b.text.trim() && <Md text={b.text} />}
      <Diagramm
        daten="welle"
        x={{ name: welle ? "x" : "t", einheit: welle ? "m" : "s", min: 0, max: bereich, schritt: xB.schritt }}
        y={{ name: "y", einheit: "cm", ...yB }}
        kurven={kurven}
        label={t.welleBild(welle)}
        hoehe={(wd) => Math.min(320, Math.max(220, wd * 0.48))}
        zeiger={xT}
        punkte={[{ x: xT, y: yTeilchen, klasse: "sim-punkt phy-teilchen" }]}
        knoten={knotenListe}
      />
      {(zweite || tempo < 1) && (
        <ul className="sim-legende">
          {zweite && (
            <>
              <li>
                <svg width="26" height="10" aria-hidden>
                  <line x1="1" y1="5" x2="25" y2="5" className="phy-k1" strokeWidth="2" />
                </svg>
                {t.welle1}
              </li>
              <li>
                <svg width="26" height="10" aria-hidden>
                  <line x1="1" y1="5" x2="25" y2="5" className="phy-k2" strokeWidth="2" strokeDasharray="5 4" />
                </svg>
                {t.welle2}
              </li>
              <li>
                <svg width="26" height="10" aria-hidden>
                  <line x1="1" y1="5" x2="25" y2="5" className="phy-k3" strokeWidth="3" />
                </svg>
                {t.summe}
              </li>
            </>
          )}
          {tempo < 1 && <li className="leise">{t.zeitlupe(zahlDe(1 / tempo, 1))}</li>}
        </ul>
      )}
      <div className="reihe sim-knoepfe">
        <button type="button" className="knopf klein" data-knopf="animation" aria-pressed={laeuft} onClick={() => setLaeuft(!laeuft)}>
          {laeuft ? `■ ${t.animationStopp}` : `▶ ${t.animation}`}
        </button>
        <span className="sim-zeit mono">t = {zahlDe(zeit, 1)} s</span>
      </div>
      <div className="sim-unten">
        <fieldset className="sim-regler">
          <legend className="sim-titel">{t.regler}</legend>
          <Regler q={param("A", t.amplitude, "A", "cm", WELLE.A, start.A)} wert={w.A} setze={setze("A")} feldName={t.amplitude} />
          {welle && <Regler q={param("lambda", t.wellenlaenge, "λ", "m", WELLE.lambda, start.lambda)} wert={w.lambda} setze={setze("lambda")} feldName={t.wellenlaenge} />}
          <Regler q={param("f", t.frequenz, "f", "Hz", WELLE.f, start.f)} wert={w.f} setze={setze("f")} feldName={t.frequenz} />
          <Regler q={param("phase", t.phase, "φ", "°", WELLE.phase, start.phase)} wert={w.phase} setze={setze("phase")} feldName={t.phase} />
          <label className="phy-schalter">
            <input type="checkbox" checked={zweite} onChange={(ev) => setZweite(ev.target.checked)} data-feld="zweite" /> {welle ? t.zweite : t.zweiteSchwingung}
          </label>
          {zweite && (
            <>
              <Regler q={param("A2", t.amplitude2, "A₂", "cm", WELLE.A, start.A2)} wert={w.A2} setze={setze("A2")} feldName={t.amplitude2} />
              <Regler q={param("phase2", t.phase2, "φ₂", "°", WELLE.phase, start.phase2)} wert={w.phase2} setze={setze("phase2")} feldName={t.phase2} />
              {welle && (
                <label className="phy-schalter">
                  <input type="checkbox" checked={stehend} onChange={(ev) => setStehend(ev.target.checked)} data-feld="stehend" /> {t.stehend}
                </label>
              )}
            </>
          )}
        </fieldset>
        <div className="sim-ergebnis">
          <b className="sim-titel">{t.werte}</b>
          <dl className="sim-kennwerte">
            <Wert name={t.periode} wert={wertText(k.T, "s", 2)} k="T" />
            {welle && <Wert name={t.ausbreitung} wert={wertText(k.c, "m/s", 2)} k="c" />}
            <Wert name={t.teilchen} wert={`y = ${wertText(yTeilchen, "cm", 1)}`} k="teilchen" />
            {zweite && !e.stehend && <Wert name={t.ampSumme} wert={wertText(u.amplitude, "cm", 2)} k="amplitude" />}
          </dl>
          {zweite && (
            <p className={`meldung ${u.art === "konstruktiv" ? "ok" : "phy-info"} klein phy-ueberlagerung`} data-ueberlagerung={e.stehend ? "stehend" : u.art}>
              {e.stehend ? t.stehendText(wertText(w.lambda / 2, "m", 2)) : t.ueberlagerung[u.art]}
            </p>
          )}
          <p className="sr-only" role="status" aria-live="polite">
            {ansage}
          </p>
        </div>
      </div>
      <div className="reihe sim-knoepfe">
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setW(start);
            setZweite(b.zweite);
            setStehend(welle && b.stehend);
            zeitRef.current = 0;
            setZeit(0);
          }}
        >
          {t.zuruecksetzen}
        </button>
      </div>
      <FrageZurGrafik blockId={b.id} typ={b.typ} f={b.frage} />
    </section>
  );
}
