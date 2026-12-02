"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { neuigkeitenGelesen } from "./tour/aktionen";
import type { Neuigkeit } from "@/lib/neuigkeiten";
import Ikon from "@/components/Ikon";

/** „Was ist neu?“ – bis man es wegklickt (dann für immer weg, bis zum nächsten Update) */
export default function Neuigkeiten({ liste }: { liste: Neuigkeit[] }) {
  const [weg, setWeg] = useState(false);
  const [, starten] = useTransition();
  if (weg || !liste.length) return null;
  return (
    <section className="neu-band" aria-label="Was ist neu?">
      <div className="heute-karte-kopf">
        <h2>
          <span className="abz neu">Neu</span> bei Prepped
        </h2>
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            setWeg(true);
            starten(() => neuigkeitenGelesen());
          }}
        >
          Alles klar
        </button>
      </div>
      <ul className="neu-raster">
        {liste.map((n) => (
          <li key={n.id}>
            <b>{n.titel}</b>
            <p>{n.text}</p>
            {n.link && (
              <Link href={n.link.href}>
                {n.link.text}
                <Ikon name="pfeil" groesse={15} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
