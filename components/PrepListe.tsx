"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type PrepPunkt = { id: string; titel: string; unter: string; href: string };

type Props = {
  pruefungId: string;
  titel: string;
  datumText: string;
  punkte: PrepPunkt[];
  /** Tage bis zur Prüfung (für den Lernplan) */
  tage?: number;
};

/**
 * Die Checkliste für die nächste Prüfung: jeder Bereich der Prüfungsthemen ist ein Punkt zum Abhaken.
 * Was abgehakt ist, bleibt NUR im Browser (localStorage) – am Server wird kein Lernfortschritt gespeichert.
 */
export default function PrepListe({ pruefungId, titel, datumText, punkte, tage, eingebettet = false }: Props & { eingebettet?: boolean }) {
  const Titel = eingebettet ? "h2" : "h1";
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

  // Lernplan: die offenen Punkte gleichmäßig auf die Tage bis zur Prüfung verteilen; der letzte Tag bleibt zum Wiederholen frei
  const offenePunkte = punkte.filter((p) => !erledigt.has(p.id));
  const lerntage = tage !== undefined && tage >= 2 ? tage - 1 : null;
  const proTag = lerntage ? Math.max(1, Math.ceil(offenePunkte.length / lerntage)) : 0;
  const heute = new Set(offenePunkte.slice(0, proTag).map((p) => p.id));

  return (
    <section className="prep-stapel">
      <Titel className="prep-titel">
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
      </Titel>

      {tage !== undefined && offen > 0 && (
        <p className="lernplan" role="note">
          {tage <= 0 ? (
            <>📅 Heute ist die Prüfung – viel Erfolg!</>
          ) : tage === 1 ? (
            <>📅 Morgen ist die Prüfung: heute nur noch wiederholen – Lernkarten und Probetest, nichts Neues mehr.</>
          ) : (
            <>
              📅 <b>Lernplan:</b> heute {proTag} {proTag === 1 ? "Punkt" : "Punkte"} (markiert), dann bist du bis zum Vortag fertig und hast einen Tag zum
              Wiederholen.
            </>
          )}
        </p>
      )}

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
                    {heute.has(p.id) && lerntage ? "heute · als Nächstes" : "als Nächstes"}
                  </Link>
                ) : heute.has(p.id) ? (
                  <Link href={p.href} className="prep-chip heute">
                    heute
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
