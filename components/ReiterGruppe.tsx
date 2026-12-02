"use client";
import { useEffect, useRef, useState } from "react";

/** Reiter, die zwischen Tafeln auf derselben Seite umschalten (statt mehrerer Abschnitte untereinander). Alle Tafeln bleiben im HTML. */
export default function ReiterGruppe({ label, reiter, children }: { label: string; reiter: { id: string; text: string }[]; children: React.ReactNode[] }) {
  const [aktiv, setAktiv] = useState(0);
  const wurzel = useRef<HTMLDivElement>(null);

  // Sprungmarke (#einladen …) in einer verdeckten Tafel: diese Tafel zeigen
  useEffect(() => {
    function zurMarke() {
      const ziel = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
      const tafeln = wurzel.current ? [...wurzel.current.querySelectorAll<HTMLElement>(":scope > [role=tabpanel]")] : [];
      const i = ziel ? tafeln.findIndex((t) => t.contains(ziel)) : -1;
      if (i >= 0) {
        setAktiv(i);
        requestAnimationFrame(() => ziel?.scrollIntoView());
      }
    }
    zurMarke();
    window.addEventListener("hashchange", zurMarke);
    return () => window.removeEventListener("hashchange", zurMarke);
  }, []);

  return (
    <div className="la-reiter-gruppe" ref={wurzel}>
      <div className="la-reiter" role="tablist" aria-label={label}>
        {reiter.map((r, i) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            id={`reiter-${r.id}`}
            aria-selected={i === aktiv}
            aria-controls={`tafel-${r.id}`}
            className={i === aktiv ? "an" : undefined}
            onClick={() => setAktiv(i)}
          >
            {r.text}
          </button>
        ))}
      </div>
      {reiter.map((r, i) => (
        <div key={r.id} role="tabpanel" id={`tafel-${r.id}`} aria-labelledby={`reiter-${r.id}`} hidden={i !== aktiv}>
          {children[i]}
        </div>
      ))}
    </div>
  );
}
