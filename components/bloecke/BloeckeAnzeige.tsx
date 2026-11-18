"use client";

import { useState } from "react";
import { KASTEN_NAME, videoLinkLesen, webLinkLesen, type Block } from "@/lib/bloecke";
import Md from "./Md";
import { Erklaeren, Fehlersuche, Lueckentext, Rechnen, Reihenfolge, RichtigFalsch, Vokabeln, Zuordnen } from "./Uebungen";
import { useBeiAbgabe, useUebung } from "./uebung-kontext";

export type MaterialInfo = { id: number; titel: string; dateiname: string; typ: string; art: string; groesse: number };

type Props = { bloecke: Block[]; materialien: Record<number, MaterialInfo> };

/** Zeigt eine Seite aus Bausteinen an (für Schüler und als Vorschau im Editor). */
export default function BloeckeAnzeige({ bloecke, materialien }: Props) {
  if (bloecke.length === 0) return <p className="leise">Diese Seite ist noch leer.</p>;
  return (
    <div className="bk-seite">
      {bloecke.map((b) => (
        <BlockAnzeige key={b.id} b={b} materialien={materialien} />
      ))}
    </div>
  );
}

function BlockAnzeige({ b, materialien }: { b: Block; materialien: Record<number, MaterialInfo> }) {
  switch (b.typ) {
    case "ueberschrift":
      return b.text ? <h2 className="bk-ueberschrift">{b.text}</h2> : null;
    case "text":
      return <Md text={b.md} />;
    case "kasten":
      return (
        <aside className={`bk-kasten bk-${b.art}`}>
          <b className="bk-kasten-titel">
            {KASTEN_NAME[b.art]}
            {b.titel ? `: ${b.titel}` : ""}
          </b>
          <Md text={b.md} />
        </aside>
      );
    case "lernkarten":
      return <Lernkarten titel={b.titel} karten={b.karten.filter((k) => k.vorne.trim() || k.hinten.trim())} />;
    case "quiz":
      return <Quiz blockId={b.id} titel={b.titel} fragen={b.fragen.filter((f) => f.frage.trim() && f.antworten.length >= 2)} />;
    case "lueckentext":
      return <Lueckentext b={b} />;
    case "zuordnen":
      return <Zuordnen b={b} />;
    case "reihenfolge":
      return <Reihenfolge b={b} />;
    case "richtigfalsch":
      return <RichtigFalsch b={b} />;
    case "rechnen":
      return <Rechnen b={b} />;
    case "fehlersuche":
      return <Fehlersuche b={b} />;
    case "erklaeren":
      return <Erklaeren b={b} />;
    case "vokabeln":
      return <Vokabeln b={b} />;
    case "aufgaben":
      return (
        <section className="bk-aufgaben">
          {b.titel && <h3>{b.titel}</h3>}
          <ol>
            {b.aufgaben.map((a, i) => (
              <li key={i}>
                <Md text={a.frage} />
                {a.loesung.trim() && (
                  <details>
                    <summary>Lösung anzeigen</summary>
                    <Md text={a.loesung} />
                  </details>
                )}
              </li>
            ))}
          </ol>
        </section>
      );
    case "bild": {
      const m = materialien[b.materialId];
      if (!m) return null;
      return (
        <figure className="bk-bild">
          {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
          <img src={`/api/material/${m.id}`} alt={b.beschriftung || m.titel} loading="lazy" />
          {b.beschriftung && <figcaption>{b.beschriftung}</figcaption>}
        </figure>
      );
    }
    case "video":
      return <Video b={b} m={b.materialId ? materialien[b.materialId] : undefined} />;
    case "datei": {
      const m = materialien[b.materialId];
      if (!m) return null;
      return (
        <a className="bk-datei" href={`/api/material/${m.id}?download=1`}>
          <span aria-hidden>⤓</span>
          <span>
            <b>{b.titel || m.titel}</b>
            <small>
              {m.dateiname} · {groesseText(m.groesse)}
            </small>
          </span>
        </a>
      );
    }
    case "link": {
      const l = webLinkLesen(b.url);
      if (!l) return null;
      return (
        <a className="bk-datei" href={l.url} target="_blank" rel="noopener noreferrer nofollow">
          <span aria-hidden>↗</span>
          <span>
            <b>{b.titel || l.dienst || l.host}</b>
            <small>
              {b.text ? `${b.text} · ` : ""}
              {l.dienst ? `${l.dienst} · ` : ""}
              {l.host} – öffnet sich in einem neuen Fenster
            </small>
          </span>
        </a>
      );
    }
  }
}

export function groesseText(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function Lernkarten({ titel, karten }: { titel: string; karten: { vorne: string; hinten: string }[] }) {
  const [i, setI] = useState(0);
  const [umgedreht, setUmgedreht] = useState(false);
  if (karten.length === 0) return null;
  const k = karten[Math.min(i, karten.length - 1)];
  const gehe = (n: number) => {
    setI((n + karten.length) % karten.length);
    setUmgedreht(false);
  };
  return (
    <section className="bk-lernkarten">
      <header>
        <h3>{titel || "Lernkarten"}</h3>
        <span className="leise klein">
          Karte {i + 1} von {karten.length}
        </span>
      </header>
      <button type="button" className={`bk-karte${umgedreht ? " hinten" : ""}`} onClick={() => setUmgedreht((u) => !u)} aria-live="polite">
        <span className="bk-karte-seite">{umgedreht ? "Rückseite" : "Vorderseite"} · zum Umdrehen tippen</span>
        <Md text={umgedreht ? k.hinten : k.vorne} />
      </button>
      <div className="reihe" style={{ gap: 8, justifyContent: "center" }}>
        <button type="button" className="knopf geist klein" onClick={() => gehe(i - 1)}>
          ← Zurück
        </button>
        <button type="button" className="knopf klein" onClick={() => gehe(i + 1)}>
          Weiter →
        </button>
      </div>
    </section>
  );
}

type QuizFrage = { frage: string; antworten: string[]; richtig: number; erklaerung: string };

function Quiz({ blockId, titel, fragen }: { blockId: string; titel: string; fragen: QuizFrage[] }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const [wahl, setWahl] = useState<Record<number, number>>({});
  const [geprueft, setGeprueft] = useState(false);
  const auswerten = () => {
    setGeprueft(true);
    fragen.forEach((f, i) =>
      melden?.({ blockId, nr: i, typ: "quiz", frage: f.frage, deine: wahl[i] === undefined ? "" : f.antworten[wahl[i]], loesung: f.antworten[f.richtig] ?? "", richtig: wahl[i] === f.richtig }),
    );
  };
  useBeiAbgabe(auswerten, geprueft);
  if (fragen.length === 0) return null;
  const richtig = fragen.filter((f, i) => wahl[i] === f.richtig).length;
  return (
    <section className="bk-quiz">
      <h3>{titel || "Quiz"}</h3>
      <ol>
        {fragen.map((f, i) => (
          <li key={i}>
            <Md text={f.frage} />
            <div className="bk-antworten" role="radiogroup">
              {f.antworten.map((a, j) => {
                const gewaehlt = wahl[i] === j;
                const zeigen = geprueft && (!pruefung || abgegeben);
                const zustand = zeigen ? (j === f.richtig ? " richtig" : gewaehlt ? " falsch" : "") : gewaehlt ? " gewaehlt" : "";
                return (
                  <button
                    type="button"
                    key={j}
                    role="radio"
                    aria-checked={gewaehlt}
                    className={`bk-antwort${zustand}`}
                    onClick={() => !geprueft && setWahl((w) => ({ ...w, [i]: j }))}
                  >
                    <span className="bk-buchstabe">{String.fromCharCode(65 + j)}</span>
                    <Md text={a} inline />
                  </button>
                );
              })}
            </div>
            {geprueft && f.erklaerung.trim() && (
              <div className="bk-erklaerung">
                <Md text={f.erklaerung} />
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="reihe" style={{ gap: 10 }}>
        {geprueft ? (
          <>
            <b>
              {richtig} von {fragen.length} richtig
            </b>
            {!pruefung && (
              <button
                type="button"
                className="knopf geist klein"
                onClick={() => {
                  setWahl({});
                  setGeprueft(false);
                }}
              >
                Nochmal
              </button>
            )}
          </>
        ) : (
          !pruefung && (
            <button type="button" className="knopf klein" onClick={auswerten} disabled={Object.keys(wahl).length === 0}>
              Auswerten
            </button>
          )
        )}
      </div>
    </section>
  );
}

function Video({ b, m }: { b: Extract<Block, { typ: "video" }>; m?: MaterialInfo }) {
  const [laden, setLaden] = useState(false);
  if (m) {
    return (
      <figure className="bk-video">
        <video controls preload="metadata" src={`/api/material/${m.id}`} />
        {(b.titel || m.titel) && <figcaption>{b.titel || m.titel}</figcaption>}
      </figure>
    );
  }
  const link = videoLinkLesen(b.url);
  if (!link) return null;
  const name = link.anbieter === "youtube" ? "YouTube" : "Vimeo";
  return (
    <figure className="bk-video">
      {laden ? (
        <iframe
          src={link.einbettung + "&autoplay=1"}
          title={b.titel || `Video (${name})`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" className="bk-video-start" onClick={() => setLaden(true)}>
          <span className="bk-play" aria-hidden>
            ▶
          </span>
          <b>{b.titel || "Video abspielen"}</b>
          <small>Wird von {name} geladen. Erst mit dem Klick werden Daten an {name} übertragen.</small>
        </button>
      )}
      {laden && b.titel && <figcaption>{b.titel}</figcaption>}
    </figure>
  );
}
