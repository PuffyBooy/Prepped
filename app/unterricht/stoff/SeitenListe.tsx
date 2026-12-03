"use client";
import Link from "next/link";
import { useTransition } from "react";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { seiteSichtbarAktion, seiteVerschiebenAktion } from "./aktionen";

type Seite = { id: number; titel: string; ordner: string; sichtbar: boolean; slug: string; geaendert: string; /** Etappe 8: L-… */ kurzId?: string };

/** Seiten aus dem Baukasten in einem Thema: freigeben, Reihenfolge, bearbeiten */
export default function SeitenListe({ themaId, seiten }: { themaId: string; seiten: Seite[] }) {
  const [laeuft, starten] = useTransition();
  if (seiten.length === 0) return <p className="leise">Noch keine Seiten aus dem Baukasten.</p>;
  return (
    <ul className="seiten-liste">
      {seiten.map((s, i) => (
        <li key={s.id}>
          <div className="reihe" style={{ gap: 4 }}>
            <button type="button" className="symbol-knopf" title="nach oben" disabled={laeuft || i === 0} onClick={() => starten(async () => void (await seiteVerschiebenAktion(s.id, -1)))}>
              ↑
            </button>
            <button
              type="button"
              className="symbol-knopf"
              title="nach unten"
              disabled={laeuft || i === seiten.length - 1}
              onClick={() => starten(async () => void (await seiteVerschiebenAktion(s.id, 1)))}
            >
              ↓
            </button>
          </div>
          <div className="titel">
            <b>{s.titel}</b>
            <span className="leise klein">
              {s.ordner ? `📁 ${s.ordner} · ` : ""}geändert {s.geaendert}
              {s.kurzId && <span className="mono"> · {kurzIdAnzeigen("L", s.kurzId)}</span>}
            </span>
          </div>
          <label className="haken klein" title="Schüler sehen die Seite nur, wenn sie freigegeben ist">
            <input type="checkbox" checked={s.sichtbar} disabled={laeuft} onChange={(e) => starten(async () => void (await seiteSichtbarAktion(s.id, e.target.checked)))} />
            freigegeben
          </label>
          {s.sichtbar && (
            <Link className="knopf geist klein" href={`/${themaId}/${s.slug}`}>
              Ansehen
            </Link>
          )}
          <Link className="knopf klein" href={`/unterricht/stoff/seite/${s.id}`}>
            Bearbeiten
          </Link>
          <Link className="knopf geist klein" href={`/baukasten/${s.id}`} title="Im neuen Baukasten bearbeiten (Layouts, Vorlagen, Geräte-Vorschau)">
            Baukasten
          </Link>
        </li>
      ))}
    </ul>
  );
}
