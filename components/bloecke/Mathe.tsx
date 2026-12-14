"use client";

/**
 * Etappe 12 (Schalter mathe_interaktiv): die Mathe-Bausteine einer Lernseite.
 * - Rechenweg: Schritte einzeln aufdecken (mit Begründung) oder selbst probieren (Zwischenergebnis wird geprüft)
 * - Variante: dieselbe Aufgabe mit neuen Zahlen, Lösung per Formel
 * - Graph: lineare/quadratische Funktion mit Schiebereglern (eigenes SVG)
 * - Waage: lineare Gleichung mit Knöpfen umformen, falsche Umformungen werden erklärt
 * Ohne Schalter (oder außerhalb einer Lernseite) zeigt MatheText nur Aufgabe und Lösung.
 * Rechnen: lib/mathe.ts. Aussehen: mathe.css (ruhige Farbregel: nur die Akzentfarbe des Fachs, --fach).
 */
import "./mathe.css";
import { useId, useMemo, useState } from "react";
import { zufallsGenerator, type Block } from "@/lib/bloecke";
import { eingabeLesen, stimmt, zahlText } from "@/lib/rechnen";
import {
  antwortGleich,
  bruchText,
  eindeutigLoesbar,
  gleichungLesen,
  gleichungText,
  graphKennwerte,
  graphKennwerteText,
  graphTerm,
  graphWert,
  linearText,
  loesung,
  mal,
  plus,
  RECHENART_ZEICHEN,
  umformen,
  varianteWerte,
  vorlageEinsetzen,
  waageFertig,
  waageTipp,
  type Bruch,
  type Gleichung,
  type GraphWerte,
  type Linear,
  type Rechenart,
  type Seite,
} from "@/lib/mathe";
import Md from "./Md";
import { useMatheInteraktiv } from "./mathe-kontext";
import { FeldHinweis, useFeldSofort } from "@/components/ueben/FeldSofort";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type B<T extends Block["typ"]> = Extract<Block, { typ: T }>;
export type MatheBlock = B<"rechenweg"> | B<"variante"> | B<"graph"> | B<"waage">;

/** Ein Mathe-Baustein: interaktiv mit Schalter, sonst als Text */
export default function MatheBaustein({ b }: { b: MatheBlock }) {
  const an = useMatheInteraktiv();
  if (!an) return <MatheText b={b} />;
  switch (b.typ) {
    case "rechenweg":
      return <Rechenweg b={b} />;
    case "variante":
      return <Variante b={b} />;
    case "graph":
      return <Graph b={b} />;
    case "waage":
      return <Waage b={b} />;
  }
}

function Kopf({ titel, art }: { titel: string; art: string }) {
  return (
    <header className="mathe-kopf">
      <span className="mathe-art">{art}</span>
      {titel && <h3>{titel}</h3>}
    </header>
  );
}

/* ------------------------------ ohne Schalter: Text ------------------------------ */

function varianteStart(b: B<"variante">, runde: number) {
  return varianteWerte((v) => zufallsGenerator(`${b.id}:${runde}:${v}`), b.variablen, b.ergebnisse, b.ganzzahlig);
}

function loesungText(b: B<"variante">, loesungen: (number | null)[], ergebnis: string) {
  return b.ergebnisse.map((e, i) => `${e.name || ergebnis} = ${loesungen[i] === null ? "?" : zahlText(loesungen[i]!, b.stellen)}${b.einheit ? ` ${b.einheit}` : ""}`).join(", ");
}

/** Aufgabe und Lösung als einfacher Text – so sieht man die Bausteine ohne Schalter */
export function MatheText({ b }: { b: MatheBlock }) {
  const t = TEXTE[useSprache()].mathe;
  let aufgabe: string;
  let loesungMd: string;
  switch (b.typ) {
    case "rechenweg":
      aufgabe = b.aufgabe;
      loesungMd = b.schritte.map((s, i) => `${i + 1}. ${s.rechnung.replace(/\n+/g, " ")}${s.warum ? ` – *${s.warum.replace(/\n+/g, " ")}*` : ""}`).join("\n");
      break;
    case "variante": {
      const { werte, loesungen } = varianteStart(b, 0);
      aufgabe = vorlageEinsetzen(b.aufgabe, werte, b.stellen);
      loesungMd = [...b.schritte.map((s, i) => `${i + 1}. ${vorlageEinsetzen(s.rechnung, werte, b.stellen).replace(/\n+/g, " ")}`), "", `**${loesungText(b, loesungen, t.ergebnis)}**`].join("\n");
      break;
    }
    case "graph": {
      const w = { k: b.k, d: b.d, a: b.a, b: b.b, c: b.c };
      aufgabe = [b.text, graphTerm(b.art, w)].filter((x) => x.trim()).join("\n\n");
      loesungMd = graphKennwerteText(b.art, w);
      break;
    }
    case "waage": {
      const g = gleichungLesen(b.links, b.rechts);
      const x = g ? loesung(g) : null;
      aufgabe = [b.text, t.loese(b.links, b.rechts)].filter((x) => x.trim()).join("\n\n");
      loesungMd = x ? `x = ${bruchText(x)}` : "";
      break;
    }
  }
  return (
    <section className="bk-uebung mathe-text" data-mathe="text" data-typ={b.typ}>
      {b.titel && <h3>{b.titel}</h3>}
      <Md text={aufgabe} />
      {loesungMd && (
        <div className="mathe-text-loesung">
          <b>{t.loesung}</b>
          <Md text={loesungMd} />
        </div>
      )}
    </section>
  );
}

/* ------------------------------ Rechenweg ------------------------------ */

function Rechenweg({ b }: { b: B<"rechenweg"> }) {
  const schritte = b.schritte.filter((s) => s.rechnung.trim());
  const kannProbieren = schritte.some((s) => s.ergebnis.trim());
  const [modus, setModus] = useState<"ansehen" | "probieren">("ansehen");
  const [offen, setOffen] = useState(0);
  const [selbst, setSelbst] = useState<Record<number, boolean>>({});
  const [eingabe, setEingabe] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const feld = useId();
  const t = TEXTE[useSprache()].mathe;
  // Schalter feld_sofort: beim Selbst-Probieren meldet sich das Feld beim Verlassen (die Meldung nach „Prüfen“ ersetzt es)
  const sofort = useFeldSofort();
  const von = () => {
    setOffen(0);
    setSelbst({});
    setEingabe("");
    setMeldung(null);
    sofort.leeren();
  };
  const naechster = schritte[offen];
  const aufdecken = (allein: boolean) => {
    if (allein) setSelbst((s) => ({ ...s, [offen]: true }));
    setOffen((n) => n + 1);
    setEingabe("");
    sofort.leeren();
  };
  const pruefen = () => {
    if (!naechster || !eingabe.trim()) return;
    sofort.leeren();
    if (antwortGleich(eingabe, naechster.ergebnis)) {
      setMeldung({ ok: true, text: t.richtigIst(naechster.ergebnis) });
      aufdecken(true);
    } else setMeldung({ ok: false, text: t.stimmtNicht(naechster.warum) });
  };
  const probieren = modus === "probieren" && naechster?.ergebnis.trim();
  return (
    <section className="bk-uebung mathe mathe-rechenweg" data-mathe="rechenweg">
      <Kopf titel={b.titel} art={t.rechenweg} />
      {kannProbieren && (
        <div className="mathe-modus" role="group" aria-label={t.modus}>
          {(["ansehen", "probieren"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={modus === m}
              className={modus === m ? "an" : ""}
              onClick={() => {
                setModus(m);
                von();
              }}
            >
              {m === "ansehen" ? t.schrittFuerSchritt : t.selbstProbieren}
            </button>
          ))}
        </div>
      )}
      <div className="mathe-aufgabe">
        <Md text={b.aufgabe} />
      </div>
      <ol className="mathe-schritte">
        {schritte.slice(0, offen).map((s, i) => (
          <li key={i} className={selbst[i] ? "selbst" : ""} data-schritt={i}>
            <div className="mathe-rechnung">
              <Md text={s.rechnung} />
              {selbst[i] && (
                <span className="mathe-haken" aria-label={t.selbstGerechnet}>
                  ✓
                </span>
              )}
            </div>
            {s.warum.trim() && (
              <p className="mathe-warum">
                <b>{t.warum}</b> {s.warum}
              </p>
            )}
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="mathe-live">
        {meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</p>}
      </div>
      {naechster ? (
        probieren ? (
          <div className="mathe-probieren">
            <label htmlFor={feld}>
              {t.schrittFrage(offen + 1)} <span className="leise klein">{t.schrittArt}</span>
            </label>
            <div className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
              <input
                id={feld}
                className={`eingabe mono mathe-eingabe${sofort.klasse("schritt")}`}
                value={eingabe}
                autoComplete="off"
                onChange={(e) => {
                  sofort.aendern("schritt");
                  setEingabe(e.target.value);
                }}
                onBlur={sofort.aktiv ? (e) => sofort.verlassen("schritt", eingabe, () => antwortGleich(eingabe, naechster.ergebnis), e) : undefined}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    pruefen();
                  }
                }}
              />
              <button type="button" className="knopf klein" onClick={pruefen} disabled={!eingabe.trim()} data-pruefen>
                {t.pruefen}
              </button>
              <button
                type="button"
                className="knopf geist klein"
                data-pruefen
                onClick={() => {
                  setMeldung(null);
                  aufdecken(false);
                }}
              >
                {t.schrittZeigen}
              </button>
              {sofort.aktiv && <FeldHinweis zustand={sofort.zustand("schritt")} />}
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="knopf klein mathe-weiter"
            onClick={() => {
              setMeldung(null);
              aufdecken(false);
            }}
          >
            {t.naechsterSchritt(offen + 1, schritte.length)}
          </button>
        )
      ) : (
        <div className="reihe" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="mathe-fertig">
            {modus === "probieren" ? t.fertigSelbst(Object.keys(selbst).length, schritte.filter((s) => s.ergebnis.trim()).length) : t.alleAufgedeckt}
          </span>
          <button type="button" className="knopf geist klein" onClick={von}>
            {t.vonVorn}
          </button>
        </div>
      )}
    </section>
  );
}

/* ------------------------------ Variante ------------------------------ */

function Variante({ b }: { b: B<"variante"> }) {
  const [runde, setRunde] = useState(0);
  const { werte, loesungen } = useMemo(() => varianteStart(b, runde), [b, runde]);
  const [eingaben, setEingaben] = useState<string[]>([]);
  const [geprueft, setGeprueft] = useState<boolean[] | null>(null);
  const [wegOffen, setWegOffen] = useState(false);
  const [allein, setAllein] = useState(0);
  const basis = useId();
  const t = TEXTE[useSprache()].mathe;
  // Schalter feld_sofort: ein Ergebnisfeld passt, wenn es zu irgendeiner Lösung passt (Reihenfolge egal, wie beim Prüfen)
  const sofort = useFeldSofort();
  const e = (x: string) => vorlageEinsetzen(x, werte, b.stellen);
  const passt = (wert: string) => {
    const x = eingabeLesen(wert);
    return x !== null && loesungen.some((l) => l !== null && stimmt(x, l, b.stellen));
  };
  const pruefen = () => {
    sofort.leeren();
    // mehrere Ergebnisse (x₁, x₂) dürfen in beliebiger Reihenfolge stehen
    const frei = loesungen.map((l) => l);
    const ok = b.ergebnisse.map((_, i) => {
      const x = eingabeLesen(eingaben[i] ?? "");
      if (x === null) return false;
      const j = frei.findIndex((l) => l !== null && stimmt(x, l, b.stellen));
      if (j < 0) return false;
      frei[j] = null;
      return true;
    });
    setGeprueft(ok);
    if (ok.every(Boolean) && !wegOffen) setAllein((n) => n + 1);
  };
  const neu = () => {
    setRunde((r) => r + 1);
    setEingaben([]);
    setGeprueft(null);
    setWegOffen(false);
    sofort.leeren();
  };
  const alleRichtig = geprueft?.every(Boolean);
  return (
    <section className="bk-uebung mathe mathe-variante" data-mathe="variante" data-runde={runde}>
      <Kopf titel={b.titel} art={t.variante(runde + 1)} />
      <div className="mathe-aufgabe" aria-live="polite">
        <Md text={e(b.aufgabe)} />
      </div>
      <div className="mathe-ergebnisse">
        {b.ergebnisse.map((x, i) => (
          <div key={i} className="mathe-ergebnis">
            <label htmlFor={`${basis}-${i}`} className="mono">
              {x.name || t.ergebnis} =
            </label>
            <input
              id={`${basis}-${i}`}
              className={`eingabe bk-zahl${geprueft ? (geprueft[i] ? " richtig" : " falsch") : ""}${sofort.klasse(i, Boolean(geprueft))}`}
              inputMode="decimal"
              autoComplete="off"
              value={eingaben[i] ?? ""}
              onBlur={sofort.aktiv && !geprueft ? (ev) => sofort.verlassen(i, eingaben[i] ?? "", () => passt(eingaben[i] ?? ""), ev) : undefined}
              onChange={(ev) => {
                sofort.aendern(i);
                const n = [...eingaben];
                n[i] = ev.target.value;
                setEingaben(n);
                setGeprueft(null);
              }}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") {
                  ev.preventDefault();
                  pruefen();
                }
              }}
            />
            {b.einheit && <span>{b.einheit}</span>}
            {sofort.aktiv && !geprueft && <FeldHinweis zustand={sofort.zustand(i)} />}
          </div>
        ))}
        {b.stellen > 0 && <span className="leise klein">{t.genau(b.stellen)}</span>}
      </div>
      <div aria-live="polite" className="mathe-live">
        {geprueft && <p className={`meldung ${alleRichtig ? "ok" : "fehler"} klein`}>{alleRichtig ? t.richtig : t.nochNichtGanz}</p>}
      </div>
      <div className="reihe" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="knopf klein" onClick={pruefen} data-pruefen>
          {t.pruefen}
        </button>
        <button type="button" className="knopf geist klein mathe-neu" onClick={neu}>
          {t.neueZahlen}
        </button>
        {allein > 0 && (
          <span className="mathe-zaehler klein">
            {t.allein(allein)}
          </span>
        )}
      </div>
      <details className="mathe-weg" open={wegOffen} onToggle={(ev) => setWegOffen((ev.target as HTMLDetailsElement).open)}>
        <summary>{t.wegUndLoesung}</summary>
        <ol className="mathe-schritte">
          {b.schritte.map((s, i) => (
            <li key={i}>
              <div className="mathe-rechnung">
                <Md text={e(s.rechnung)} />
              </div>
              {s.warum.trim() && (
                <p className="mathe-warum">
                  <b>{t.warum}</b> {e(s.warum)}
                </p>
              )}
            </li>
          ))}
        </ol>
        <p className="mathe-loesung" data-loesung={loesungen.map((l) => (l === null ? "" : String(Math.round(l * 1e9) / 1e9))).join(";")}>
          <b>{t.loesungDoppelpunkt}</b> {loesungText(b, loesungen, t.ergebnis)}
        </p>
      </details>
    </section>
  );
}

/* ------------------------------ Graph ------------------------------ */

const W = 400;
const H = 280;

function gitter(spanne: number) {
  const roh = spanne / 10;
  const p = 10 ** Math.floor(Math.log10(roh));
  return [1, 2, 5, 10].map((f) => f * p).find((x) => x >= roh) ?? roh;
}

function linien(min: number, max: number, g: number) {
  const aus: number[] = [];
  for (let v = Math.ceil(min / g) * g; v <= max + 1e-9 && aus.length < 60; v += g) aus.push(Math.round(v * 1e9) / 1e9);
  return aus;
}

/** Bereich der Schieberegler je Parameter (der Startwert liegt immer drin) */
const REGLER: Record<keyof GraphWerte, { min: number; max: number; schritt: number; name: string }> = {
  k: { min: -5, max: 5, schritt: 0.25, name: "Steigung k" },
  d: { min: -10, max: 10, schritt: 0.5, name: "Achsenabschnitt d" },
  a: { min: -3, max: 3, schritt: 0.25, name: "a (Öffnung)" },
  b: { min: -10, max: 10, schritt: 0.5, name: "b" },
  c: { min: -10, max: 10, schritt: 0.5, name: "c (Verschiebung nach oben/unten)" },
};

function Graph({ b }: { b: B<"graph"> }) {
  const start: GraphWerte = useMemo(() => ({ k: b.k, d: b.d, a: b.a, b: b.b, c: b.c }), [b.k, b.d, b.a, b.b, b.c]);
  const [w, setW] = useState<GraphWerte>(start);
  const t = TEXTE[useSprache()].mathe;
  const namen: (keyof GraphWerte)[] = b.art === "linear" ? ["k", "d"] : ["a", "b", "c"];
  const { xMin, xMax, yMin, yMax } = b.xMin < b.xMax && b.yMin < b.yMax ? b : { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
  const sx = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
  const sy = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;
  const gx = gitter(xMax - xMin);
  const gy = gitter(yMax - yMin);
  let pfad = "";
  const n = 240;
  for (let i = 0; i <= n; i++) {
    const x = xMin + ((xMax - xMin) * i) / n;
    const py = Math.max(-H, Math.min(2 * H, sy(graphWert(b.art, w, x))));
    pfad += `${i ? "L" : "M"}${sx(x).toFixed(1)},${py.toFixed(1)}`;
  }
  const { nullstellen, scheitel } = graphKennwerte(b.art, w);
  const drin = (x: number, y: number) => x >= xMin && x <= xMax && y >= yMin && y <= yMax;
  const term = graphTerm(b.art, w);
  const kennwerte = graphKennwerteText(b.art, w);
  const y0 = graphWert(b.art, w, 0);
  return (
    <section className="bk-uebung mathe mathe-graph" data-mathe="graph">
      <Kopf titel={b.titel} art={b.art === "linear" ? t.linear : t.quadratisch} />
      {b.text.trim() && <Md text={b.text} />}
      <svg viewBox={`0 0 ${W} ${H}`} className="bk-graph mathe-svg" role="img" aria-label={t.graphVon(term, kennwerte)}>
        {linien(xMin, xMax, gx).map((x) => (
          <line key={`x${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={H} className="bk-gitter" />
        ))}
        {linien(yMin, yMax, gy).map((y) => (
          <line key={`y${y}`} x1={0} x2={W} y1={sy(y)} y2={sy(y)} className="bk-gitter" />
        ))}
        {yMin <= 0 && yMax >= 0 && <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} className="bk-achse" />}
        {xMin <= 0 && xMax >= 0 && <line x1={sx(0)} x2={sx(0)} y1={0} y2={H} className="bk-achse" />}
        {linien(xMin, xMax, gx)
          .filter((x) => x !== 0 && sx(x) > 14 && sx(x) < W - 14)
          .map((x) => (
            <text key={`tx${x}`} x={sx(x)} y={Math.min(H - 4, Math.max(12, sy(0) + 13))} className="bk-zahl-text" textAnchor="middle">
              {zahlText(x, 3)}
            </text>
          ))}
        {linien(yMin, yMax, gy)
          .filter((y) => y !== 0 && sy(y) > 12 && sy(y) < H - 8)
          .map((y) => (
            <text key={`ty${y}`} x={Math.min(W - 4, Math.max(4, sx(0) + 4))} y={sy(y) + 4} className="bk-zahl-text">
              {zahlText(y, 3)}
            </text>
          ))}
        <path d={pfad} className="mathe-kurve" vectorEffect="non-scaling-stroke" />
        {drin(0, y0) && <circle cx={sx(0)} cy={sy(y0)} r={4} className="mathe-punkt-y" />}
        {nullstellen !== "alle" && nullstellen.filter((x) => drin(x, 0)).map((x) => <circle key={x} cx={sx(x)} cy={sy(0)} r={5} className="mathe-punkt-null" />)}
        {scheitel && drin(...scheitel) && <circle cx={sx(scheitel[0])} cy={sy(scheitel[1])} r={7} className="mathe-punkt-scheitel" />}
      </svg>
      <p className="mathe-term mono" aria-live="polite">
        {term}
      </p>
      <p className="mathe-kennwerte klein">{kennwerte}</p>
      <div className="bk-regler">
        {namen.map((p) => {
          const r = REGLER[p];
          const min = Math.min(r.min, start[p]);
          const max = Math.max(r.max, start[p]);
          return (
            <label key={p} className="bk-regler-zeile">
              <span className="mono">
                {p} = <b>{zahlText(w[p], 3)}</b>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={r.schritt}
                value={w[p]}
                data-param={p}
                onChange={(e) => setW((x) => ({ ...x, [p]: Number(e.target.value) }))}
                aria-label={t.parameter(t.regler[p])}
                aria-valuetext={`${p} = ${zahlText(w[p], 3)}`}
              />
            </label>
          );
        })}
        <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => setW(start)}>
          {t.zuruecksetzen}
        </button>
      </div>
    </section>
  );
}

/* ------------------------------ Waage ------------------------------ */

type Zeile = { g: Gleichung; text: string };

function wert(l: Linear, x: Bruch) {
  return plus(mal(l.x, x), l.c);
}

function Waage({ b }: { b: B<"waage"> }) {
  const start = useMemo(() => gleichungLesen(b.links, b.rechts), [b.links, b.rechts]);
  const [verlauf, setVerlauf] = useState<Zeile[]>([]);
  const [falsch, setFalsch] = useState<{ g?: Gleichung; grund: string; text: string } | null>(null);
  const [zahl, setZahl] = useState("");
  const [seite, setSeite] = useState<Seite>("beide");
  const [tipp, setTipp] = useState<string | null>(null);
  const basis = useId();
  const t = TEXTE[useSprache()].mathe;
  if (!start || !eindeutigLoesbar(start)) {
    return (
      <section className="bk-uebung mathe mathe-waage" data-mathe="waage">
        <Kopf titel={b.titel} art={t.waage} />
        <p className="meldung fehler klein">
          {t.nichtUmformbar}
        </p>
      </section>
    );
  }
  const jetzt = verlauf.length ? verlauf[verlauf.length - 1].g : start;
  const fertig = waageFertig(jetzt);
  const x = loesung(start);
  const kippt = falsch?.g ? Math.sign(wertVergleich(falsch.g, x!)) : 0;
  const anzeige = falsch?.g ?? jetzt;
  const los = (art: Rechenart) => {
    setTipp(null);
    if (!zahl.trim()) {
      setFalsch({ grund: t.zuerstZahl, text: RECHENART_ZEICHEN[art] });
      return;
    }
    const u = umformen(jetzt, art, zahl, seite);
    if (u.ok) {
      setVerlauf((v) => [...v, { g: u.g, text: u.text }]);
      setFalsch(null);
      setZahl("");
    } else setFalsch(u);
  };
  const SEITEN: [Seite, string][] = [
    ["beide", t.seiten.beide],
    ["links", t.seiten.links],
    ["rechts", t.seiten.rechts],
  ];
  return (
    <section className="bk-uebung mathe mathe-waage" data-mathe="waage">
      <Kopf titel={b.titel} art={t.waage} />
      {b.text.trim() && <Md text={b.text} />}
      <div className={`mw-waage${kippt ? " kippt" : ""}`} data-kippt={kippt} style={{ ["--kipp" as string]: `${kippt * -7}deg` }} aria-hidden>
        <div className="mw-balken">
          <span className="mw-schale">{linearText(anzeige.l)}</span>
          <span className="mw-gleich">{kippt ? "≠" : "="}</span>
          <span className="mw-schale">{linearText(anzeige.r)}</span>
        </div>
        <div className="mw-fuss" />
      </div>
      <ol className="mw-verlauf" aria-label={t.umformungen}>
        <li>
          <span className="mono">{gleichungText(start)}</span>
        </li>
        {verlauf.map((z, i) => (
          <li key={i}>
            <span className="mono">{gleichungText(z.g)}</span>
            <span className="mw-schritt mono">| {z.text}</span>
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="mathe-live">
        {falsch && (
          <p className="meldung fehler klein mw-falsch">
            <b>{falsch.text}:</b> {falsch.grund}
          </p>
        )}
        {tipp && !falsch && <p className="meldung klein mw-tipp">💡 {tipp}</p>}
        {fertig && (
          <p className="meldung ok klein mw-geschafft">
            {t.geschafft} <b className="mono">{fertig}</b>
            {t.probe(gleichungText(start), bruchText(wert(start.l, x!)), bruchText(wert(start.r, x!)))}
          </p>
        )}
      </div>
      {!fertig && (
        <div className="mw-steuerung">
          <div className="reihe" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <label htmlFor={`${basis}-zahl`}>{t.zahlOderTerm}</label>
            <input
              id={`${basis}-zahl`}
              className="eingabe mono mw-zahl"
              value={zahl}
              autoComplete="off"
              placeholder={t.zahlPlatzhalter}
              onChange={(e) => setZahl(e.target.value)}
            />
          </div>
          <div className="mw-knoepfe" role="group" aria-label={t.umformung}>
            {(["-", "+", "*", "/"] as Rechenart[]).map((art) => (
              <button
                key={art}
                type="button"
                className="knopf klein mw-op"
                data-op={art}
                onClick={() => los(art)}
                aria-label={`${t.rechenart[art]} ${zahl || t.zahl} ${SEITEN.find((s) => s[0] === seite)![1]}`}
              >
                {RECHENART_ZEICHEN[art]} {zahl.trim() || "…"}
              </button>
            ))}
          </div>
          <fieldset className="mw-seite">
            <legend className="leise klein">{t.woRechnen}</legend>
            {SEITEN.map(([s, text]) => (
              <label key={s} className="mw-seite-wahl">
                <input type="radio" name={`${basis}-seite`} value={s} checked={seite === s} onChange={() => setSeite(s)} /> {text}
              </label>
            ))}
          </fieldset>
        </div>
      )}
      <div className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
        {!fertig && (
          <button type="button" className="knopf geist klein" onClick={() => (setFalsch(null), setTipp(waageTipp(jetzt)))}>
            {t.tipp}
          </button>
        )}
        {verlauf.length > 0 && (
          <button type="button" className="knopf geist klein" onClick={() => (setVerlauf((v) => v.slice(0, -1)), setFalsch(null))}>
            {t.rueckgaengig}
          </button>
        )}
        {(verlauf.length > 0 || falsch) && (
          <button type="button" className="knopf geist klein" onClick={() => (setVerlauf([]), setFalsch(null), setTipp(null))}>
            {t.vonVorn}
          </button>
        )}
      </div>
    </section>
  );
}

/** Links minus rechts bei der richtigen Lösung: ≠ 0 heißt, die Waage kippt (positiv = links schwerer) */
function wertVergleich(g: Gleichung, x: Bruch) {
  const d = wert(g.l, x);
  const r = wert(g.r, x);
  return d.z * r.n - r.z * d.n;
}
