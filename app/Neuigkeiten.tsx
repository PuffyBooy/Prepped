"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { neuigkeitenGelesen } from "./tour/aktionen";
import type { Neuigkeit } from "@/lib/neuigkeiten";

/** „Was ist neu?“ – bis man es wegklickt (dann für immer weg, bis zum nächsten Update) */
export default function Neuigkeiten({ liste }: { liste: Neuigkeit[] }) {
  const [weg, setWeg] = useState(false);
  const [, starten] = useTransition();
  if (weg || !liste.length) return null;
  return (
    <section className="neu-kasten" aria-label="Was ist neu?">
      <div className="neu-kopf">
        <b>✨ Neu bei Prepped</b>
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
      <ul>
        {liste.map((n) => (
          <li key={n.id}>
            <b>{n.titel}</b> – {n.text}
            {n.link && (
              <>
                {" "}
                <Link href={n.link.href}>{n.link.text} →</Link>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
