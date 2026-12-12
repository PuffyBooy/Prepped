"use client";
import { useState } from "react";
import Ikon from "@/components/Ikon";
import SeitenTour, { type SeitenTourId } from "@/components/SeitenTour";
import { hinweisGesehen } from "@/app/tour/aktionen";
import { useSprache } from "@/components/SprachKontext";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";
import "./seiten-hinweis.css";

/** Die Zeile zu components/SeitenHinweis.tsx: „Kurz zeigen“ startet die Tour, × blendet die Zeile für immer aus. */
export default function SeitenHinweisZeile({ id, children }: { id: SeitenTourId; children: React.ReactNode }) {
  const t = HINWEIS_TEXTE[useSprache()].seitenHinweis;
  const [weg, setWeg] = useState(false);
  const [tour, setTour] = useState(false);
  return (
    <>
      {!weg && (
        <aside className="seiten-hinweis" data-test="seiten-hinweis" data-hinweis={id} aria-label={t.label}>
          <span className="ikon-kachel lime" aria-hidden>
            <Ikon name="frage" />
          </span>
          <p>
            <b>{t.neuHier}</b> {children}
          </p>
          <div className="seiten-hinweis-knoepfe">
            <button type="button" className="knopf geist klein" onClick={() => setTour(true)} disabled={tour}>
              {t.zeigen}
            </button>
            <button
              type="button"
              className="seiten-hinweis-zu"
              aria-label={t.ausblenden}
              onClick={() => {
                setWeg(true);
                setTour(false);
                void hinweisGesehen(id).catch(() => {});
              }}
            >
              <Ikon name="schliessen" groesse={18} />
            </button>
          </div>
        </aside>
      )}
      {tour && (
        <SeitenTour
          id={id}
          onEnde={() => {
            setTour(false);
            setWeg(true);
          }}
        />
      )}
    </>
  );
}
