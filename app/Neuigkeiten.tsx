"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { neuigkeitenGelesen } from "./tour/aktionen";
import type { Neuigkeit } from "@/lib/neuigkeiten";
import Ikon from "@/components/Ikon";
import { useSprache } from "@/components/SprachKontext";
import { HEUTE_TEXTE, NEUIGKEITEN_EN } from "./heute-texte";

/** „Was ist neu?“ – bis man es wegklickt (dann für immer weg, bis zum nächsten Update) */
export default function Neuigkeiten({ liste }: { liste: Neuigkeit[] }) {
  const [weg, setWeg] = useState(false);
  const [, starten] = useTransition();
  const sprache = useSprache();
  const t = HEUTE_TEXTE[sprache].neuigkeiten;
  if (weg || !liste.length) return null;
  return (
    <section className="neu-band" aria-label={t.label}>
      <div className="heute-karte-kopf">
        <h2>
          <span className="abz neu">{t.neu}</span>{t.beiPrepped}
        </h2>
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setWeg(true);
            starten(() => neuigkeitenGelesen());
          }}
        >
          {t.allesKlar}
        </button>
      </div>
      <ul className="neu-raster">
        {liste.map((n) => {
          // Englisch, wenn es eine Übersetzung gibt (heute-texte.ts NEUIGKEITEN_EN), sonst wie gespeichert
          const en = sprache === "en" ? NEUIGKEITEN_EN[n.id] : undefined;
          return (
          <li key={n.id}>
            {/* nur der Titel sichtbar, die Erklärung zum Aufklappen */}
            <details>
              <summary>
                <b>{en?.titel ?? n.titel}</b>
              </summary>
              <p>{en?.text ?? n.text}</p>
            </details>
            {n.link && (
              <Link href={n.link.href}>
                {en?.link ?? n.link.text}
                <Ikon name="pfeil" groesse={15} />
              </Link>
            )}
          </li>
          );
        })}
      </ul>
    </section>
  );
}
