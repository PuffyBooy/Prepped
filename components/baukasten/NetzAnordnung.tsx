"use client";

/**
 * Baukasten-Feld „Anordnung“ des Begriffsnetzes (Schalter begriffsnetz): Knoten mit der Maus/dem Finger ziehen oder mit
 * Tab auswählen und den Pfeiltasten verschieben. Gespeichert werden Prozent-Positionen (lib/begriffsnetz.ts); leer =
 * automatisches Layout. Beim ersten Verschieben werden die automatischen Plätze aller Knoten übernommen.
 */
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { FLAECHE, netzInFlaeche, netzPlaetze, netzSaeubern, randPunkt, type NetzKante, type NetzKnoten, type NetzPosition } from "@/lib/begriffsnetz";

type Props = { knoten: NetzKnoten[]; kanten: NetzKante[]; value: NetzPosition[]; onChange: (p: NetzPosition[]) => void; readOnly?: boolean };

export default function NetzAnordnung({ knoten, kanten, value, onChange, readOnly }: Props) {
  const s = useMemo(() => netzSaeubern({ knoten, kanten, positionen: value }), [knoten, kanten, value]);
  const { plaetze, fest } = useMemo(() => netzPlaetze(s), [s]);
  const { b: B, h: H, kb, kh } = FLAECHE.quer;
  const pos = useMemo(() => netzInFlaeche(plaetze, "quer").p, [plaetze]);
  const flaeche = useRef<HTMLDivElement>(null);
  const [zieht, setZieht] = useState<string | null>(null);

  /** alle Plätze als Prozent (mit einem verschobenen Knoten) speichern */
  const setzen = (begriff: string, x: number, y: number) => {
    const alle = s.knoten.map((k) => {
      const p = k.begriff === begriff ? { x, y } : plaetze.get(k.begriff) ?? { x: 50, y: 50 };
      return { begriff: k.begriff, x: Math.round(Math.min(100, Math.max(0, p.x)) * 10) / 10, y: Math.round(Math.min(100, Math.max(0, p.y)) * 10) / 10 };
    });
    onChange(alle);
  };
  const zuProzent = (clientX: number, clientY: number) => {
    const r = flaeche.current!.getBoundingClientRect();
    // Mitte des Knotens → Prozent der Fläche ohne Knoten-Rand (wie netzInFlaeche)
    const ex = ((clientX - r.left) / r.width) * B;
    const ey = ((clientY - r.top) / r.height) * H;
    return { x: ((ex - kb / 2) / (B - kb)) * 100, y: ((ey - kh / 2) / (H - kh)) * 100 };
  };
  const unten = (e: PointerEvent<HTMLButtonElement>, begriff: string) => {
    if (readOnly) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setZieht(begriff);
  };
  const bewegen = (e: PointerEvent<HTMLButtonElement>, begriff: string) => {
    if (zieht !== begriff) return;
    const p = zuProzent(e.clientX, e.clientY);
    setzen(begriff, p.x, p.y);
  };
  const taste = (e: KeyboardEvent<HTMLButtonElement>, begriff: string) => {
    if (readOnly) return;
    const d: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] };
    if (!d[e.key]) return;
    e.preventDefault();
    const p = plaetze.get(begriff) ?? { x: 50, y: 50 };
    setzen(begriff, p.x + d[e.key][0], p.y + d[e.key][1]);
  };

  return (
    <div className="bk-feld-liste" data-feld="netz-anordnung">
      <span className="bk-feld-titel">Anordnung (Knoten ziehen oder mit Pfeiltasten verschieben)</span>
      <div ref={flaeche} className="bn-flaeche bn-anordnung" style={{ aspectRatio: `${B} / ${H}` }}>
        <svg className="bn-svg" viewBox={`0 0 ${B} ${H}`} aria-hidden preserveAspectRatio="none">
          {s.kanten.map((k, i) => {
            const a = pos.get(k.von), z = pos.get(k.nach);
            if (!a || !z) return null;
            const p1 = randPunkt(a, z, kb, kh, 2), p2 = randPunkt(z, a, kb, kh, 2);
            return <line key={i} className="bn-kante" x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />;
          })}
        </svg>
        {s.knoten.map((k) => {
          const p = pos.get(k.begriff)!;
          return (
            <button
              key={k.begriff}
              type="button"
              className="bn-knoten bn-zieh"
              style={{ left: `${((p.x - kb / 2) / B) * 100}%`, top: `${((p.y - kh / 2) / H) * 100}%`, width: `${(kb / B) * 100}%`, height: `${(kh / H) * 100}%` }}
              aria-label={`${k.begriff} verschieben`}
              data-anordnung={k.begriff}
              disabled={readOnly}
              onPointerDown={(e) => unten(e, k.begriff)}
              onPointerMove={(e) => bewegen(e, k.begriff)}
              onPointerUp={() => setZieht(null)}
              onPointerCancel={() => setZieht(null)}
              onKeyDown={(e) => taste(e, k.begriff)}
            >
              <span>{k.begriff}</span>
            </button>
          );
        })}
      </div>
      <span className="klein">{fest ? "Eigene Anordnung gespeichert." : "Automatisch angeordnet – verschiebe einen Knoten, um die Anordnung festzuhalten."}</span>
      {fest && !readOnly && (
        <button type="button" className="knopf geist klein" onClick={() => onChange([])}>
          Automatisch anordnen
        </button>
      )}
    </div>
  );
}
