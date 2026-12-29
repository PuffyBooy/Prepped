"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { tippErledigt } from "@/app/tour/aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TIPP_TEXTE } from "@/components/funktions-tipps-texte";
import type { TippId } from "@/lib/funktions-tipps-regeln";
import "./funktions-tipp.css";

const SITZUNG = "prepped-tipp-gezeigt";

/** Die Zeile zu components/FunktionsTipp.tsx. In einer Sitzung (Tab) zeigt sich nur ein Tipp, auch wenn mehrere Seiten einen hätten. */
export default function FunktionsTippZeile({ id, href }: { id: TippId; href: string | null }) {
  const t = TIPP_TEXTE[useSprache()];
  const tipp = t.tipps[id];
  // erst nach dem Laden entscheiden (sessionStorage gibt es am Server nicht)
  const [zeigen, setZeigen] = useState(false);
  useEffect(() => {
    let frei = true;
    try {
      const schon = sessionStorage.getItem(SITZUNG);
      if (schon && schon !== id) frei = false;
      else sessionStorage.setItem(SITZUNG, id);
    } catch {}
    const z = setTimeout(() => setZeigen(frei), 0);
    return () => clearTimeout(z);
  }, [id]);
  if (!zeigen) return null;
  const erledigen = () => {
    void tippErledigt(id).catch(() => {});
  };
  return (
    <aside className="funktions-tipp" role="note" aria-label={t.label} data-test="funktions-tipp" data-tipp={id}>
      <p>
        <b>{t.kicker}</b> {tipp.text}
      </p>
      <div className="funktions-tipp-knoepfe">
        {href && tipp.knopf ? (
          <Link href={href} className="knopf geist klein" onClick={erledigen}>
            {tipp.knopf}
          </Link>
        ) : (
          <button
            type="button"
            className="knopf geist klein"
            onClick={() => {
              erledigen();
              setZeigen(false);
            }}
          >
            {t.verstanden}
          </button>
        )}
        {href && (
          <button
            type="button"
            className="funktions-tipp-zu"
            aria-label={t.ausblenden}
            onClick={() => {
              erledigen();
              setZeigen(false);
            }}
          >
            <Ikon name="schliessen" groesse={18} />
          </button>
        )}
      </div>
    </aside>
  );
}
