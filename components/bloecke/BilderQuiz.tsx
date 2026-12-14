"use client";

/**
 * Bilder-Quiz (Schalter bilder_quiz): eine Frage nach der anderen. Antworten sind Bilder („Welche Zelle ist
 * pflanzlich?“ → 2–4 Bilder, ihr Text steht erst nach dem Prüfen da) oder Texte zu einem Bild zur Frage. Prüfen →
 * richtig/falsch mit Erklärung → Weiter → Ergebnis. Bilder kommen aus dem Material (Upload oder freies Bild mit
 * Lizenzzeile je Bild). Ohne Schalter: Fragen mit Bildern und Lösung als Text (BilderQuizErsatz). Ohne KI.
 */
import "./bilder.css";
import { useEffect, useRef, useState } from "react";
import { bildAntworten, bilderQuizFragen, type BilderFrage, type BilderQuizBlock } from "@/lib/bloecke";
import { useSprache } from "@/components/SprachKontext";
import type { MaterialInfo } from "./BloeckeAnzeige";
import Md from "./Md";
import WebbildZeile from "./WebbildZeile";
import { useBilderAn } from "./bilder-kontext";
import { BILDER_TEXTE } from "./bilder-texte";

const buchstabe = (j: number) => String.fromCharCode(65 + j);

export function BilderQuizBaustein({ b, materialien }: { b: BilderQuizBlock; materialien: Record<number, MaterialInfo> }) {
  const { quiz } = useBilderAn();
  const fragen = bilderQuizFragen(b);
  if (!fragen.length) return null;
  if (!quiz) return <BilderQuizErsatz b={b} fragen={fragen} materialien={materialien} />;
  return <BilderQuiz b={b} fragen={fragen} materialien={materialien} />;
}

/** Ein Bild aus dem Material mit Lizenzzeile (bei freien Bildern) – fehlt es (gesperrt), bleibt der Alt-Text */
function QuizBild({ m, alt, klasse }: { m?: MaterialInfo; alt: string; klasse: string }) {
  if (!m) return alt ? <span className={`${klasse} bq-ohne-bild`}>{alt}</span> : null;
  return (
    <span className={klasse}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
      <img src={`/api/material/${m.id}`} alt={alt || m.titel} loading="lazy" draggable={false} />
    </span>
  );
}

/** Lizenzzeilen (freie Bilder) gesammelt unter der Frage – nicht im Antwort-Knopf, damit „Bild melden“ ein eigener Knopf bleibt */
function Lizenzen({ f, materialien }: { f: BilderFrage; materialien: Record<number, MaterialInfo> }) {
  const t = BILDER_TEXTE[useSprache()];
  const eintraege = [
    { id: f.materialId, name: t.bildZurFrage },
    ...f.antworten.map((a, j) => ({ id: a.materialId, name: t.antwortBild(buchstabe(j)) })),
  ].filter((x) => x.id > 0 && materialien[x.id]?.webbild);
  if (!eintraege.length) return null;
  return (
    <div className="bq-lizenzen">
      {eintraege.map((x, i) => (
        <div key={i} className="bq-lizenz" data-lizenz-fuer={x.name}>
          <span className="klein leise">{x.name}:</span>
          <WebbildZeile materialId={x.id} w={materialien[x.id].webbild!} />
        </div>
      ))}
    </div>
  );
}

/** Ohne Schalter: alle Fragen mit Bildern, Antworten und Lösung untereinander */
export function BilderQuizErsatz({ b, fragen, materialien }: { b: BilderQuizBlock; fragen: BilderFrage[]; materialien: Record<number, MaterialInfo> }) {
  const t = BILDER_TEXTE[useSprache()];
  return (
    <section className="fb-ersatz bq-ersatz" data-ersatz="bilder_quiz">
      <b>{b.titel || t.quiz}</b>
      <ol>
        {fragen.map((f, i) => (
          <li key={i} className="stapel" style={{ gap: 6 }}>
            {f.frage.trim() && <Md text={f.frage} />}
            {f.materialId > 0 && <QuizBild m={materialien[f.materialId]} alt={f.alt} klasse="bq-fragebild" />}
            <ul className="bq-ersatz-antworten">
              {f.antworten.map((a, j) => (
                <li key={j}>
                  {buchstabe(j)}) {a.materialId > 0 && <QuizBild m={materialien[a.materialId]} alt={a.alt} klasse="bq-mini" />} {a.text}
                </li>
              ))}
            </ul>
            <span>
              <b>{t.loesung}:</b> {buchstabe(f.richtig)}
              {f.antworten[f.richtig]?.text ? ` – ${f.antworten[f.richtig].text}` : ""}
            </span>
            {f.erklaerung.trim() && <Md text={f.erklaerung} />}
            <Lizenzen f={f} materialien={materialien} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function BilderQuiz({ b, fragen, materialien }: { b: BilderQuizBlock; fragen: BilderFrage[]; materialien: Record<number, MaterialInfo> }) {
  const t = BILDER_TEXTE[useSprache()];
  const [nr, setNr] = useState(0);
  const [wahl, setWahl] = useState<number | null>(null);
  const [geprueft, setGeprueft] = useState(false);
  const [hinweis, setHinweis] = useState(false);
  const [richtig, setRichtig] = useState(0);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const kopf = useRef<HTMLHeadingElement>(null);
  const ersterZug = useRef(true);
  useEffect(() => {
    if (geprueft) weiterKnopf.current?.focus({ preventScroll: true });
  }, [geprueft]);
  useEffect(() => {
    // nach „Weiter“ zur neuen Frage (nicht beim ersten Anzeigen)
    if (ersterZug.current) {
      ersterZug.current = false;
      return;
    }
    kopf.current?.focus({ preventScroll: true });
  }, [nr]);

  const fertig = nr >= fragen.length;
  const pruefen = () => {
    if (wahl === null) {
      setHinweis(true);
      return;
    }
    setHinweis(false);
    setGeprueft(true);
    if (wahl === fragen[nr].richtig) setRichtig((r) => r + 1);
  };
  const weiter = () => {
    setNr((n) => n + 1);
    setWahl(null);
    setGeprueft(false);
  };

  if (fertig)
    return (
      <section className="bq-baustein bk-uebung" data-bilder-quiz={b.id} data-ergebnis={`${richtig}/${fragen.length}`}>
        <h3 ref={kopf} tabIndex={-1}>
          {b.titel || t.quiz}
        </h3>
        <b className="fb-ergebnis" role="status">
          {t.ergebnis}: {t.ergebnisQuiz(richtig, fragen.length)}
        </b>
        <div>
          <button
            type="button"
            className="knopf geist klein"
            data-knopf="nochmal"
            onClick={() => {
              setNr(0);
              setRichtig(0);
              setWahl(null);
              setGeprueft(false);
            }}
          >
            {t.nochmal}
          </button>
        </div>
      </section>
    );

  const f = fragen[nr];
  const mitBildern = bildAntworten(f);
  const stimmt = wahl === f.richtig;
  return (
    <section className="bq-baustein bk-uebung" data-bilder-quiz={b.id} data-frage={nr}>
      <div className="ba-kopf">
        <h3 ref={kopf} tabIndex={-1}>
          {b.titel || t.quiz}
        </h3>
        <span className="leise klein">{t.frage(nr + 1, fragen.length)}</span>
      </div>
      {f.frage.trim() && <Md text={f.frage} />}
      {f.materialId > 0 && <QuizBild m={materialien[f.materialId]} alt={f.alt} klasse="bq-fragebild" />}
      <div className={mitBildern ? "bq-bilder" : "bk-antworten"} role="radiogroup" aria-label={f.frage.replace(/[*_$`#>]/g, "").slice(0, 200) || t.quiz}>
        {f.antworten.map((a, j) => {
          const gewaehlt = wahl === j;
          const zustand = geprueft ? (j === f.richtig ? " richtig" : gewaehlt ? " falsch" : "") : gewaehlt ? " gewaehlt" : "";
          // Bild-Antworten: Text erst nach dem Prüfen (sonst verrät er die Lösung); vorher heißt der Knopf „Antwort A: <Alt-Text>“
          const textZeigen = !mitBildern || geprueft || a.materialId === 0;
          return (
            <button
              type="button"
              key={j}
              role="radio"
              aria-checked={gewaehlt}
              aria-label={mitBildern ? `${t.antwortBild(buchstabe(j))}: ${a.alt || a.text}${geprueft && a.text && a.text !== a.alt ? ` (${a.text})` : ""}` : undefined}
              className={`${mitBildern ? "bq-karte" : "bk-antwort"}${zustand}`}
              data-antwort={j}
              onClick={() => {
                if (geprueft) return;
                setWahl(j);
                setHinweis(false);
              }}
            >
              <span className="bk-buchstabe">{buchstabe(j)}</span>
              {a.materialId > 0 && <QuizBild m={materialien[a.materialId]} alt={a.alt} klasse="bq-antwortbild" />}
              {textZeigen && a.text && (mitBildern ? <span className="bq-unterschrift">{a.text}</span> : <Md text={a.text} inline />)}
            </button>
          );
        })}
      </div>
      <div role="status" className="bq-rueckmeldung" data-rueckmeldung={geprueft ? (stimmt ? "richtig" : "falsch") : hinweis ? "leer" : ""}>
        {hinweis && !geprueft && <p className="meldung fehler klein">{t.waehleAntwort}</p>}
        {geprueft && (
          <>
            <b className={stimmt ? "ba-gut" : "ba-schlecht"}>{stimmt ? t.richtig : `${t.falsch} ${t.richtigeAntwort(buchstabe(f.richtig))}`}</b>
            {f.erklaerung.trim() && (
              <div className="bk-erklaerung">
                <Md text={f.erklaerung} />
              </div>
            )}
          </>
        )}
      </div>
      <div className="reihe" style={{ gap: 10 }}>
        {geprueft ? (
          <button ref={weiterKnopf} type="button" className="knopf klein" onClick={weiter} data-knopf="weiter">
            {nr + 1 < fragen.length ? t.weiter : t.auswertung}
          </button>
        ) : (
          <button type="button" className="knopf klein" onClick={pruefen} data-knopf="pruefen">
            {t.pruefen}
          </button>
        )}
      </div>
      <Lizenzen f={f} materialien={materialien} />
    </section>
  );
}
