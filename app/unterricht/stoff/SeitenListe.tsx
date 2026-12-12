"use client";
import Link from "next/link";
import { useTransition } from "react";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { useSprache } from "@/components/SprachKontext";
import { seiteSichtbarAktion, seiteVerschiebenAktion } from "./aktionen";
import { TEXTE } from "./texte";

type Seite = { id: number; titel: string; ordner: string; sichtbar: boolean; slug: string; geaendert: string; /** Etappe 8: L-… */ kurzId?: string };

/** Seiten aus dem Baukasten in einem Thema: freigeben, Reihenfolge, bearbeiten */
export default function SeitenListe({ themaId, seiten }: { themaId: string; seiten: Seite[] }) {
  const tx = TEXTE[useSprache()];
  const t = tx.seiten;
  const [laeuft, starten] = useTransition();
  if (seiten.length === 0) return <p className="leise">{t.leer}</p>;
  return (
    <ul className="seiten-liste">
      {seiten.map((s, i) => (
        <li key={s.id}>
          <div className="reihe" style={{ gap: 4 }}>
            <button type="button" className="symbol-knopf" title={tx.nachOben} disabled={laeuft || i === 0} onClick={() => starten(async () => void (await seiteVerschiebenAktion(s.id, -1)))}>
              ↑
            </button>
            <button
              type="button"
              className="symbol-knopf"
              title={tx.nachUnten}
              disabled={laeuft || i === seiten.length - 1}
              onClick={() => starten(async () => void (await seiteVerschiebenAktion(s.id, 1)))}
            >
              ↓
            </button>
          </div>
          <div className="titel">
            <b>{s.titel}</b>
            <span className="leise klein">
              {s.ordner ? `📁 ${s.ordner} · ` : ""}{t.geaendert(s.geaendert)}
              {s.kurzId && <span className="mono"> · {kurzIdAnzeigen("L", s.kurzId)}</span>}
            </span>
          </div>
          <label className="haken klein" title={t.freigabeHilfe}>
            <input type="checkbox" checked={s.sichtbar} disabled={laeuft} onChange={(e) => starten(async () => void (await seiteSichtbarAktion(s.id, e.target.checked)))} />
            {t.freigegeben}
          </label>
          {s.sichtbar && (
            <Link className="knopf geist klein" href={`/${themaId}/${s.slug}`}>
              {tx.ansehen}
            </Link>
          )}
          <Link className="knopf klein" href={`/unterricht/stoff/seite/${s.id}`}>
            {tx.bearbeiten}
          </Link>
          <Link className="knopf geist klein" href={`/baukasten/${s.id}`} title={t.baukastenHilfe}>
            {tx.baukasten}
          </Link>
        </li>
      ))}
    </ul>
  );
}
