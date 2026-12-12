"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAbgehakt } from "@/components/PrepListe";
import { lernplanRechnen, type PrepPunkt } from "@/lib/lernplan";
import { useSprache } from "@/components/SprachKontext";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";

/**
 * Prüfungskalender der Gruppe: „Mein Lernplan“ zu einer Prüfung – was heute dran ist und wie weit die EIGENE Checkliste
 * ist. Dieselben Häkchen wie auf der Prüfungsseite (nur im Browser, components/PrepListe.tsx useAbgehakt), derselbe
 * Plan (lib/lernplan.ts). Abgehakt wird auf der Prüfungsseite.
 */
export default function MeinLernplan({ pruefungId, punkte, tage }: { pruefungId: string; punkte: PrepPunkt[]; tage: number }) {
  const t = HINWEIS_TEXTE[useSprache()].lernplan;
  const { erledigt } = useAbgehakt(pruefungId);
  const plan = lernplanRechnen(punkte, erledigt, tage);
  const zur = `/pruefungen/${pruefungId}`;

  if (punkte.length === 0) {
    return (
      <p className="leise klein" data-test="lernplan">
        <b>{t.titelDoppelpunkt}</b>{t.keineThemen}{" "}
        <Link href={zur}>{t.wasKommt}</Link>
      </p>
    );
  }

  let heuteText: ReactNode;
  if (plan.offen === 0) heuteText = t.allesAbgehakt;
  else if (tage <= 0) heuteText = t.heuteIst;
  else if (tage === 1) heuteText = t.wiederholen;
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
        <b>{t.titel}</b>
        <span className="prep-fortschritt">
          <span className="prep-balken" role="progressbar" aria-valuemin={0} aria-valuemax={punkte.length} aria-valuenow={plan.fertig} aria-label={t.abgehakt}>
            <i style={{ width: `${plan.prozent}%` }} />
          </span>
          <span className="klein" data-test="lernplan-stand">
            {t.stand(plan.fertig, punkte.length)}
          </span>
        </span>
      </div>
      <p className="klein" data-test="lernplan-heute">
        <b>{t.heuteDran}</b> {heuteText}
      </p>
      <Link href={zur} className="klein">
        {t.zurCheckliste}
      </Link>
    </div>
  );
}
