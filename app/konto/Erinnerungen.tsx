"use client";
import { useOptimistic, useTransition } from "react";
import { erinnerungSetzen } from "./aktionen";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Art = { art: string; name: string; hilfe: string; an: boolean };

/** Welche Erinnerungs-Mails man bekommen möchte */
export default function Erinnerungen({ arten, hatEmail }: { arten: Art[]; hatEmail: boolean }) {
  const t = TEXTE[useSprache()].erinnerungen;
  const [, starten] = useTransition();
  // Schalter „mitdenken“: „Gespeichert ✓“ neben dem Schalter, der gerade umgelegt wurde
  const gespeichert = useGespeichert();
  const [liste, setzen] = useOptimistic(arten, (alt, neu: { art: string; an: boolean }) => alt.map((a) => (a.art === neu.art ? { ...a, an: neu.an } : a)));
  return (
    <section id="erinnerungen" className="panel stapel" style={{ gap: 10 }}>
      <h2>{t.titel}</h2>
      {!hatEmail && <p className="meldung fehler klein">{t.keineEmail}</p>}
      {liste.map((a) => (
        <label key={a.art} className="schalter-zeile">
          <input
            type="checkbox"
            role="switch"
            checked={a.an}
            onChange={(e) => {
              const an = e.target.checked;
              starten(async () => {
                setzen({ art: a.art, an });
                await gespeichert.merken(() => erinnerungSetzen(a.art, an), a.art);
              });
            }}
          />
          <span>
            <b>{a.name}</b> <span className="leise klein">– {a.hilfe}</span> <Gespeichert g={gespeichert} fuer={a.art} />
          </span>
        </label>
      ))}
    </section>
  );
}
