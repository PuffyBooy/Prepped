import Link from "next/link";
import Ikon from "@/components/Ikon";
import type { ReactNode } from "react";
import type { SeitenInfo } from "@/lib/stile/seite";

/**
 * Obere Leiste der Lernseite (Etappe 1b): bündig mit dem Inhalt, links der Weg (Fach / Thema),
 * daneben Reiter für Stoff · Lernkarten · Übungen · Probetest, rechts Vorlesen und Merken.
 */
export default function SeitenLeiste({ info, unsichtbar, children }: { info: SeitenInfo; unsichtbar?: boolean; children?: ReactNode }) {
  return (
    <div className="thema-leiste">
      <div className="thema-leiste-innen">
        <nav className="leiste-weg" aria-label="Weg">
          <Link href={`/${info.fach.slug}`} className="leiste-fach">
            <Ikon name="zurueck" /> {info.fach.name}
          </Link>
          <span className="trenn" aria-hidden>
            /
          </span>
          <Link href={info.thema.href} className="zurueck" aria-label={`Zurück zu ${info.thema.titel}`}>
            {info.thema.titel}
          </Link>
          {/* der Name des Bereichs für Vorlesehilfen und am Handy (die Reiter sind dort ausgeblendet) */}
          <span className="titel">
            <b>{info.bereich.titel}</b>
            {unsichtbar && <span> · unsichtbar (nur Admin)</span>}
          </span>
        </nav>
        {info.reiter.length > 1 && (
          <nav className="typ-reiter" aria-label="Bereiche dieses Themas">
            {info.reiter.map((r) => (
              <Link key={r.slug} href={r.href} aria-current={r.aktiv ? "page" : undefined} className={r.aktiv ? "hier" : undefined}>
                {r.titel}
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
