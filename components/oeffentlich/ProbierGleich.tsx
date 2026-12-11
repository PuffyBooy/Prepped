"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Kaestchen, { type KaestchenZustand } from "@/components/wow/Kaestchen";
import { link, type Sprache } from "@/lib/sprache";
import { PROBIER_TEXTE } from "./probier-texte";

/**
 * Idee 8 „Probier's gleich“: kleine Aufgabe im Startbild der öffentlichen Startseite (app/Landing.tsx).
 * Drei Aufgaben zu den binomischen Formeln nacheinander. Falsch: das Kästchen (Idee 3) wackelt und es kommt ein Tipp,
 * nicht die Lösung. Richtig: es hüpft, ein kurzer Satz und „Nächste“. Nach der letzten: Satz und „Kostenlos starten“.
 * Rückmeldung steht immer als Text da (aria-live); die Bewegung macht wow.css, ohne Bewegung bleibt das Kästchen still.
 * Wird nur gezeigt, wenn der Schalter „wow_momente“ an ist (entscheidet Landing am Server).
 * Texte und Aufgaben in der Sprache der Seite (probier-texte.ts).
 */
export default function ProbierGleich({ sprache = "de" }: { sprache?: Sprache }) {
  const t = PROBIER_TEXTE[sprache];
  const AUFGABEN = t.aufgaben;
  const START_TEXT = t.start;
  const [nr, setNr] = useState(0);
  const [falsch, setFalsch] = useState<number[]>([]);
  const [geloest, setGeloest] = useState(false);
  const [meldung, setMeldung] = useState(START_TEXT);
  // Figur: Zustand + Zähler, damit „falsch“ zweimal hintereinander neu abspielt
  const [figur, setFigur] = useState<{ z: KaestchenZustand; n: number }>({ z: "ruhig", n: 0 });
  const zurueck = useRef<ReturnType<typeof setTimeout> | null>(null);
  const weiterRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLAnchorElement>(null);
  const wahlRef = useRef<HTMLDivElement>(null);
  const fokusNachWechsel = useRef(false);

  const aufgabe = AUFGABEN[nr];
  const letzte = nr === AUFGABEN.length - 1;

  useEffect(() => () => {
    if (zurueck.current) clearTimeout(zurueck.current);
  }, []);

  // Fokus mitnehmen: nach „richtig“ auf „Nächste“ bzw. „Kostenlos starten“, nach „Nächste“ auf die erste Antwort
  useEffect(() => {
    if (geloest) (letzte ? startRef.current : weiterRef.current)?.focus();
  }, [geloest, letzte]);
  useEffect(() => {
    if (!fokusNachWechsel.current) return;
    fokusNachWechsel.current = false;
    wahlRef.current?.querySelector("button")?.focus();
  }, [nr]);

  function zeigeFigur(z: KaestchenZustand, dauer: number) {
    if (zurueck.current) clearTimeout(zurueck.current);
    setFigur((f) => ({ z, n: f.n + 1 }));
    zurueck.current = setTimeout(() => setFigur((f) => ({ z: "ruhig", n: f.n + 1 })), dauer);
  }

  function waehle(i: number) {
    if (geloest) return;
    const a = aufgabe.antworten[i];
    if (a.tipp) {
      setFalsch((f) => (f.includes(i) ? f : [...f, i]));
      setMeldung(a.tipp);
      zeigeFigur("falsch", 1300);
    } else {
      setGeloest(true);
      setMeldung(aufgabe.richtig);
      zeigeFigur("richtig", 1400);
    }
  }

  function naechste() {
    fokusNachWechsel.current = true;
    setNr((n) => n + 1);
    setFalsch([]);
    setGeloest(false);
    setMeldung(START_TEXT);
  }

  return (
    <div className="o-probier" data-test="probier-gleich" data-aufgabe={nr + 1}>
      <Kaestchen key={figur.n} zustand={figur.z} groesse={54} className="o-probier-figur" />
      <div className="o-probier-kopf">
        <span id="probier-titel">{t.titel}</span>
        <span>
          {nr + 1} / {AUFGABEN.length}
        </span>
      </div>
      <p className="o-probier-frage">
        <span aria-hidden="true">{aufgabe.frage}</span>
        <span className="o-nur-sr">{t.vorlesen(nr + 1, AUFGABEN.length, aufgabe.vorgelesen)}</span>
      </p>
      <div className="o-probier-wahl" role="group" aria-labelledby="probier-titel" ref={wahlRef}>
        {aufgabe.antworten.map((a, i) => {
          const ok = geloest && !a.tipp;
          const nein = falsch.includes(i);
          return (
            <button
              key={`${nr}-${i}`}
              type="button"
              className={ok ? "o-ok" : nein ? "o-nein" : undefined}
              disabled={geloest}
              aria-describedby="probier-meldung"
              onClick={() => waehle(i)}
            >
              {a.text}
              {ok && <span className="o-nur-sr">{t.richtigSr}</span>}
              {nein && <span className="o-nur-sr">{t.falschSr}</span>}
            </button>
          );
        })}
      </div>
      <p className="o-probier-text" id="probier-meldung" aria-live="polite" data-test="probier-meldung">
        {geloest ? <b>{meldung}</b> : meldung}
        {geloest && !letzte && (
          <>
            {" "}
            <button type="button" className="o-probier-weiter" ref={weiterRef} onClick={naechste}>
              {t.naechste}
            </button>
          </>
        )}
        {geloest && letzte && (
          <>
            {t.fertig}
            <Link className="o-probier-weiter" href={link(sprache, "/registrieren")} ref={startRef}>
              {t.starten}
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
