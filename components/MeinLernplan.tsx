"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAbgehakt } from "@/components/PrepListe";
import { lernplanRechnen, type PrepPunkt } from "@/lib/lernplan";

/**
 * Prüfungskalender der Gruppe: „Mein Lernplan“ zu einer Prüfung – was heute dran ist und wie weit die EIGENE Checkliste
 * ist. Dieselben Häkchen wie auf der Prüfungsseite (nur im Browser, components/PrepListe.tsx useAbgehakt), derselbe
 * Plan (lib/lernplan.ts). Abgehakt wird auf der Prüfungsseite.
 */
export default function MeinLernplan({ pruefungId, punkte, tage }: { pruefungId: string; punkte: PrepPunkt[]; tage: number }) {
  const { erledigt } = useAbgehakt(pruefungId);
  const plan = lernplanRechnen(punkte, erledigt, tage);
  const zur = `/pruefungen/${pruefungId}`;

  if (punkte.length === 0) {
    return (
      <p className="leise klein" data-test="lernplan">
        <b>Mein Lernplan:</b> noch keine Themen eingetragen.{" "}
        <Link href={zur}>Was kommt dran?</Link>
      </p>
    );
  }

  let heuteText: ReactNode;
  if (plan.offen === 0) heuteText = "alles abgehakt – du bist prepped.";
  else if (tage <= 0) heuteText = "Heute ist die Prüfung – viel Erfolg!";
  else if (tage === 1) heuteText = "nur noch wiederholen – Lernkarten und Probetest.";
  else
    heuteText = (
      <>
        {plan.heute.map((p, i) => (
          <span key={p.id}>
            {i > 0 && ", "}
            <Link href={p.href}>{p.titel}</Link>
            <span className="leise"> ({p.unter})</span>
          </span>
        ))}
      </>
    );

  return (
    <div className="mein-lernplan" data-test="lernplan">
      <div className="mein-lernplan-kopf">
        <b>Mein Lernplan</b>
        <span className="prep-fortschritt">
          <span className="prep-balken" role="progressbar" aria-valuemin={0} aria-valuemax={punkte.length} aria-valuenow={plan.fertig} aria-label="Abgehakt">
            <i style={{ width: `${plan.prozent}%` }} />
          </span>
          <span className="klein" data-test="lernplan-stand">
            {plan.fertig}/{punkte.length} abgehakt
          </span>
        </span>
      </div>
      <p className="klein" data-test="lernplan-heute">
        <b>Heute dran:</b> {heuteText}
      </p>
      <Link href={zur} className="klein">
        Zur Checkliste →
      </Link>
    </div>
  );
}
