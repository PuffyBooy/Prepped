"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Fach = { slug: string; name: string; symbol: string | null };
type MehrLink = { href: string; text: string };

/** Am Handy: Leiste unten mit den wichtigsten Zielen, „Mehr“ öffnet alles andere. */
export default function UntenLeiste({ offeneAbgaben, faecher, mehr }: { offeneAbgaben: number; faecher: Fach[]; mehr: MehrLink[] }) {
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- beim Seitenwechsel schließen
  useEffect(() => setOffen(false), [pfad]);
  const aktiv = (href: string) => (href === "/" ? pfad === "/" : pfad === href || pfad.startsWith(href + "/"));
  const ziele = [
    { href: "/", text: "Heute", symbol: "☀️" },
    { href: "/kurse", text: "Kurse", symbol: "📚" },
    { href: "/abgaben", text: "Abgaben", symbol: "✅", zahl: offeneAbgaben },
    { href: "/pruefungen", text: "Prüfungen", symbol: "📅" },
  ];
  return (
    <>
      {offen && (
        <div className="unten-blatt-hintergrund" onClick={() => setOffen(false)}>
          <div className="unten-blatt" role="dialog" aria-label="Mehr" onClick={(e) => e.stopPropagation()}>
            <span className="menue-titel">Fächer</span>
            <div className="unten-blatt-raster">
              {faecher.map((f) => (
                <Link key={f.slug} href={`/${f.slug}`} onClick={() => setOffen(false)}>
                  {f.symbol ? `${f.symbol} ` : ""}
                  {f.name}
                </Link>
              ))}
            </div>
            <div className="menue-trenner" />
            <div className="unten-blatt-raster">
              {mehr.map((m) => (
                <Link key={m.href} href={m.href} onClick={() => setOffen(false)}>
                  {m.text}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      <nav className="unten-leiste" aria-label="Hauptmenü">
        {ziele.map((z) => (
          <Link key={z.href} href={z.href} aria-current={aktiv(z.href) ? "page" : undefined}>
            <span aria-hidden className="unten-symbol">
              {z.symbol}
              {z.zahl ? <b className="zaehler">{z.zahl}</b> : null}
            </span>
            {z.text}
          </Link>
        ))}
        <button type="button" onClick={() => setOffen((o) => !o)} aria-expanded={offen}>
          <span aria-hidden className="unten-symbol">
            ☰
          </span>
          Mehr
        </button>
      </nav>
    </>
  );
}
