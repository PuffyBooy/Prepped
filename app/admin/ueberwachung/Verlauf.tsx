"use client";
import { useId, useRef, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Ein Verlauf (eine Größe, eine Achse): Fläche mit 2-px-Linie, dezentes Raster, gestrichelte Alarm-Schwelle,
 * Fadenkreuz mit Wert beim Überfahren und eine Tabellen-Ansicht zum Aufklappen.
 */
type Punkt = { t: number; v: number | null };

const B = 600;
const H = 150;
const RAND = { l: 44, r: 10, o: 12, u: 22 };

const uhrIn = (intl: string) => (t: number, lang: boolean) =>
  new Date(t).toLocaleString(intl, lang ? { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" } : { hour: "2-digit", minute: "2-digit" });

export default function Verlauf({
  titel,
  punkte,
  einheit,
  schwelle,
  schwelleText,
  max: festMax,
  stellen = 0,
}: {
  titel: string;
  punkte: Punkt[];
  einheit: string;
  schwelle?: number;
  schwelleText?: string;
  max?: number;
  stellen?: number;
}) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const tx = TEXTE[useSprache()];
  const uhr = uhrIn(tx.intl);
  const da = punkte.filter((p) => p.v !== null) as { t: number; v: number }[];
  const zahl = (v: number) => `${v.toFixed(stellen).replace(".", tx.komma)} ${einheit}`.trim();

  if (da.length < 2) {
    return (
      <figure className="verlauf">
        <figcaption>{titel}</figcaption>
        <p className="leise klein">{tx.zuWenige}</p>
      </figure>
    );
  }
  const t0 = punkte[0].t;
  const t1 = punkte[punkte.length - 1].t;
  const oben = festMax ?? (Math.max(...da.map((p) => p.v), schwelle ?? 0) * 1.15 || 1);
  const x = (t: number) => RAND.l + ((t - t0) / Math.max(1, t1 - t0)) * (B - RAND.l - RAND.r);
  const y = (v: number) => RAND.o + (1 - Math.min(v, oben) / oben) * (H - RAND.o - RAND.u);
  const lang = t1 - t0 > 26 * 3_600_000;

  // Linie mit Lücken, wo Messwerte fehlen
  const pfade: string[] = [];
  let aktuell = "";
  for (const p of punkte) {
    if (p.v === null) {
      if (aktuell) pfade.push(aktuell);
      aktuell = "";
      continue;
    }
    aktuell += `${aktuell ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`;
  }
  if (aktuell) pfade.push(aktuell);
  const flaechen = pfade.map((d) => {
    const erste = d.match(/^M([\d.]+)/)?.[1];
    const letzte = d.match(/([\d.]+),[\d.]+$/)?.[1];
    return `${d}L${letzte},${y(0)}L${erste},${y(0)}Z`;
  });

  const zeigen = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((e.clientX - r.left) / r.width) * B;
    let best = 0;
    for (let i = 1; i < da.length; i++) if (Math.abs(x(da[i].t) - px) < Math.abs(x(da[best].t) - px)) best = i;
    setHover(best);
  };
  const h = hover !== null ? da[hover] : null;
  const achse = [0, oben / 2, oben];
  const zeiten = [t0, t0 + (t1 - t0) / 2, t1];

  return (
    <figure className="verlauf" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`}>
        {titel}
        <span className="leise">{tx.jetztWert(zahl(da[da.length - 1].v))}</span>
      </figcaption>
      <div className="verlauf-flaeche">
        <svg
          ref={ref}
          viewBox={`0 0 ${B} ${H}`}
          role="img"
          aria-label={tx.zuletzt(titel, zahl(da[da.length - 1].v))}
          onPointerMove={zeigen}
          onPointerLeave={() => setHover(null)}
        >
          {achse.map((v) => (
            <g key={v}>
              <line x1={RAND.l} x2={B - RAND.r} y1={y(v)} y2={y(v)} className="raster" />
              <text x={RAND.l - 6} y={y(v) + 4} textAnchor="end" className="achse">
                {v >= 1000 ? `${Math.round(v / 100) / 10}k` : Math.round(v * 10) / 10}
              </text>
            </g>
          ))}
          {zeiten.map((t, i) => (
            <text key={t} x={x(t)} y={H - 6} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"} className="achse">
              {uhr(t, lang)}
            </text>
          ))}
          {flaechen.map((d, i) => (
            <path key={`f${i}`} d={d} className="flaeche" />
          ))}
          {pfade.map((d, i) => (
            <path key={`l${i}`} d={d} className="linie" />
          ))}
          {schwelle !== undefined && schwelle <= oben && (
            <g>
              <line x1={RAND.l} x2={B - RAND.r} y1={y(schwelle)} y2={y(schwelle)} className="schwelle" />
              <text x={B - RAND.r} y={y(schwelle) - 4} textAnchor="end" className="achse">
                {schwelleText ?? tx.alarmAb(zahl(schwelle))}
              </text>
            </g>
          )}
          {h && (
            <g>
              <line x1={x(h.t)} x2={x(h.t)} y1={RAND.o} y2={H - RAND.u} className="fadenkreuz" />
              <circle cx={x(h.t)} cy={y(h.v)} r={4.5} className="punkt" />
            </g>
          )}
        </svg>
        {h && (
          <div className="verlauf-tipp" style={{ left: `${(x(h.t) / B) * 100}%` }} role="status">
            <b>{zahl(h.v)}</b>
            <span className="leise">{uhr(h.t, true)}</span>
          </div>
        )}
      </div>
      <details className="klein">
        <summary className="leise">{tx.alsTabelle}</summary>
        <div className="tabelle-wrap" style={{ maxHeight: 220, overflow: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{tx.zeit}</th>
                <th>{titel}</th>
              </tr>
            </thead>
            <tbody>
              {[...da].reverse().map((p) => (
                <tr key={p.t}>
                  <td className="mono">{uhr(p.t, true)}</td>
                  <td className="mono">{zahl(p.v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
