"use client";
import { useEffect, useState } from "react";
import Kaestchen from "./Kaestchen";

/**
 * Idee 9 „Warten wird zur Show“: statt Ladebalken sieht man, woran die KI gerade arbeitet.
 * Ehrlich bleiben: die Schritte sind Tätigkeiten („Lese deinen Stoff …“), keine erfundenen Ergebnisse.
 * Ein Schritt nach dem anderen wird „jetzt“, die vorherigen bekommen einen Haken; der LETZTE Schritt bleibt
 * „jetzt“, bis die echte Antwort da ist (dann blendet die Eltern-Komponente WartenShow aus).
 * Die Leiste nähert sich 90 % an, erreicht aber nie 100 % von selbst.
 * Ohne Bewegung: gleiche Schritte, nur ohne Einfliegen und ohne Wiegen des Kästchens.
 */
export default function WartenShow({
  titel,
  schritte,
  hinweis,
  takt = 2600,
  kompakt = false,
}: {
  titel: string;
  /** Tätigkeiten in der Reihenfolge, z. B. ["Lese deinen Stoff: Lineare Funktionen", "Suche passende Aufgaben", …] */
  schritte: string[];
  hinweis?: React.ReactNode;
  /** ms pro Schritt */
  takt?: number;
  /** nur Kästchen + aktuelle Tätigkeit in einer Zeile (z. B. im Tutor) */
  kompakt?: boolean;
}) {
  const [nr, setNr] = useState(0);
  const [sek, setSek] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setNr((n) => Math.min(n + 1, schritte.length - 1));
    }, takt);
    const s = setInterval(() => setSek((x) => x + 1), 1000);
    return () => {
      clearInterval(t);
      clearInterval(s);
    };
  }, [takt, schritte.length]);
  const prozent = Math.round(90 * (1 - Math.exp(-sek / 18)));

  if (kompakt) {
    return (
      <div className="wow-warten kompakt" role="status" aria-live="polite">
        <div className="wow-warten-kopf">
          <Kaestchen zustand="denkt" groesse={28} />
          {/* key: bei jeder neuen Tätigkeit neu einblenden (CSS in den Seiten, die das wollen) */}
          <span key={nr} className="leise">
            {schritte[nr]} …
          </span>
        </div>
      </div>
    );
  }
  return (
    <section className="panel wow-warten" role="status" aria-live="polite">
      <div className="wow-warten-kopf">
        <Kaestchen zustand="denkt" groesse={44} />
        <b>{titel}</b>
      </div>
      <div className="wow-warten-leiste" aria-hidden="true">
        <i style={{ width: `${prozent}%` }} />
      </div>
      <ol className="wow-warten-schritte">
        {schritte.slice(0, nr + 1).map((s, i) => (
          <li key={s} className={i < nr ? "fertig" : "jetzt"}>
            <span className="punkt">
              {i < nr && (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7" />
                </svg>
              )}
            </span>
            <span>
              {s}
              {i === nr ? " …" : ""}
            </span>
          </li>
        ))}
      </ol>
      {hinweis && <p className="leise klein" style={{ margin: 0 }}>{hinweis}</p>}
    </section>
  );
}
