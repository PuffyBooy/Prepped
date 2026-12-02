"use client";
import { useEffect, useState } from "react";

/**
 * Reiter für Abschnitte einer langen Seite (statt Chip-Reihe). Die Links springen zu den Abschnitten;
 * der Reiter des Abschnitts, der gerade oben im Bild ist, wird unterstrichen.
 */
export default function SprungReiter({ reiter, label }: { reiter: { id: string; text: string; zahl?: number }[]; label: string }) {
  const [aktiv, setAktiv] = useState(reiter[0]?.id);

  useEffect(() => {
    const ziele = reiter.map((r) => document.getElementById(r.id)).filter((e): e is HTMLElement => !!e);
    if (!ziele.length || typeof IntersectionObserver === "undefined") return;
    const sichtbar = new Map<string, boolean>();
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        for (const e of eintraege) sichtbar.set(e.target.id, e.isIntersecting);
        const erster = reiter.find((r) => sichtbar.get(r.id));
        if (erster) setAktiv(erster.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    ziele.forEach((z) => beobachter.observe(z));
    return () => beobachter.disconnect();
  }, [reiter]);

  return (
    <nav className="la-reiter la-sprung" aria-label={label}>
      {reiter.map((r) => (
        <a key={r.id} href={`#${r.id}`} className={r.id === aktiv ? "an" : undefined} onClick={() => setAktiv(r.id)}>
          {r.text}
          {r.zahl !== undefined && <small>{r.zahl}</small>}
        </a>
      ))}
    </nav>
  );
}
