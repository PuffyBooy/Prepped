"use client";

/**
 * Baustein „Molekül“ (Schalter molekuel): Strukturformel (Valenzstrich mit freien Elektronenpaaren oder Skelett) und ein
 * drehbares 3D-Kugel-Stab-Modell – beides selbst als SVG gezeichnet (keine fremden Programme). Die Chemie (Wasserstoff
 * ergänzen, 3D-/2D-Anordnung, funktionelle Gruppen) steht in lib/chemie/molekuel.ts.
 *   - Drehen: ziehen (Maus/Finger), Pfeiltasten oder Knöpfe; + / − zoomen; 0 setzt zurück. „Drehen lassen“ nur auf Knopfdruck.
 *   - Funktionelle Gruppen markiert und antippbar (im Bild oder als Knopf) mit Erklärung; Frage „Finde die …-Gruppe“.
 *   - Elementfarben CPK, Beschriftung in Farben, die hell und dunkel lesbar sind (chemie.css).
 * Gerechnet wird erst im Browser (am Server ein Platzhalter gleicher Größe), so bleibt das Bild überall gleich.
 * Ohne Schalter steht der Baustein als Text da (molekuelText).
 */
import "./chemie.css";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { molekuelAusBlock, molekuelFinde, molekuelFormelText, molekuelName, molekuelText, type MolekuelBlock } from "@/lib/chemie/bausteine";
import { cpkFarbe, elementName } from "@/lib/chemie/elemente";
import { ladungText } from "@/lib/chemie/formel";
import { GRUPPEN_TEXTE } from "@/lib/chemie/gruppen-texte";
import { freiePaarRichtungen, layout2d, nachbarListe, type Gruppe, type Molekuel } from "@/lib/chemie/molekuel";
import { useSprache } from "@/components/SprachKontext";
import { bewegungAn } from "@/components/wow/bewegung";
import { feiern } from "@/components/wow/feier";
import Md from "./Md";
import { useChemieAn } from "./chemie-kontext";
import { CHEMIE_TEXTE } from "./chemie-texte";

const nichts = () => () => {};
const imBrowser = () => true;
const amServer = () => false;

/** Baustein auf der Lernseite: mit Schalter interaktiv, sonst als Text */
export function MolekuelBaustein({ b }: { b: MolekuelBlock }) {
  const { molekuel: an } = useChemieAn();
  const browser = useSyncExternalStore(nichts, imBrowser, amServer);
  const schluessel = JSON.stringify([b.vorlage, b.atome, b.bindungen, b.wasserstoff, b.formel]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- der Schlüssel enthält alles, was das Molekül bestimmt
  const ergebnis = useMemo(() => (an && browser ? molekuelAusBlock(b) : null), [an, browser, schluessel]);
  if (!an)
    return (
      <div className="fb-ersatz" data-ersatz="molekuel">
        <Md text={molekuelText(b)} />
      </div>
    );
  if (!ergebnis) return <MolekuelPlatzhalter b={b} />;
  if (!ergebnis.ok)
    return (
      <div className="fb-ersatz" data-ersatz="molekuel">
        <Md text={molekuelText(b)} />
      </div>
    );
  return <MolekuelAnsicht key={schluessel} b={b} m={ergebnis.molekuel} formel={molekuelFormelText(b, ergebnis)} finde={molekuelFinde(b, ergebnis)} />;
}

function MolekuelPlatzhalter({ b }: { b: MolekuelBlock }) {
  const t = CHEMIE_TEXTE[useSprache()].molekuel;
  return (
    <section className="bk-uebung mol-baustein" data-mol-laedt="">
      <header className="mol-kopf">
        <span className="mol-art">{t.marke}</span>
        <h3>{molekuelName(b) || t.marke}</h3>
      </header>
      <div className="mol-platzhalter" aria-hidden />
    </section>
  );
}

type FindeStand = { art: "richtig" | "falsch"; text: string } | null;

function MolekuelAnsicht({ b, m, formel, finde }: { b: MolekuelBlock; m: Molekuel; formel: string; finde: Gruppe["art"] | null }) {
  const sprache = useSprache();
  const t = CHEMIE_TEXTE[sprache].molekuel;
  const gt = GRUPPEN_TEXTE[sprache];
  const name = molekuelName(b) || t.marke;
  const [strich, setStrich] = useState<"valenz" | "skelett">(b.strich === "skelett" ? "skelett" : "valenz");
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [stand, setStand] = useState<FindeStand>(null);
  const [geloest, setGeloest] = useState(false);
  const [versuche, setVersuche] = useState(0);
  const wurzel = useRef<HTMLElement>(null);
  const zeigeStruktur = b.ansicht !== "modell";
  const zeigeModell = b.ansicht !== "struktur";
  const frageOffen = !!finde && !geloest;
  // Gruppen sichtbar: wenn markiert (und keine offene Frage) – nach der Frage die gesuchte Gruppe
  const gruppenSichtbar = !frageOffen && (b.gruppen || geloest);
  const sichtbareGruppen = gruppenSichtbar ? m.gruppen.map((g, i) => ({ g, i })).filter(({ g }) => b.gruppen || g.art === finde) : [];
  const auswahl = gewaehlt !== null ? m.gruppen[gewaehlt] : null;
  const markiert = useMemo(() => new Set(auswahl?.atome ?? []), [auswahl]);
  const interaktiv = frageOffen || b.gruppen;

  const atomAntippen = (i: number) => {
    const gi = m.gruppen.findIndex((g) => g.atome.includes(i));
    const el = m.atome[i].el;
    if (frageOffen && finde) {
      if (gi >= 0 && m.gruppen[gi].art === finde) {
        setGeloest(true);
        setGewaehlt(gi);
        setStand({ art: "richtig", text: t.richtig(gt[finde].name) });
        feiern(wurzel.current?.querySelector(".mol-meldung") ?? wurzel.current);
      } else {
        setVersuche((v) => v + 1);
        setStand({ art: "falsch", text: gi >= 0 ? t.falschGruppe(el, gt[m.gruppen[gi].art].name) : t.falsch(el) });
      }
      return;
    }
    if (!gruppenSichtbar) return;
    setGewaehlt(gi >= 0 && sichtbareGruppen.some((x) => x.i === gi) ? (gewaehlt === gi ? null : gi) : null);
  };
  const loesungZeigen = () => {
    if (!finde) return;
    const gi = m.gruppen.findIndex((g) => g.art === finde);
    setGeloest(true);
    setGewaehlt(gi);
    setStand(null);
  };
  const elemente = [...new Set(m.atome.map((a) => a.el))].sort((a, c) => (a === "C" ? -1 : c === "C" ? 1 : a === "H" ? -1 : c === "H" ? 1 : a.localeCompare(c)));

  return (
    <section ref={wurzel} className="bk-uebung mol-baustein" data-mol={b.vorlage || "eigen"} data-finde={finde ?? undefined} data-geloest={geloest ? "" : undefined}>
      <header className="mol-kopf">
        <span className="mol-art">{t.marke}</span>
        <h3>{name}</h3>
        {formel && (
          <p className="mol-formel">
            <span className="leise">{t.summenformel}:</span> <b data-summenformel>{formel}</b>
          </p>
        )}
      </header>
      {b.text?.trim() && <Md text={b.text} />}
      {finde && (
        <p className="mol-frage" data-test="mol-frage">
          <b>{t.finde(gt[finde].name)}</b>
        </p>
      )}

      <div className={`mol-flaechen${zeigeStruktur && zeigeModell ? " zwei" : ""}`}>
        {zeigeStruktur && (
          <figure className="mol-feld">
            <div className="mol-feld-kopf">
              <figcaption>{t.struktur}</figcaption>
              <div className="mol-umschalter" role="group" aria-label={t.strichWahl}>
                {(["valenz", "skelett"] as const).map((s) => (
                  <button key={s} type="button" className="knopf geist klein" aria-pressed={strich === s} data-strich={s} onClick={() => setStrich(s)}>
                    {s === "valenz" ? t.valenz : t.skelett}
                  </button>
                ))}
              </div>
            </div>
            <Struktur m={m} skelett={strich === "skelett"} gruppen={sichtbareGruppen} gewaehlt={gewaehlt} interaktiv={interaktiv} onAtom={atomAntippen} onGruppe={(i) => setGewaehlt(gewaehlt === i ? null : i)} label={t.strukturLabel(name, formel)} atomLabel={(i) => t.atom(i + 1, elementName(m.atome[i].el, sprache), m.atome[i].el)} />
          </figure>
        )}
        {zeigeModell && (
          <figure className="mol-feld">
            <div className="mol-feld-kopf">
              <figcaption>{t.modell}</figcaption>
            </div>
            <Modell3d m={m} markiert={markiert} onAtom={atomAntippen} tastaturAtome={interaktiv && !zeigeStruktur} label={t.modellLabel(name, m.atome.length)} atomLabel={(i) => t.atom(i + 1, elementName(m.atome[i].el, sprache), m.atome[i].el)} />
          </figure>
        )}
      </div>

      <ul className="mol-legende" aria-label={t.elemente}>
        {elemente.map((el) => (
          <li key={el}>
            <svg width="14" height="14" aria-hidden>
              <circle cx="7" cy="7" r="6" fill={cpkFarbe(el)} className="mol-legende-punkt" />
            </svg>
            <b>{el}</b> {elementName(el, sprache)}
          </li>
        ))}
      </ul>

      {gruppenSichtbar && b.gruppen && (
        <div className="mol-gruppen">
          <p className="mol-gruppen-titel">
            <b>{t.gruppen}</b> {sichtbareGruppen.length ? <span className="leise">{t.gruppenHinweis}</span> : <span className="leise">{t.keineGruppen}</span>}
          </p>
          {sichtbareGruppen.length > 0 && (
            <div className="reihe mol-gruppen-knoepfe">
              {sichtbareGruppen.map(({ g, i }) => (
                <button key={i} type="button" className={`mol-gruppe-knopf g-${g.art}`} aria-pressed={gewaehlt === i} data-gruppe={g.art} onClick={() => setGewaehlt(gewaehlt === i ? null : i)}>
                  {gt[g.art].name} <span className="mono">{gt[g.art].formel}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mol-live" aria-live="polite">
        {stand && (
          <p className={`meldung mol-meldung ${stand.art === "richtig" ? "ok" : "fehler"}`} data-ergebnis={stand.art}>
            {stand.text}
          </p>
        )}
        {auswahl && (gruppenSichtbar || geloest) && (
          <div className={`mol-erklaerung g-${auswahl.art}`} data-erklaerung={auswahl.art}>
            <b>
              {gt[auswahl.art].name} <span className="mono">{gt[auswahl.art].formel}</span>
            </b>
            <p>
              {gt[auswahl.art].erklaerung}
              {auswahl.zusatz ? ` ${t.hier[auswahl.zusatz]}` : ""}
            </p>
          </div>
        )}
      </div>
      {frageOffen && versuche > 0 && (
        <p>
          <button type="button" className="knopf geist klein" onClick={loesungZeigen}>
            {t.loesung}
          </button>
        </p>
      )}
    </section>
  );
}

/* ------------------------------ Strukturformel (2D) ------------------------------ */

const BINDUNG_PX = 42;

function Struktur({
  m,
  skelett,
  gruppen,
  gewaehlt,
  interaktiv,
  onAtom,
  onGruppe,
  label,
  atomLabel,
}: {
  m: Molekuel;
  skelett: boolean;
  gruppen: { g: Gruppe; i: number }[];
  gewaehlt: number | null;
  interaktiv: boolean;
  onAtom: (i: number) => void;
  onGruppe: (i: number) => void;
  label: string;
  atomLabel: (i: number) => string;
}) {
  const lay = useMemo(() => layout2d(m, skelett), [m, skelett]);
  const nb = useMemo(() => nachbarListe(m), [m]);
  const sichtbar = new Set(lay.atome);
  const P = (i: number) => {
    const p = lay.pos.get(i)!;
    return [p[0] * BINDUNG_PX, p[1] * BINDUNG_PX] as const;
  };
  // Beschriftung: im Skelett nur Nicht-C (mit ihren H, z. B. OH) und einzelne C; sonst jedes Atom
  const versteckteH = (i: number) => (skelett ? nb[i].filter((x) => m.atome[x.j].el === "H" && !sichtbar.has(x.j)).length : 0);
  const mitText = (i: number) => !skelett || m.atome[i].el !== "C" || nb[i].filter((x) => sichtbar.has(x.j)).length === 0 || m.atome[i].ladung !== 0;
  const xs = lay.atome.map((i) => P(i)[0]);
  const ys = lay.atome.map((i) => P(i)[1]);
  const rand = 30;
  const minX = Math.min(...xs) - rand;
  const minY = Math.min(...ys) - rand;
  const breite = Math.max(...xs) - Math.min(...xs) + 2 * rand;
  const hoehe = Math.max(...ys) - Math.min(...ys) + 2 * rand;
  const r1 = (x: number) => Math.round(x * 10) / 10;

  const bindungen = m.bindungen.filter((x) => sichtbar.has(x.a) && sichtbar.has(x.b));
  const kuerzen = (i: number) => (mitText(i) ? (versteckteH(i) ? 12 : 10) : 0);

  return (
    <svg className="mol-struktur" viewBox={`${r1(minX)} ${r1(minY)} ${r1(breite)} ${r1(hoehe)}`} style={{ maxWidth: Math.max(160, breite * 1.35) }} role="img" aria-label={label} data-strich={skelett ? "skelett" : "valenz"}>
      {/* Gruppen als weiche Flächen unter allem */}
      {gruppen.map(({ g, i }) => {
        const atome = g.atome.filter((a) => sichtbar.has(a));
        return (
          <g key={i} className={`mol-gruppe-fl g-${g.art}${gewaehlt === i ? " an" : ""}`} data-gruppe={g.art} onClick={() => onGruppe(i)}>
            {m.bindungen
              .filter((x) => atome.includes(x.a) && atome.includes(x.b))
              .map((x, k) => {
                const [x1, y1] = P(x.a);
                const [x2, y2] = P(x.b);
                return <line key={k} x1={r1(x1)} y1={r1(y1)} x2={r1(x2)} y2={r1(y2)} />;
              })}
            {atome.map((a) => {
              const [x, y] = P(a);
              return <circle key={a} cx={r1(x)} cy={r1(y)} r={15} />;
            })}
          </g>
        );
      })}
      {bindungen.map((x, k) => {
        const [ax, ay] = P(x.a);
        const [bx, by] = P(x.b);
        const l = Math.hypot(bx - ax, by - ay) || 1;
        const ux = (bx - ax) / l;
        const uy = (by - ay) / l;
        const ka = kuerzen(x.a);
        const kb = kuerzen(x.b);
        const x1 = ax + ux * ka;
        const y1 = ay + uy * ka;
        const x2 = bx - ux * kb;
        const y2 = by - uy * kb;
        const versatz = x.ordnung === 1 ? [0] : x.ordnung === 2 ? [-2.6, 2.6] : [-4.2, 0, 4.2];
        return (
          <g key={k} className="mol-bindung" data-ordnung={x.ordnung}>
            {versatz.map((v, j) => (
              <line key={j} x1={r1(x1 - uy * v)} y1={r1(y1 + ux * v)} x2={r1(x2 - uy * v)} y2={r1(y2 + ux * v)} />
            ))}
          </g>
        );
      })}
      {/* freie Elektronenpaare als Striche (nur Valenzstrichformel) */}
      {!skelett &&
        lay.atome
          .filter((i) => m.atome[i].freiePaare > 0)
          .map((i) => {
            const [x, y] = P(i);
            const winkel = nb[i].filter((n) => sichtbar.has(n.j)).map((n) => {
              const [nx, ny] = P(n.j);
              return Math.atan2(ny - y, nx - x);
            });
            return (
              <g key={`lp${i}`} className="mol-paar">
                {freiePaarRichtungen(winkel, m.atome[i].freiePaare).map((w, k) => {
                  const cx = x + Math.cos(w) * 11.5;
                  const cy = y + Math.sin(w) * 11.5;
                  const px = -Math.sin(w) * 5;
                  const py = Math.cos(w) * 5;
                  return <line key={k} x1={r1(cx - px)} y1={r1(cy - py)} x2={r1(cx + px)} y2={r1(cy + py)} />;
                })}
              </g>
            );
          })}
      {lay.atome.filter(mitText).map((i) => {
        const [x, y] = P(i);
        const a = m.atome[i];
        const h = versteckteH(i);
        // H links schreiben, wenn die Bindung nach rechts geht (HO–, H₂N–)
        const rechtsBindung = nb[i].some((n) => sichtbar.has(n.j) && P(n.j)[0] > x + 4) && !nb[i].some((n) => sichtbar.has(n.j) && P(n.j)[0] < x - 4);
        const tief = h > 1 ? (
          <tspan className="mol-tief" dy="4">
            {h}
          </tspan>
        ) : null;
        return (
          <text key={`t${i}`} x={r1(x)} y={r1(y)} className={`mol-el mol-el-${a.el}`} textAnchor={h && rechtsBindung ? "end" : h ? "start" : "middle"} dx={h ? (rechtsBindung ? 6 : -6) : 0} dominantBaseline="central">
            {h > 0 && rechtsBindung ? (
              <>
                H{tief}
                <tspan dy={h > 1 ? -4 : undefined}>{a.el}</tspan>
              </>
            ) : (
              <>
                {a.el}
                {h > 0 && <>H{tief}</>}
              </>
            )}
            {a.ladung !== 0 && (
              <tspan className="mol-hoch" dy={h > 1 && !rechtsBindung ? -11 : -7}>
                {ladungText(a.ladung)}
              </tspan>
            )}
          </text>
        );
      })}
      {interaktiv &&
        lay.atome.map((i) => {
          const [x, y] = P(i);
          const tasten = (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onAtom(i);
            }
          };
          const nurH = m.atome[i].el === "H";
          return (
            <circle key={`z${i}`} className="mol-ziel" cx={r1(x)} cy={r1(y)} r={nurH ? 11 : 14} role="button" tabIndex={nurH ? -1 : 0} aria-label={atomLabel(i)} data-atom={i} onClick={() => onAtom(i)} onKeyDown={tasten} />
          );
        })}
    </svg>
  );
}

/* ------------------------------ 3D-Modell ------------------------------ */

type Matrix = number[];
function mal(a: Matrix, c: Matrix): Matrix {
  const r = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * c[k * 3 + j];
  return r;
}
const umY = (w: number): Matrix => [Math.cos(w), 0, Math.sin(w), 0, 1, 0, -Math.sin(w), 0, Math.cos(w)];
const umX = (w: number): Matrix => [1, 0, 0, 0, Math.cos(w), -Math.sin(w), 0, Math.sin(w), Math.cos(w)];
/** leicht schräg, damit man gleich sieht, dass es 3D ist */
const START: Matrix = mal(umX(-0.35), umY(0.5));
const SCHRITT = Math.PI / 12;

function helligkeit(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b2 = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b2) / 255;
}
function dunkler(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const k = (x: number) => Math.round(x * f).toString(16).padStart(2, "0");
  return `#${k((n >> 16) & 255)}${k((n >> 8) & 255)}${k(n & 255)}`;
}
const kugelRadius = (el: string) => (el === "H" ? 0.27 : ["C", "N", "O", "F"].includes(el) ? 0.4 : 0.5);

function Modell3d({ m, markiert, onAtom, tastaturAtome, label, atomLabel }: { m: Molekuel; markiert: Set<number>; onAtom: (i: number) => void; tastaturAtome: boolean; label: string; atomLabel: (i: number) => string }) {
  const t = CHEMIE_TEXTE[useSprache()].molekuel;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [rot, setRot] = useState<Matrix>(START);
  const [zoom, setZoom] = useState(1);
  const [laeuft, setLaeuft] = useState(false);
  const ziehen = useRef<{ x: number; y: number; weg: number; atom: number | null; id: number } | null>(null);
  const B = 320;
  const H = 260;

  // Mitte und Größe (Atome mit festen Koordinaten liegen nicht unbedingt um 0)
  const mitte = useMemo(() => [0, 1, 2].map((k) => m.atome.reduce((s, a) => s + a.p3[k], 0) / m.atome.length), [m]);
  const rmax = useMemo(() => Math.max(0.8, ...m.atome.map((a) => Math.hypot(a.p3[0] - mitte[0], a.p3[1] - mitte[1], a.p3[2] - mitte[2]) + kugelRadius(a.el))), [m, mitte]);

  // „Drehen lassen“: nur auf Knopfdruck, und nicht bei reduzierter Bewegung (dann bleibt der Knopf ein Schritt)
  useEffect(() => {
    if (!laeuft) return;
    let id = 0;
    let vorher: number | null = null;
    const schritt = (jetzt: number) => {
      if (vorher !== null) setRot((r) => mal(umY(((jetzt - vorher!) / 1000) * 0.8), r));
      vorher = jetzt;
      id = requestAnimationFrame(schritt);
    };
    id = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(id);
  }, [laeuft]);

  const drehen = (dy: number, dx: number) => setRot((r) => mal(mal(umY(dy), umX(dx)), r));
  const tasten = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowLeft") drehen(-SCHRITT, 0);
    else if (k === "ArrowRight") drehen(SCHRITT, 0);
    else if (k === "ArrowUp") drehen(0, -SCHRITT);
    else if (k === "ArrowDown") drehen(0, SCHRITT);
    else if (k === "+" || k === "=") setZoom((z) => Math.min(2.5, z * 1.15));
    else if (k === "-" || k === "_") setZoom((z) => Math.max(0.5, z / 1.15));
    else if (k === "0" || k === "Home") {
      setRot(START);
      setZoom(1);
    } else return;
    e.preventDefault();
  };
  const runter = (e: ReactPointerEvent<SVGSVGElement>) => {
    const atom = (e.target as Element).getAttribute?.("data-atom");
    ziehen.current = { x: e.clientX, y: e.clientY, weg: 0, atom: atom === null ? null : Number(atom), id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setLaeuft(false);
  };
  const bewegen = (e: ReactPointerEvent<SVGSVGElement>) => {
    const z = ziehen.current;
    if (!z || z.id !== e.pointerId) return;
    const dx = e.clientX - z.x;
    const dy = e.clientY - z.y;
    z.x = e.clientX;
    z.y = e.clientY;
    z.weg += Math.abs(dx) + Math.abs(dy);
    if (dx || dy) drehen(dx * 0.012, dy * 0.012);
  };
  const hoch = (e: ReactPointerEvent<SVGSVGElement>) => {
    const z = ziehen.current;
    ziehen.current = null;
    if (z && z.weg < 6 && z.atom !== null) onAtom(z.atom);
    void e;
  };

  const s = ((Math.min(B, H) / 2 - 10) / rmax) * zoom;
  const D = rmax * 5 + 4;
  const proj = m.atome.map((a) => {
    const x = a.p3[0] - mitte[0];
    const y = a.p3[1] - mitte[1];
    const z = a.p3[2] - mitte[2];
    const X = rot[0] * x + rot[1] * y + rot[2] * z;
    const Y = rot[3] * x + rot[4] * y + rot[5] * z;
    const Z = rot[6] * x + rot[7] * y + rot[8] * z;
    const f = D / (D - Z);
    return { x: B / 2 + X * s * f, y: H / 2 - Y * s * f, z: Z, f };
  });
  type Teil = { z: number; el: React.ReactElement };
  const teile: Teil[] = [];
  const r1 = (x: number) => Math.round(x * 10) / 10;
  m.bindungen.forEach((x, k) => {
    const a = proj[x.a];
    const c = proj[x.b];
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const dicke = 0.13 * s * ((a.f + c.f) / 2);
    const abst = x.ordnung === 1 ? [0] : x.ordnung === 2 ? [-1, 1] : [-1.6, 0, 1.6];
    const breite = x.ordnung === 1 ? dicke : dicke * 0.62;
    teile.push({
      z: (a.z + c.z) / 2 - 0.05,
      el: (
        <g key={`b${k}`} className="mol-stab" data-ordnung={x.ordnung}>
          {abst.map((v, j) => (
            <line key={j} x1={r1(a.x + nx * v * breite * 0.9)} y1={r1(a.y + ny * v * breite * 0.9)} x2={r1(c.x + nx * v * breite * 0.9)} y2={r1(c.y + ny * v * breite * 0.9)} strokeWidth={r1(breite)} />
          ))}
        </g>
      ),
    });
  });
  m.atome.forEach((a, i) => {
    const p = proj[i];
    const r = kugelRadius(a.el) * s * p.f;
    const farbe = cpkFarbe(a.el);
    const beschriften = a.el !== "C" && a.el !== "H";
    const an = markiert.has(i);
    teile.push({
      z: p.z,
      el: (
        <g key={`a${i}`} className={`mol-kugel${an ? " an" : ""}`}>
          {an && <circle cx={r1(p.x)} cy={r1(p.y)} r={r1(r + 4)} className="mol-kugel-ring" />}
          <circle
            cx={r1(p.x)}
            cy={r1(p.y)}
            r={r1(r)}
            fill={`url(#k${uid}${a.el})`}
            className="mol-kugel-kreis"
            data-atom={i}
            {...(tastaturAtome
              ? {
                  role: "button",
                  tabIndex: a.el === "H" ? -1 : 0,
                  "aria-label": atomLabel(i),
                  onKeyDown: (e: KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      onAtom(i);
                    }
                  },
                }
              : {})}
          />
          {beschriften && r > 9 && (
            <text x={r1(p.x)} y={r1(p.y)} className="mol-kugel-text" fill={helligkeit(farbe) > 0.55 ? "#111" : "#fff"} fontSize={r1(Math.min(15, r * 0.95))} textAnchor="middle" dominantBaseline="central" aria-hidden>
              {a.el}
            </text>
          )}
        </g>
      ),
    });
  });
  teile.sort((a, c) => a.z - c.z);
  const elemente = [...new Set(m.atome.map((a) => a.el))];
  const reduziert = typeof window !== "undefined" && !bewegungAn() && document.documentElement.dataset.bewegung !== "voll";

  return (
    <div className="mol-modell">
      <div className="mol-modell-flaeche" tabIndex={0} role="application" aria-label={label} onKeyDown={tasten} data-drehung={rot.map((x) => x.toFixed(2)).join(",")} data-zoom={zoom.toFixed(2)}>
        <svg className="mol-3d" viewBox={`0 0 ${B} ${H}`} onPointerDown={runter} onPointerMove={bewegen} onPointerUp={hoch} onPointerCancel={() => (ziehen.current = null)} aria-hidden={!tastaturAtome}>
          <defs>
            {elemente.map((el) => {
              const f = cpkFarbe(el);
              return (
                <radialGradient key={el} id={`k${uid}${el}`} cx="35%" cy="32%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
                  <stop offset="28%" stopColor={f} />
                  <stop offset="100%" stopColor={dunkler(f, el === "H" ? 0.7 : 0.45)} />
                </radialGradient>
              );
            })}
          </defs>
          {teile.map((x) => x.el)}
        </svg>
      </div>
      <div className="reihe mol-dreh-knoepfe">
        <button type="button" className="knopf geist klein" aria-label={t.links} onClick={() => drehen(-SCHRITT, 0)}>
          ←
        </button>
        <button type="button" className="knopf geist klein" aria-label={t.rechts} onClick={() => drehen(SCHRITT, 0)}>
          →
        </button>
        <button type="button" className="knopf geist klein" aria-label={t.hoch} onClick={() => drehen(0, -SCHRITT)}>
          ↑
        </button>
        <button type="button" className="knopf geist klein" aria-label={t.runter} onClick={() => drehen(0, SCHRITT)}>
          ↓
        </button>
        {!reduziert && (
          <button type="button" className="knopf geist klein" aria-pressed={laeuft} data-knopf="drehen" onClick={() => setLaeuft((l) => !l)}>
            {laeuft ? t.anhalten : t.drehen}
          </button>
        )}
        <button
          type="button"
          className="knopf geist klein"
          data-knopf="zuruecksetzen"
          onClick={() => {
            setRot(START);
            setZoom(1);
            setLaeuft(false);
          }}
        >
          {t.zuruecksetzen}
        </button>
      </div>
      <p className="mol-hinweis leise">{t.drehHinweis}</p>
    </div>
  );
}
