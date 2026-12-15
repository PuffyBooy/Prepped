"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Ikon from "@/components/Ikon";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./ratgeber-texte";
import "./ratgeber-karten.css";

export type RatgeberKarte = { slug: string; titel: string; satz: string; minuten: number; href: string };

/** Im Browser gemerkt: bis wann die Tipps ausgeblendet sind (Zeitstempel in ms) */
const SCHLUESSEL = "prepped-ratgeber-karten-aus";
const DAUER = 30 * 86_400_000;

/** „Tipps zum Lernen“: ruhige Karten mit Link zum Ratgeber-Artikel, ausblendbar (30 Tage, nur dieser Browser) */
export default function RatgeberKartenListe({ karten }: { karten: RatgeberKarte[] }) {
  const t = TEXTE[useSprache()];
  const [aus, setAus] = useState(false);

  useEffect(() => {
    try {
      const bis = Number(localStorage.getItem(SCHLUESSEL) ?? 0);
      // erst nach dem Laden lesbar (localStorage gibt es am Server nicht)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (bis > Date.now()) setAus(true);
    } catch {
      /* privater Modus: immer zeigen */
    }
  }, []);

  if (aus) return null;
  return (
    <section className="rg-tipps" aria-labelledby="rg-tipps-titel" data-test="ratgeber-karten">
      <div className="rg-tipps-kopf">
        <h2 id="rg-tipps-titel">{t.titel}</h2>
        <button
          type="button"
          className="knopf geist klein"
          title={t.ausblendenTitel}
          onClick={() => {
            try {
              localStorage.setItem(SCHLUESSEL, String(Date.now() + DAUER));
            } catch {
              /* nicht speicherbar: gilt bis zum Neuladen */
            }
            setAus(true);
          }}
        >
          {t.ausblenden}
        </button>
      </div>
      <ul className="rg-tipps-liste">
        {karten.map((k) => (
          <li key={k.slug}>
            <Link href={k.href} className="rg-tipp" aria-label={t.lesen(k.titel)} data-slug={k.slug}>
              <b>{k.titel}</b>
              <span>{k.satz}</span>
              <small>
                <Ikon name="uhr" groesse={14} /> {t.lesezeit(k.minuten)}
                <Ikon name="weiter" groesse={15} className="pfeil" />
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
