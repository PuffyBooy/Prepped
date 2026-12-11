"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import BloeckeAnzeige, { type MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import Md from "@/components/bloecke/Md";
import { ansichtMerkenAktion } from "@/app/[fach]/[thema]/[bereich]/ansicht-aktion";
import { abschnitteAus, ANSICHT_NAME, ANSICHTEN, istKurz, stichpunkte, type Abschnitt, type Ansicht, type Verfuegbar } from "@/lib/ansichten";
import { bloeckeFlach, KASTEN_NAME, type Block, type SeitenBlock } from "@/lib/bloecke";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE as BLOCK_TEXTE } from "@/components/bloecke/texte";
import { TEXTE } from "./texte";

type Props = {
  seiteId: number;
  bloecke: SeitenBlock[];
  materialien: Record<number, MaterialInfo>;
  start: Ansicht;
  verfuegbar: Verfuegbar;
  /** Vorschlag der KI (oder aus dem Fach-Typ), für den kleinen Hinweis am Umschalter */
  vorschlag: Ansicht | null;
  /** Wahl am Server merken (nicht beim „Ansehen als“) */
  merken: boolean;
};

/** Symbole wie im Entwurf: Raster (Spickzettel), Blatt (Kapitel), Achse mit Punkten (Zeitstrahl) */
const SYMBOL: Record<Ansicht, ReactNode> = {
  spickzettel: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </>
  ),
  kapitel: <rect x="4" y="2" width="8" height="12" rx="2" />,
  zeitstrahl: (
    <>
      <path d="M5 2v12" />
      <circle cx="5" cy="4" r="1.6" />
      <circle cx="5" cy="11" r="1.6" />
      <path d="M8 4h6M8 11h6" />
    </>
  ),
};

/**
 * Etappe 10 (Schalter lernseiten_ansichten): Umschalter und die drei Ansichten einer Lernseite. Alle zeigen dieselben
 * Bausteine (lib/ansichten.ts). Überschriften der Abschnitte tragen data-abschnitt bzw. sind h2.bk-ueberschrift direkt
 * in .bk-seite – so findet die Prep-Liste (components/seite/SeitenKopf.tsx) sie in jeder Ansicht.
 */
export default function LernAnsichten({ seiteId, bloecke, materialien, start, verfuegbar, vorschlag, merken }: Props) {
  const [ansicht, setAnsicht] = useState<Ansicht>(start);
  const [, starten] = useTransition();
  const abschnitte = useMemo(() => abschnitteAus(bloecke), [bloecke]);
  const t = TEXTE[useSprache()];
  const m = useMeldung();

  // Prep-Liste neu einlesen, wenn die Ansicht wechselt (die Überschriften stehen jetzt woanders)
  useEffect(() => {
    window.dispatchEvent(new Event("prepped:abschnitte"));
  }, [ansicht]);

  function waehlen(a: Ansicht) {
    if (a === ansicht || !verfuegbar[a].an) return;
    setAnsicht(a);
    if (merken) starten(async () => void (await ansichtMerkenAktion(seiteId, a).catch(() => null)));
  }

  return (
    <div className="ansichten" data-ansicht={ansicht}>
      <div className="ansicht-umschalter" role="group" aria-label={t.umschalter}>
        {ANSICHTEN.map((a) => (
          <button
            key={a}
            type="button"
            data-ansicht={a}
            className={a === ansicht ? "an" : undefined}
            aria-pressed={a === ansicht}
            disabled={!verfuegbar[a].an}
            title={verfuegbar[a].an ? (a === vorschlag ? t.vorgeschlagen(t.name[a] ?? ANSICHT_NAME[a]) : (t.name[a] ?? ANSICHT_NAME[a])) : (m(verfuegbar[a].grund) ?? undefined)}
            onClick={() => waehlen(a)}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              {SYMBOL[a]}
            </svg>
            {t.name[a] ?? ANSICHT_NAME[a]}
          </button>
        ))}
      </div>
      {ansicht === "kapitel" && <Kapitel abschnitte={abschnitte} materialien={materialien} />}
      {ansicht === "spickzettel" && <Spickzettel abschnitte={abschnitte} materialien={materialien} />}
      {ansicht === "zeitstrahl" && <Zeitstrahl abschnitte={abschnitte} materialien={materialien} />}
    </div>
  );
}

const ankerId = (i: number) => `kapitel-${i + 1}`;

/** Kapitel: Inhaltsverzeichnis, dann die ganze Seite im Lesefluss */
function Kapitel({ abschnitte, materialien }: { abschnitte: Abschnitt[]; materialien: Record<number, MaterialInfo> }) {
  const mitTitel = abschnitte.map((a, i) => ({ a, i })).filter(({ a }) => a.titel);
  const t = TEXTE[useSprache()];
  return (
    <div className="ansicht-kapitel">
      {mitTitel.length >= 2 && (
        <nav className="kapitel-inhalt" aria-label={t.inhalt}>
          <span className="kapitel-inhalt-kopf">{t.inhalt}</span>
          <ol>
            {mitTitel.map(({ a, i }) => (
              <li key={i}>
                <a href={`#${ankerId(i)}`}>{a.titel}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="bk-seite">
        {abschnitte.map((a, i) =>
          a.kopf === "abschnitt" && a.layout ? (
            <div key={i} id={ankerId(i)} className="kapitel-anker">
              <BloeckeAnzeige bloecke={[a.layout]} materialien={materialien} />
            </div>
          ) : (
            <KapitelTeil key={i} a={a} i={i} materialien={materialien} />
          ),
        )}
      </div>
    </div>
  );
}

function KapitelTeil({ a, i, materialien }: { a: Abschnitt; i: number; materialien: Record<number, MaterialInfo> }) {
  return (
    <>
      {a.titel && (
        <h2 className="bk-ueberschrift" id={ankerId(i)}>
          {a.titel}
        </h2>
      )}
      {a.bloecke.length > 0 && <BloeckeAnzeige bloecke={a.bloecke} materialien={materialien} />}
    </>
  );
}

/** Kurzer Inhalt eines Abschnitts (Text als Stichpunkte, Kästen) – für Spickzettel und Zeitstrahl */
function KurzInhalt({ bloecke, punkte }: { bloecke: Block[]; punkte: boolean }) {
  const kasten = BLOCK_TEXTE[useSprache()].kasten;
  return bloecke.map((b) => {
    if (b.typ === "ueberschrift") return b.text ? <h4 key={b.id}>{b.text}</h4> : null;
    if (b.typ === "kasten")
      return (
        <aside key={b.id} className={`bk-kasten bk-${b.art}`}>
          <b className="bk-kasten-titel">
            {kasten[b.art] ?? KASTEN_NAME[b.art]}
            {b.titel ? `: ${b.titel}` : ""}
          </b>
          <Md text={b.md} />
        </aside>
      );
    if (b.typ !== "text") return null;
    if (!punkte) return <Md key={b.id} text={b.md} />;
    const liste = stichpunkte(b.md);
    return (
      <ul key={b.id} className="spick-punkte">
        {liste.map((p, j) => (
          <li key={j} className={p.art === "block" ? "block" : undefined}>
            <Md text={p.md} inline={p.art === "punkt"} />
          </li>
        ))}
      </ul>
    );
  });
}

/** Übungen, Bilder, Videos, Dateien: in Spickzettel und Zeitstrahl gesammelt unter dem Inhalt (wie gespeichert) */
function UebenUndMaterial({ abschnitte, materialien }: { abschnitte: Abschnitt[]; materialien: Record<number, MaterialInfo> }) {
  const rest = abschnitte.flatMap((a) => bloeckeFlach(a.bloecke).filter((b) => !istKurz(b)));
  const t = TEXTE[useSprache()];
  if (rest.length === 0) return null;
  return (
    <section className="ansicht-ueben" aria-label={t.uebenMaterial}>
      <h3>{t.uebenMaterialTitel}</h3>
      <BloeckeAnzeige bloecke={rest} materialien={materialien} />
    </section>
  );
}

/** Titel eines Abschnitts in Spickzettel/Zeitstrahl: zählt für die Prep-Liste nur, wenn er aus einem Überschrift-Block kommt (wie früher) */
function AbschnittTitel({ a, text }: { a: Abschnitt; text: string }) {
  return a.kopf === "ueberschrift" ? <h3 data-abschnitt="">{text}</h3> : <h3>{text}</h3>;
}

/** Spickzettel: ein Kärtchen pro Abschnitt im dichten Raster */
function Spickzettel({ abschnitte, materialien }: { abschnitte: Abschnitt[]; materialien: Record<number, MaterialInfo> }) {
  return (
    <div className="ansicht-spick">
      <div className="spick-raster">
        {abschnitte.map((a, i) => {
          const kurz = bloeckeFlach(a.bloecke).filter(istKurz);
          if (!a.titel && kurz.length === 0) return null;
          return (
            <article key={i} className={`spick-karte${a.titel ? "" : " ohne-titel"}`}>
              {a.titel && <AbschnittTitel a={a} text={a.titel} />}
              <KurzInhalt bloecke={kurz} punkte />
            </article>
          );
        })}
      </div>
      <UebenUndMaterial abschnitte={abschnitte} materialien={materialien} />
    </div>
  );
}

/** Zeitstrahl: was vor dem ersten Datum steht (Ursachen) oben, Ereignisse auf der Achse, der Rest (Folgen) unten */
function Zeitstrahl({ abschnitte, materialien }: { abschnitte: Abschnitt[]; materialien: Record<number, MaterialInfo> }) {
  const erstes = abschnitte.findIndex((a) => a.datum);
  const letztes = abschnitte.length - 1 - [...abschnitte].reverse().findIndex((a) => a.datum);
  const rahmen = (a: Abschnitt, i: number) => {
    const kurz = bloeckeFlach(a.bloecke).filter(istKurz);
    if (!a.titel && kurz.length === 0) return null;
    return (
      <section key={i} className="zs-rahmen">
        {a.titel && <AbschnittTitel a={a} text={a.titel} />}
        <KurzInhalt bloecke={kurz} punkte={false} />
      </section>
    );
  };
  return (
    <div className="ansicht-zeitstrahl">
      {abschnitte.slice(0, erstes).map((a, i) => rahmen(a, i))}
      <ol className="zs-achse">
        {abschnitte.slice(erstes, letztes + 1).map((a, j) => {
          const kurz = bloeckeFlach(a.bloecke).filter(istKurz);
          return (
            <li key={j} className={`zs-ereignis${a.datum ? "" : " ohne-datum"}`}>
              <span className="zs-datum">{a.datum ?? ""}</span>
              <span className="zs-knoten" aria-hidden />
              <div className="zs-text">
                {a.titel && <AbschnittTitel a={a} text={a.datum ? a.kurzTitel : a.titel} />}
                <KurzInhalt bloecke={kurz} punkte={false} />
              </div>
            </li>
          );
        })}
      </ol>
      {abschnitte.slice(letztes + 1).map((a, i) => rahmen(a, letztes + 1 + i))}
      <UebenUndMaterial abschnitte={abschnitte} materialien={materialien} />
    </div>
  );
}
