"use client";
import "./lehrer.css";
import Link from "next/link";
import { useState, useTransition } from "react";
import { stolperErklaerenAktion } from "@/app/unterricht/stolper-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import type { Sprache } from "@/lib/sprache";
import { useWeggeklickt } from "./weg";

/**
 * Ausbau interaktiv · „Hinweis auf Stolperstellen“ (Schalter „stolperstellen“, lib/stolperstellen.ts):
 *   <Stolperstellen> im Kurs: bis zu 3 Aufgaben mit vielen Fehlern (ab 5 Antworten, ohne Namen), je mit „Kurz erklären
 *   lassen“ (KI, app/unterricht/stolper-aktionen.ts) → Erklärung kopieren oder in die Kurs-Mitteilung übernehmen.
 *   <StolperHinweis> auf /unterricht: EIN Satz zur schlimmsten Stelle, wegklickbar.
 */

export type StelleDaten = {
  kursId: number;
  kurs?: string;
  seiteId: number;
  seite: string;
  href: string;
  blockId: string;
  nr: number;
  aufgabe: string;
  antworten: number;
  falsch: number;
  prozent: number;
  meistens: string | null;
  vorschau: string;
};

const zahl = (n: number, s: Sprache) => n.toLocaleString(s === "de" ? "de-AT" : "en-GB");

const TEXTE = {
  de: {
    titel: "Stolperstellen",
    text: "Aufgaben auf den Lernseiten dieses Kurses, die viele beim ersten Versuch falsch hatten – nur Zahlen, ohne Namen, erst ab 5 Antworten.",
    satz: (d: StelleDaten, s: Sprache) =>
      `Aufgabe ${d.aufgabe} auf „${d.seite}“ haben ${zahl(d.prozent, s)} % falsch (${zahl(d.falsch, s)} von ${zahl(d.antworten, s)})${d.meistens ? `, meistens ${d.meistens}` : ""}.`,
    kurz: (d: StelleDaten, s: Sprache) => `${d.kurs ? `${d.kurs}: ` : ""}Aufgabe ${d.aufgabe} auf „${d.seite}“ haben ${zahl(d.prozent, s)} % falsch${d.meistens ? `, meistens ${d.meistens}` : ""}.`,
    erklaeren: "Kurz erklären lassen",
    denkt: "Die KI schreibt …",
    kopieren: "Kopieren",
    kopiert: "Kopiert.",
    mitteilung: "In Mitteilung übernehmen",
    uebernommen: "Steht jetzt oben bei den Mitteilungen – vor dem Schicken noch anpassen.",
    seite: "Seite ansehen",
    weg: "Hinweis ausblenden",
    ansehen: "Ansehen",
    tippVor: "Für die Stunde: ",
    ki: "Von der KI geschrieben – bitte vor dem Verwenden lesen.",
  },
  en: {
    titel: "Stumbling blocks",
    text: "Tasks on this course's pages that many got wrong on the first try – numbers only, no names, from 5 answers.",
    satz: (d: StelleDaten, s: Sprache) =>
      `${zahl(d.prozent, s)} % got task ${d.aufgabe} on “${d.seite}” wrong (${zahl(d.falsch, s)} of ${zahl(d.antworten, s)})${d.meistens ? `, mostly ${d.meistens}` : ""}.`,
    kurz: (d: StelleDaten, s: Sprache) => `${d.kurs ? `${d.kurs}: ` : ""}${zahl(d.prozent, s)} % got task ${d.aufgabe} on “${d.seite}” wrong${d.meistens ? `, mostly ${d.meistens}` : ""}.`,
    erklaeren: "Get a short explanation",
    denkt: "The AI is writing …",
    kopieren: "Copy",
    kopiert: "Copied.",
    mitteilung: "Use as announcement",
    uebernommen: "It's now in the announcement box above – adjust it before sending.",
    seite: "View page",
    weg: "Hide hint",
    ansehen: "View",
    tippVor: "For the lesson: ",
    ki: "Written by AI – please read before using.",
  },
} as const;

const signatur = (d: StelleDaten) => `${d.seiteId}:${d.blockId}:${d.nr}:${d.falsch}`;

function Stelle({ d, kiAn }: { d: StelleDaten; kiAn: boolean }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [erg, setErg] = useState<{ ok: boolean; erklaerung?: string; tipp?: string; text?: string } | null>(null);
  const [info, setInfo] = useState("");
  const uebernehmen = () => {
    const feld = document.querySelector<HTMLTextAreaElement>("#mitteilungen textarea[name=text]");
    if (!feld || !erg?.erklaerung) return;
    feld.value = erg.erklaerung.slice(0, Number(feld.maxLength) > 0 ? feld.maxLength : 1000);
    feld.scrollIntoView({ block: "center" });
    feld.focus();
    setInfo(t.uebernommen);
  };
  return (
    <li className="stolper-stelle" data-stolper={`${d.blockId}:${d.nr}`}>
      <b>{t.satz(d, sprache)}</b>
      <span className="stolper-meter" role="img" aria-label={`${d.prozent} %`}>
        <i style={{ width: `${Math.min(100, d.prozent)}%` }} />
      </span>
      {d.vorschau && <p className="stolper-vorschau">{d.vorschau}</p>}
      <div className="stolper-knoepfe">
        {kiAn && (
          <button
            type="button"
            className="knopf klein"
            disabled={laeuft}
            onClick={() =>
              starten(async () => {
                setInfo("");
                setErg(await stolperErklaerenAktion({ kursId: d.kursId, seiteId: d.seiteId, blockId: d.blockId, nr: d.nr }));
              })
            }
          >
            {laeuft ? t.denkt : t.erklaeren}
          </button>
        )}
        <Link href={d.href} className="knopf geist klein">
          {t.seite}
        </Link>
      </div>
      {erg && !erg.ok && (
        <p className="meldung fehler klein" role="status">
          {m(erg.text)}
        </p>
      )}
      {erg?.ok && erg.erklaerung && (
        <div className="stapel" style={{ gap: 6 }} data-test="stolper-erklaerung">
          <p className="stolper-erklaerung">{erg.erklaerung}</p>
          {erg.tipp && (
            <p className="leise klein" style={{ margin: 0 }}>
              <b>{t.tippVor}</b>
              {erg.tipp}
            </p>
          )}
          <p className="leise klein" style={{ margin: 0 }}>
            {t.ki}
          </p>
          <div className="stolper-knoepfe">
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                void navigator.clipboard?.writeText(erg.erklaerung!).then(
                  () => setInfo(t.kopiert),
                  () => undefined,
                );
              }}
            >
              {t.kopieren}
            </button>
            <button type="button" className="knopf geist klein" onClick={uebernehmen}>
              {t.mitteilung}
            </button>
          </div>
        </div>
      )}
      {info && (
        <p className="meldung ok klein" role="status">
          {info}
        </p>
      )}
    </li>
  );
}

/** Abschnitt im Kurs (nur, wenn es Stolperstellen gibt) */
export default function Stolperstellen({ stellen, kiAn, beta }: { stellen: StelleDaten[]; kiAn: boolean; beta?: React.ReactNode }) {
  const t = TEXTE[useSprache()];
  const [weg, wegklicken] = useWeggeklickt(`stolper:${stellen.map(signatur).join("|")}`);
  if (!stellen.length || weg) return null;
  return (
    <section id="stolperstellen" className="panel einstellung-bereich stolper" aria-labelledby="stolper-titel">
      <header className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <span className="reihe" style={{ gap: 8 }}>
          <h2 id="stolper-titel">{t.titel}</h2>
          {beta}
        </span>
        <button type="button" className="weg-knopf" aria-label={t.weg} title={t.weg} onClick={wegklicken}>
          ×
        </button>
      </header>
      <p className="leise klein">{t.text}</p>
      <ul className="stolper-liste">
        {stellen.map((d) => (
          <Stelle key={`${d.seiteId}:${d.blockId}:${d.nr}`} d={d} kiAn={kiAn} />
        ))}
      </ul>
    </section>
  );
}

/** Ein Satz auf /unterricht (die schlimmste Stelle aller Kurse), wegklickbar */
export function StolperHinweis({ d }: { d: StelleDaten }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const [weg, wegklicken] = useWeggeklickt(`stolper-start:${signatur(d)}`);
  if (weg) return null;
  return (
    <div className="stolper-hinweis" role="note" data-test="stolper-hinweis">
      <p>
        <b>{t.titel}:</b> {t.kurz(d, sprache)}{" "}
        <Link href={`/unterricht/kurs/${d.kursId}#stolperstellen`}>{t.ansehen}</Link>
      </p>
      <button type="button" className="weg-knopf" aria-label={t.weg} title={t.weg} onClick={wegklicken}>
        ×
      </button>
    </div>
  );
}
