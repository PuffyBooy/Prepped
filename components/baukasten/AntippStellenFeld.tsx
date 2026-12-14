"use client";

/**
 * Baukasten (Schalter bild_antippen): Antippstellen direkt auf dem Bild setzen und verschieben.
 * - aufs Bild klicken/tippen: neue Stelle an dieser Position (oder die gewählte Stelle ohne Position dorthin setzen)
 * - Punkt ziehen (Maus/Finger): verschieben; Punkt antippen: auswählen (der Bereich erscheint gestrichelt)
 * - Tastatur: Punkt mit Tab wählen, Pfeiltasten verschieben (Umschalt = 5 %), Entf löscht
 * - Liste darunter: Titel, Erklärung, x/y in %, Bereich (Radius in % der Bildbreite)
 * Koordinaten in Prozent, damit die Punkte bei jeder Bildgröße passen.
 */
import "@/components/bloecke/bilder.css";
import { createUsePuck } from "@puckeditor/core";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { ANTIPP_RADIUS, hatPosition, type AntippStelle } from "@/lib/bloecke";
import type { MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";

type Props = { value: AntippStelle[]; onChange: (v: AntippStelle[]) => void; readOnly?: boolean; name: string; m?: MaterialInfo };

const runden = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;

const usePuck = createUsePuck();

/** Im Baukasten: das Bild kommt aus dem gerade gewählten Baustein (materialId) */
export function AntippStellenAusPuck({ materialien, ...rest }: Omit<Props, "m"> & { materialien: Record<number, MaterialInfo> }) {
  const materialId = usePuck((s) => Number((s.selectedItem?.props as { materialId?: unknown } | undefined)?.materialId) || 0);
  return <AntippStellenFeld {...rest} m={materialId ? materialien[materialId] : undefined} />;
}

export default function AntippStellenFeld({ value, onChange, readOnly, name, m }: Props) {
  const stellen = value;
  const [aktiv, setAktiv] = useState<number | null>(null);
  const [zieh, setZieh] = useState<{ i: number; x: number; y: number } | null>(null);
  const bild = useRef<HTMLImageElement>(null);
  const zug = useRef<{ i: number; x0: number; y0: number; bewegt: boolean } | null>(null);
  const klickSperre = useRef(false);

  const setze = (i: number, neu: Partial<AntippStelle>) => onChange(stellen.map((s, j) => (j === i ? { ...s, ...neu } : s)));
  const weg = (i: number) => {
    onChange(stellen.filter((_, j) => j !== i));
    setAktiv(null);
  };
  const lageAus = (clientX: number, clientY: number) => {
    const r = bild.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return null;
    return { x: runden(((clientX - r.left) / r.width) * 100), y: runden(((clientY - r.top) / r.height) * 100) };
  };

  const bildKlick = (e: MouseEvent) => {
    if (readOnly || klickSperre.current) {
      klickSperre.current = false;
      return;
    }
    const p = lageAus(e.clientX, e.clientY);
    if (!p) return;
    // gewählte Stelle ohne Position: dorthin setzen; sonst neue Stelle
    if (aktiv !== null && stellen[aktiv] && !hatPosition(stellen[aktiv])) {
      setze(aktiv, p);
      return;
    }
    if (stellen.length >= 20) return;
    onChange([...stellen, { titel: `Stelle ${stellen.length + 1}`, text: "", x: p.x, y: p.y, r: ANTIPP_RADIUS }]);
    setAktiv(stellen.length);
  };

  const runter = (e: ReactPointerEvent<HTMLButtonElement>, i: number) => {
    if (readOnly || e.button > 0) return;
    e.stopPropagation();
    zug.current = { i, x0: e.clientX, y0: e.clientY, bewegt: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const bewegen = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const z = zug.current;
    if (!z) return;
    if (!z.bewegt && Math.hypot(e.clientX - z.x0, e.clientY - z.y0) < 4) return;
    z.bewegt = true;
    const p = lageAus(e.clientX, e.clientY);
    if (p) setZieh({ i: z.i, ...p });
  };
  const hoch = () => {
    const z = zug.current;
    zug.current = null;
    if (z?.bewegt && zieh) {
      setze(zieh.i, { x: zieh.x, y: zieh.y });
      // den Klick nach dem Ziehen schlucken (kommt er nicht, gleich wieder frei)
      klickSperre.current = true;
      setTimeout(() => {
        klickSperre.current = false;
      }, 0);
    }
    setZieh(null);
  };
  const taste = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (readOnly) return;
    const s = stellen[i];
    if (!hatPosition(s)) return;
    const schritt = e.shiftKey ? 5 : 1;
    const d: Record<string, [number, number]> = { ArrowLeft: [-schritt, 0], ArrowRight: [schritt, 0], ArrowUp: [0, -schritt], ArrowDown: [0, schritt] };
    if (d[e.key]) {
      e.preventDefault();
      setze(i, { x: runden(s.x + d[e.key][0]), y: runden(s.y + d[e.key][1]) });
      setAktiv(i);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      weg(i);
    }
  };

  const lage = (s: AntippStelle, i: number) => (zieh?.i === i ? { x: zieh.x, y: zieh.y } : { x: s.x as number, y: s.y as number });
  const a = aktiv !== null ? stellen[aktiv] : null;

  return (
    <div className="bap-feld" data-feld="antipp-stellen">
      <span className="bk-feld-titel">Antippstellen ({stellen.length})</span>
      {m ? (
        <>
          <p className="klein leise" style={{ margin: 0 }}>
            Aufs Bild klicken setzt eine neue Stelle. Punkte ziehen zum Verschieben. Tastatur: Punkt mit Tab wählen, Pfeiltasten verschieben (Umschalt = schneller), Entf löscht.
          </p>
          <div className="ba-flaeche bap-flaeche" onClick={bildKlick} data-bap-bild>
            {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
            <img ref={bild} src={`/api/material/${m.id}`} alt="" draggable={false} />
            {a && hatPosition(a) && (
              <span className="bap-bereich" style={{ left: `${lage(a, aktiv!).x}%`, top: `${lage(a, aktiv!).y}%`, width: `${a.r * 2}%`, aspectRatio: "1" }} aria-hidden />
            )}
            {stellen.map((s, i) => {
              if (!hatPosition(s)) return null;
              const p = lage(s, i);
              return (
                <button
                  key={i}
                  type="button"
                  className={`ba-punkt${aktiv === i ? " aktiv" : ""}${zieh?.i === i ? " zieht" : ""}`}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  aria-label={`Stelle ${i + 1}: ${s.titel || "ohne Titel"} (x ${p.x} %, y ${p.y} %)`}
                  aria-pressed={aktiv === i}
                  data-bap-punkt={i}
                  onPointerDown={(e) => runter(e, i)}
                  onPointerMove={bewegen}
                  onPointerUp={hoch}
                  onPointerCancel={() => {
                    zug.current = null;
                    setZieh(null);
                  }}
                  onKeyDown={(e) => taste(e, i)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (klickSperre.current) {
                      klickSperre.current = false;
                      return;
                    }
                    setAktiv(i);
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          {a && !hatPosition(a) && <p className="klein bap-warnung">Stelle {aktiv! + 1} hat noch keinen Platz: aufs Bild klicken.</p>}
        </>
      ) : (
        <p className="klein leise" style={{ margin: 0 }}>
          Erst oben ein Bild wählen – dann setzt du die Punkte direkt auf dem Bild.
        </p>
      )}
      <ol className="bap-liste">
        {stellen.map((s, i) => (
          <li key={i} className={`bap-eintrag${aktiv === i ? " aktiv" : ""}`} data-bap-eintrag={i} onFocusCapture={() => setAktiv(i)}>
            <div className="bap-zeile">
              <span className="fb-nr" aria-hidden>
                {i + 1}
              </span>
              <input className="eingabe" style={{ flex: 1, minWidth: 0 }} name={`${name}.${i}.titel`} aria-label={`Titel der Stelle ${i + 1}`} placeholder="Titel, z. B. Zellkern" value={s.titel} readOnly={readOnly} onChange={(e) => setze(i, { titel: e.target.value })} />
              {!readOnly && (
                <button type="button" className="knopf geist klein" aria-label={`Stelle ${i + 1} entfernen`} onClick={() => weg(i)}>
                  ✕
                </button>
              )}
            </div>
            <textarea name={`${name}.${i}.text`} rows={2} aria-label={`Erklärung zu Stelle ${i + 1}`} placeholder="Erklärung (erscheint beim Antippen)" value={s.text} readOnly={readOnly} onChange={(e) => setze(i, { text: e.target.value })} />
            <div className="bap-zeile klein">
              <label>
                x %{" "}
                <input
                  type="number"
                  className="eingabe"
                  min={0}
                  max={100}
                  step="0.1"
                  name={`${name}.${i}.x`}
                  value={s.x ?? ""}
                  readOnly={readOnly}
                  onChange={(e) => {
                    const n = e.target.value === "" ? null : runden(Number(e.target.value));
                    setze(i, n === null ? { x: null, y: null } : { x: n, y: s.y ?? 50 });
                  }}
                />
              </label>
              <label>
                y %{" "}
                <input
                  type="number"
                  className="eingabe"
                  min={0}
                  max={100}
                  step="0.1"
                  name={`${name}.${i}.y`}
                  value={s.y ?? ""}
                  readOnly={readOnly}
                  onChange={(e) => {
                    const n = e.target.value === "" ? null : runden(Number(e.target.value));
                    setze(i, n === null ? { x: null, y: null } : { y: n, x: s.x ?? 50 });
                  }}
                />
              </label>
              <label title="Radius in % der Bildbreite: klein = Punkt, groß = Bereich">
                Bereich{" "}
                <input type="number" className="eingabe" min={1} max={50} step="1" name={`${name}.${i}.r`} value={s.r} readOnly={readOnly} onChange={(e) => setze(i, { r: Math.min(50, Math.max(1, Number(e.target.value) || ANTIPP_RADIUS)) })} />
              </label>
              {!hatPosition(s) && <span className="bap-warnung">noch nicht auf dem Bild</span>}
              {!readOnly && m && !hatPosition(s) && (
                <button type="button" className="knopf geist klein" onClick={() => setAktiv(i)}>
                  auf dem Bild setzen
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {!readOnly && stellen.length < 20 && (
        <button
          type="button"
          className="knopf geist klein"
          data-aktion="stelle-dazu"
          onClick={() => {
            onChange([...stellen, { titel: "", text: "", x: null, y: null, r: ANTIPP_RADIUS }]);
            setAktiv(stellen.length);
          }}
        >
          + Stelle
        </button>
      )}
    </div>
  );
}
