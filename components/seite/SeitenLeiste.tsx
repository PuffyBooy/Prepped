import Link from "next/link";
import Ikon from "@/components/Ikon";
import type { ReactNode } from "react";
import type { SeitenInfo } from "@/lib/stile/seite";
import { spracheAktuell } from "@/lib/sprache-server";
import { reiterTitel, TEXTE } from "./texte";

/**
 * Obere Leiste der Lernseite (Etappe 1b): bündig mit dem Inhalt, links der Weg (Fach / Thema),
 * daneben Reiter für Stoff · Lernkarten · Übungen · Probetest, rechts Vorlesen und Merken.
 */
export default async function SeitenLeiste({ info, unsichtbar, children }: { info: SeitenInfo; unsichtbar?: boolean; children?: ReactNode }) {
  const t = TEXTE[await spracheAktuell()];
  return (
    <div className="thema-leiste">
      <div className="thema-leiste-innen">
        <nav className="leiste-weg" aria-label={t.weg}>
          <Link href={`/${info.fach.slug}`} className="leiste-fach">
            <Ikon name="zurueck" /> {info.fach.name}
          </Link>
          <span className="trenn" aria-hidden>
            /
          </span>
          <Link href={info.thema.href} className="zurueck" aria-label={t.zurueckZu(info.thema.titel)}>
            {info.thema.titel}
          </Link>
          {/* der Name des Bereichs für Vorlesehilfen und am Handy (die Reiter sind dort ausgeblendet) */}
          <span className="titel">
            <b>{info.bereich.titel}</b>
            {unsichtbar && <span>{t.unsichtbar}</span>}
          </span>
        </nav>
        {info.reiter.length > 1 && (
          <nav className="typ-reiter" aria-label={t.bereiche}>
            {info.reiter.map((r) => (
              <Link key={r.slug} href={r.href} aria-current={r.aktiv ? "page" : undefined} className={r.aktiv ? "hier" : undefined}>
                {reiterTitel(r, t)}
              </Link>
            ))}
          </nav>
        )}
        <span className="leiste-abstand" />
        {children}
      </div>
    </div>
  );
}
