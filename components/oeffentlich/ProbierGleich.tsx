"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Kaestchen, { type KaestchenZustand } from "@/components/wow/Kaestchen";

/**
 * Idee 8 „Probier's gleich“: kleine Aufgabe im Startbild der öffentlichen Startseite (app/Landing.tsx).
 * Drei Aufgaben zu den binomischen Formeln nacheinander. Falsch: das Kästchen (Idee 3) wackelt und es kommt ein Tipp,
 * nicht die Lösung. Richtig: es hüpft, ein kurzer Satz und „Nächste“. Nach der letzten: Satz und „Kostenlos starten“.
 * Rückmeldung steht immer als Text da (aria-live); die Bewegung macht wow.css, ohne Bewegung bleibt das Kästchen still.
 * Wird nur gezeigt, wenn der Schalter „wow_momente“ an ist (entscheidet Landing am Server).
 */
type Antwort = { text: string; tipp?: string };
type Aufgabe = { frage: string; vorgelesen: string; antworten: Antwort[]; richtig: string };

const AUFGABEN: Aufgabe[] = [
  {
    frage: "(x + 3)² = ?",
    vorgelesen: "x plus 3, zum Quadrat",
    antworten: [
      { text: "x² + 9", tipp: "Noch nicht. Was passiert mit dem 2ab in der Mitte?" },
      { text: "x² + 6x + 9" },
      { text: "x² + 3x + 9", tipp: "Fast. Das Mischglied heißt 2ab, nicht ab." },
    ],
    richtig: "Richtig. Die 6x sind das Mischglied 2 · x · 3.",
  },
  {
    frage: "(a − 5)² = ?",
    vorgelesen: "a minus 5, zum Quadrat",
    antworten: [
      { text: "a² − 25", tipp: "Noch nicht. Was passiert mit dem 2ab in der Mitte?" },
      { text: "a² + 10a + 25", tipp: "Fast. Welches Vorzeichen hat das Mischglied bei einer Differenz?" },
      { text: "a² − 10a + 25" },
    ],
    richtig: "Genau. Minus in der Klammer, minus beim Mischglied.",
  },
  {
    frage: "(2x + 1)² = ?",
    vorgelesen: "2x plus 1, zum Quadrat",
    antworten: [
      { text: "4x² + 4x + 1" },
      { text: "2x² + 4x + 1", tipp: "Fast. Wird die 2 vor dem x mitquadriert?" },
      { text: "4x² + 2x + 1", tipp: "Fast. Rechne das Mischglied nach: 2 · 2x · 1." },
    ],
    richtig: "Sitzt. (2x)² ist 4x², das Mischglied 4x.",
  },
];

const START_TEXT = "Daneben? Dann gibt's einen Tipp, keine Lösung.";

export default function ProbierGleich() {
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
        <span id="probier-titel">Probier&apos;s gleich</span>
        <span>
          {nr + 1} / {AUFGABEN.length}
        </span>
      </div>
      <p className="o-probier-frage">
        <span aria-hidden="true">{aufgabe.frage}</span>
        <span className="o-nur-sr">{`Aufgabe ${nr + 1} von ${AUFGABEN.length}: ${aufgabe.vorgelesen}. Welche Antwort stimmt?`}</span>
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
              {ok && <span className="o-nur-sr"> (richtig)</span>}
              {nein && <span className="o-nur-sr"> (falsch)</span>}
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
              Nächste
            </button>
          </>
        )}
        {geloest && letzte && (
          <>
            {" Alle drei selbst gelöst. So übst du mit Prepped, nur eben mit deinem eigenen Stoff. "}
            <Link className="o-probier-weiter" href="/registrieren" ref={startRef}>
              Kostenlos starten
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
