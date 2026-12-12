"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pfeil } from "./Symbole";
import "./css/start-handy.css";

/**
 * Startseite am Handy (≤ 640px, CSS in css/start-handy.css): feste Leiste unten mit „Kostenlos starten“.
 * Sichtbar, sobald der Knopf im Startbild aus dem Bild gescrollt ist; weg, sobald der Schluss-Block oder die Fußzeile
 * zu sehen ist (dort steht der Knopf ohnehin). Solange das Cookie-Fenster offen ist, blendet die CSS die Leiste aus.
 * Die Datei bringt auch die übrigen Handy-Regeln der Startseite mit (kürzere Seite).
 */
export default function StartLeiste({ text = "Kostenlos starten " }: { text?: string }) {
  const [zeigen, setZeigen] = useState(false);

  useEffect(() => {
    const knopf = document.querySelector(".o-held .o-aktionen");
    const ende = [document.querySelector(".o-schluss"), document.querySelector(".o-fuss")].filter((e): e is Element => !!e);
    if (!knopf) return;
    let knopfWeg = false;
    const endeDa = new Set<Element>();
    const neu = () => setZeigen(knopfWeg && endeDa.size === 0);
    const beobachterKnopf = new IntersectionObserver(([e]) => {
      // erst zeigen, wenn der Knopf nach oben aus dem Bild ist (nicht, solange er noch unten kommt)
      knopfWeg = !e.isIntersecting && e.boundingClientRect.top < 0;
      neu();
    });
    const beobachterEnde = new IntersectionObserver((eintraege) => {
      for (const e of eintraege) {
        if (e.isIntersecting) endeDa.add(e.target);
        else endeDa.delete(e.target);
      }
      neu();
    });
    beobachterKnopf.observe(knopf);
    for (const e of ende) beobachterEnde.observe(e);
    return () => {
      beobachterKnopf.disconnect();
      beobachterEnde.disconnect();
    };
  }, []);

  // Solange die Leiste da ist, den kleinen „Kostenlos starten“ im Kopf ausblenden (sonst zwei gleiche Knöpfe im Bild)
  useEffect(() => {
    if (zeigen) document.body.dataset.startleiste = "";
    else delete document.body.dataset.startleiste;
    return () => {
      delete document.body.dataset.startleiste;
    };
  }, [zeigen]);

  return (
    <div className="o-startleiste" data-an={zeigen ? "" : undefined} aria-hidden={!zeigen} inert={!zeigen}>
      <Link className="o-knopf" href="/registrieren" tabIndex={zeigen ? undefined : -1}>
        {text}
        <Pfeil />
      </Link>
    </div>
  );
}
