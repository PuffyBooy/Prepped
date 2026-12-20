"use client";
import { useState } from "react";
import Ikon from "@/components/Ikon";
import { feedbackOeffnen } from "@/components/FeedbackKnopf";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Filter = "alle" | "aktiv" | "zu";

/** Kopf „Alle Plus-Funktionen“ mit Reitern Alle / Aktiv / Noch nicht freigeschaltet; filtert die Kacheln (data-frei) */
export function FunktionsFilter({ titel, satz, zahlen, children }: { titel: string; satz: string; zahlen: Record<Filter, number>; children: React.ReactNode }) {
  const [filter, setFilter] = useState<Filter>("alle");
  const t = TEXTE[useSprache()].filter;
  const reiter: [Filter, string][] = [
    ["alle", t.alle],
    ["aktiv", t.aktiv],
    ["zu", t.zu],
  ];
  return (
    <section className="ms-funktionen" aria-labelledby="ms-funktionen-titel">
      {/* zugeklappt: nur Titel und ein Satz; Reiter und Kacheln nach „Anzeigen“ */}
      <details className="ms-auf">
        <summary className="ms-kopf2">
          <div>
            <h2 id="ms-funktionen-titel">{titel}</h2>
            <p>
              {satz} <span className="ms-zeigen">{t.zeigen}</span>
            </p>
          </div>
        </summary>
        <div className="ms-reiter" role="tablist" aria-label={t.label}>
          {reiter.map(([f, text]) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} aria-controls="ms-kacheln" className={filter === f ? "an" : ""} onClick={() => setFilter(f)} data-filter={f}>
              {text} <b>{zahlen[f]}</b>
            </button>
          ))}
        </div>
        <div className="ms-kacheln" id="ms-kacheln" role="tabpanel" data-filter={filter}>
          {children}
        </div>
      </details>
    </section>
  );
}

/** Letzte Kachel „Dein Wunsch“: öffnet den Feedback-Dialog mit „Idee“ */
export function WunschKnopf() {
  const t = TEXTE[useSprache()];
  return (
    <button type="button" className="knopf geist klein" onClick={() => feedbackOeffnen("idee")}>
      <Ikon name="wuensche" groesse={15} />
      {t.wuenschen}
    </button>
  );
}
