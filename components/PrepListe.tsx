"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type PrepPunkt = { id: string; titel: string; unter: string; href: string };

type Props = {
  pruefungId: string;
  titel: string;
  datumText: string;
  punkte: PrepPunkt[];
};

/**
 * Die Checkliste für die nächste Prüfung: jeder Bereich der Prüfungsthemen ist ein Punkt zum Abhaken.
 * Was abgehakt ist, bleibt NUR im Browser (localStorage) – am Server wird kein Lernfortschritt gespeichert.
 */
export default function PrepListe({ pruefungId, titel, datumText, punkte }: Props) {
  const schluessel = `prepped-liste-${pruefungId}`;
  const [erledigt, setErledigt] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const roh = localStorage.getItem(schluessel);
      // Nach dem ersten Rendern aus dem Browser laden (auf dem Server gibt es keinen localStorage).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (roh) setErledigt(new Set(JSON.parse(roh) as string[]));
    } catch {
      /* privater Modus o. Ä.: Liste startet leer */
    }
  }, [schluessel]);

  function umschalten(id: string) {
    setErledigt((alt) => {
      const neu = new Set(alt);
      if (neu.has(id)) neu.delete(id);
      else neu.add(id);
      try {
        localStorage.setItem(schluessel, JSON.stringify([...neu]));
      } catch {
        /* nicht speicherbar: gilt dann nur bis zum Neuladen */
      }
      return neu;
    });
  }

  const fertig = punkte.filter((p) => erledigt.has(p.id)).length;
  const offen = punkte.length - fertig;
  const naechster = punkte.find((p) => !erledigt.has(p.id));
  const prozent = punkte.length ? Math.round((fertig / punkte.length) * 100) : 0;

  return (
    <section className="prep-stapel">
      <h1 className="prep-titel">
        {offen === 0 ? (
          <>
            Alles abgehakt.
            <br />
            Du bist prepped.
          </>
        ) : (
          <>
            Noch {offen} {offen === 1 ? "Punkt" : "Punkte"},
            <br />
            dann bist du prepped.
          </>
        )}
      </h1>

      <div className="prep-liste">
        <div className="prep-kopf">
          <div>
            <h2 className="prep-pruefung">{titel}</h2>
            <div className="leise klein">{datumText}</div>
          </div>
          <div className="prep-fortschritt">
            <div className="prep-balken" role="progressbar" aria-valuemin={0} aria-valuemax={punkte.length} aria-valuenow={fertig} aria-label="Abgehakt">
              <i style={{ width: `${prozent}%` }} />
            </div>
            <b>
              {fertig}/{punkte.length}
            </b>
          </div>
        </div>
        <ul>
          {punkte.map((p) => {
            const ist = erledigt.has(p.id);
            return (
              <li key={p.id} className={ist ? "erledigt" : undefined}>
                <input type="checkbox" id={`prep-${p.id}`} checked={ist} onChange={() => umschalten(p.id)} />
                <label htmlFor={`prep-${p.id}`}>
                  <span className="prep-punkt">{p.titel}</span>
                  <span className="leise klein">{p.unter}</span>
                </label>
                {p === naechster ? (
                  <Link href={p.href} className="prep-chip">
                    als Nächstes
                  </Link>
                ) : (
                  <Link href={p.href} className="prep-oeffnen" aria-label={`${p.titel} öffnen`}>
                    öffnen
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <div className="prep-fuss">
          {naechster && (
            <Link href={naechster.href} className="knopf">
              Weiter: {naechster.titel}
            </Link>
          )}
          <Link href={`/pruefungen/${pruefungId}`} className="knopf geist">
            Was kommt dran?
          </Link>
        </div>
      </div>
      <p className="leise klein">Abhaken wird nur auf diesem Gerät gespeichert.</p>
    </section>
  );
}
