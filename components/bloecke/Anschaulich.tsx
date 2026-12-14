"use client";

/**
 * Anschaulich (Paket A1): Grafik-Bausteine einer Lernseite, gezeichnet mit denselben Komponenten wie die Zeichnungen
 * des KI-Tutors (components/zeichnung/Zeichnungen.tsx):
 *   geometrie  Geometrie-Skizze (Schalter mathe_interaktiv) – optional Schritt für Schritt aufbauen („Weiter“)
 *   diagramm   Balken, Kreis, Zeitstrahl, Ablauf, Zahlenstrahl (Schalter faecher_bausteine)
 * Beide können eine Frage haben (Auswahl, Zahl/Wort eingeben oder offene Leitfrage); Antworten gehen wie bei den anderen
 * Übungen an den Ergebnis-Sammler (Fehlerheft, Übungssets, Prüfungsmodus).
 * Ohne Schalter steht der Inhalt als Text da (geometrieText / diagrammText) – nie ein Fehler.
 * Ziehbare Punkte gibt es bewusst nicht: Die Frage bezieht sich auf genau diese Skizze.
 */
import "./anschaulich.css";
import { useId, useMemo, useState } from "react";
import { bildAntwortStimmt, bildFrageArt, bildLoesung, diagrammAusBlock, diagrammText, geometrieAusBlock, geometrieStufen, geometrieText, type BildFrage, type DiagrammBlock, type GeometrieBlock } from "@/lib/bloecke";
import { Diagramm, Geometrie } from "@/components/zeichnung/Zeichnungen";
import Md from "./Md";
import { useMatheInteraktiv } from "./mathe-kontext";
import { useFaecherAn } from "./faecher-kontext";
import { useBeiAbgabe, useUebung } from "./uebung-kontext";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/* ------------------------------ Geometrie ------------------------------ */

export function GeometrieBaustein({ b }: { b: GeometrieBlock }) {
  const an = useMatheInteraktiv();
  if (!an)
    return (
      <section className="bk-uebung mathe-text" data-mathe="text" data-typ="geometrie">
        <Md text={geometrieText(b)} />
      </section>
    );
  return <GeometrieInteraktiv b={b} />;
}

function GeometrieInteraktiv({ b }: { b: GeometrieBlock }) {
  const t = TEXTE[useSprache()].bild;
  const g = useMemo(() => geometrieAusBlock(b), [b]);
  const stufen = geometrieStufen(b);
  const [stufe, setStufe] = useState(0);
  const aktuell = Math.min(stufe, stufen);
  const stufenText = (b.schrittTexte[aktuell] ?? "").trim();
  return (
    <section className="bk-uebung bild-baustein" data-bild="geometrie" data-stufe={aktuell}>
      <header className="bild-kopf">
        <span className="bild-art">{t.geometrie}</span>
        {b.titel && <h3>{b.titel}</h3>}
      </header>
      {b.notiz.trim() && <div className="tz-notiz">{b.notiz}</div>}
      {g.success ? (
        <figure className="bild-flaeche">
          <Geometrie g={g.data} stufe={stufen > 0 ? aktuell : undefined} />
          {!b.massstabsgetreu && <figcaption className="leise klein">{t.skizze}</figcaption>}
        </figure>
      ) : (
        <p className="meldung fehler klein">{t.unfertig(g.error.issues.map((i) => i.message).slice(0, 2).join("; "))}</p>
      )}
      {g.success && stufen > 0 && (
        <div className="bild-aufbau">
          <p className="bild-stufe" aria-live="polite">
            {aktuell > 0 && <b>{aktuell === stufen ? `${t.stufe(aktuell, stufen)} · ${t.fertig}` : t.stufe(aktuell, stufen)}</b>}
            {stufenText && <span>{stufenText}</span>}
          </p>
          <div className="reihe bild-knoepfe">
            {aktuell < stufen && (
              <button type="button" className="knopf klein" onClick={() => setStufe(aktuell + 1)}>
                {t.weiter(aktuell + 1, stufen)}
              </button>
            )}
            {aktuell < stufen - 1 && (
              <button type="button" className="knopf geist klein" onClick={() => setStufe(stufen)}>
                {t.allesZeigen}
              </button>
            )}
            {aktuell > 0 && (
              <button type="button" className="knopf geist klein" onClick={() => setStufe(0)}>
                {t.vonVorn}
              </button>
            )}
          </div>
        </div>
      )}
      <FrageZurGrafik blockId={b.id} typ={b.typ} f={b.frage} />
    </section>
  );
}

/* ------------------------------ Diagramm ------------------------------ */

export function DiagrammBaustein({ b }: { b: DiagrammBlock }) {
  const an = useFaecherAn();
  if (!an)
    return (
      <div className="fb-ersatz" data-ersatz="diagramm">
        <Md text={diagrammText(b)} />
      </div>
    );
  return <DiagrammInteraktiv b={b} />;
}

function DiagrammInteraktiv({ b }: { b: DiagrammBlock }) {
  const t = TEXTE[useSprache()].bild;
  const d = useMemo(() => diagrammAusBlock(b), [b]);
  return (
    <section className="bk-uebung bild-baustein" data-bild="diagramm" data-art={b.art}>
      <header className="bild-kopf">
        <span className="bild-art">{t.diagramm}</span>
        {b.titel && <h3>{b.titel}</h3>}
      </header>
      {b.text.trim() && <Md text={b.text} />}
      {d.success ? (
        <figure className="bild-flaeche">
          <Diagramm d={d.data} werteZeigen={b.werteZeigen} />
          {b.quelle.trim() && (
            <figcaption className="leise klein">
              {t.quelle} {b.quelle}
            </figcaption>
          )}
        </figure>
      ) : (
        <p className="meldung fehler klein">{t.unfertigDiagramm(d.error.issues.map((i) => i.message).slice(0, 2).join("; "))}</p>
      )}
      <FrageZurGrafik blockId={b.id} typ={b.typ} f={b.frage} />
    </section>
  );
}

/* ------------------------------ Frage zur Grafik ------------------------------ */

/**
 * Eine Frage unter der Grafik: Auswahl oder Eingabe (mit Rückmeldung, ans Fehlerheft gemeldet) bzw. eine offene
 * Leitfrage, deren Erklärung man aufdecken kann. Im Prüfungsmodus erst nach der Abgabe ausgewertet.
 */
export function FrageZurGrafik({ blockId, typ, f }: { blockId: string; typ: string; f: BildFrage }) {
  const t = TEXTE[useSprache()].bild;
  const { melden, pruefung, abgegeben } = useUebung();
  const art = bildFrageArt(f);
  const feld = useId();
  const [eingabe, setEingabe] = useState("");
  const [wahl, setWahl] = useState<number | null>(null);
  const [ergebnis, setErgebnis] = useState<boolean | null>(null);
  const [loesungOffen, setLoesungOffen] = useState(false);
  const [leer, setLeer] = useState(false);
  const geprueft = ergebnis !== null;
  const deine = art === "auswahl" ? (wahl === null ? "" : f.auswahl[wahl] ?? "") : eingabe.trim();
  const auswerten = () => {
    if (art !== "auswahl" && art !== "eingabe") return;
    const richtig = art === "auswahl" ? wahl === f.richtig : bildAntwortStimmt(f, eingabe);
    setErgebnis(richtig);
    setLeer(false);
    melden?.({ blockId, nr: 0, typ, frage: f.text, deine, loesung: bildLoesung(f), richtig });
  };
  useBeiAbgabe(auswerten, geprueft);
  if (!art) return null;

  if (art === "offen")
    return (
      <div className="bild-frage" data-frage="offen">
        <b className="bild-frage-titel">{t.denkFrage}</b>
        <Md text={f.text} />
        {f.erklaerung.trim() && (
          <>
            <button type="button" className="knopf geist klein bild-links" aria-expanded={loesungOffen} onClick={() => setLoesungOffen(!loesungOffen)}>
              {loesungOffen ? t.zuklappen : t.aufloesung}
            </button>
            {loesungOffen && (
              <div className="bk-erklaerung">
                <Md text={f.erklaerung} />
              </div>
            )}
          </>
        )}
      </div>
    );

  const zeigen = geprueft && (!pruefung || abgegeben);
  const pruefen = () => {
    if (!deine) {
      setLeer(true);
      return;
    }
    auswerten();
  };
  const nochmal = () => {
    setErgebnis(null);
    setLoesungOffen(false);
    setWahl(null);
    setEingabe("");
  };
  return (
    <div className="bild-frage" data-frage={art} data-ergebnis={zeigen ? (ergebnis ? "richtig" : "falsch") : undefined}>
      <b className="bild-frage-titel" id={`${feld}-titel`}>
        {t.frage}
      </b>
      <Md text={f.text} />
      {art === "auswahl" ? (
        <div className="bk-antworten" role="radiogroup" aria-labelledby={`${feld}-titel`}>
          {f.auswahl.map((a, j) => {
            if (!a.trim()) return null;
            const gewaehlt = wahl === j;
            const zustand = zeigen ? (j === f.richtig && (ergebnis || loesungOffen || pruefung) ? " richtig" : gewaehlt && !ergebnis ? " falsch" : "") : gewaehlt ? " gewaehlt" : "";
            return (
              <button type="button" key={j} role="radio" aria-checked={gewaehlt} className={`bk-antwort${zustand}`} onClick={() => !geprueft && setWahl(j)}>
                <span className="bk-buchstabe">{String.fromCharCode(65 + j)}</span>
                <Md text={a} inline />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="reihe bild-eingabe">
          <label htmlFor={feld} className="sr-only">
            {t.deineAntwort}
          </label>
          <input
            id={feld}
            className="eingabe"
            inputMode="text"
            autoComplete="off"
            value={eingabe}
            placeholder={t.deineAntwort}
            readOnly={geprueft}
            onChange={(e) => setEingabe(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !geprueft && !pruefung) pruefen();
            }}
          />
          {f.einheit.trim() && <span className="bild-einheit">{f.einheit}</span>}
        </div>
      )}
      {!pruefung && !geprueft && (
        <button type="button" className="knopf klein bild-links" onClick={pruefen}>
          {t.pruefen}
        </button>
      )}
      <div aria-live="polite" className="bild-live">
        {leer && <p className="meldung fehler klein">{t.leer}</p>}
        {zeigen && <p className={`meldung ${ergebnis ? "ok" : "fehler"}`}>{ergebnis ? t.richtig : t.falsch}</p>}
        {zeigen && (ergebnis || loesungOffen || pruefung) && (
          <div className="bk-erklaerung">
            {!ergebnis && <b>{t.loesung(bildLoesung(f))}</b>}
            {f.erklaerung.trim() && <Md text={f.erklaerung} />}
          </div>
        )}
      </div>
      {zeigen && !pruefung && (
        <div className="reihe bild-knoepfe">
          {!ergebnis && !loesungOffen && (
            <button type="button" className="knopf geist klein" onClick={() => setLoesungOffen(true)}>
              {t.loesungZeigen}
            </button>
          )}
          <button type="button" className="knopf geist klein" onClick={nochmal}>
            {t.nochmal}
          </button>
        </div>
      )}
    </div>
  );
}
