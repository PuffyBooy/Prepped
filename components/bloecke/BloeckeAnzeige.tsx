"use client";

import { useRef, useState } from "react";
import { zeitText } from "@/lib/zeitmarken";
import { istLayout, KASTEN_NAME, videoLinkLesen, webLinkLesen, type Block, type LayoutBlock, type SeitenBlock } from "@/lib/bloecke";
import { LayoutAbschnitt, LayoutAufklappen, LayoutRaster, LayoutSpalten, LayoutTabs } from "./Layouts";
import Md from "./Md";
import { Erklaeren, Fehlersuche, Lueckentext, Rechnen, Reihenfolge, RichtigFalsch, Vokabeln, Zuordnen } from "./Uebungen";
import { Aufgaben, Funktion, Schreiben } from "./Lernhilfen";
import MatheBaustein from "./Mathe";
import { useBeiAbgabe, useEntwurf, useUebung } from "./uebung-kontext";
import FaecherBaustein from "./FaecherBausteine";
import { DiagrammBaustein, GeometrieBaustein } from "./Anschaulich";
import { SimulationBaustein } from "./Simulation";
import { PhysikBaustein } from "./Physik";
import { MolekuelBaustein } from "./Molekuel";
import { ReaktionBaustein } from "./Reaktionsgleichung";
import { CodeMitSchalter } from "./CodeFeld";
import { SqlMitSchalter } from "./SqlFeld";
import { ErMitSchalter } from "./ErDiagramm";
import { KarteBaustein } from "./Karte";
import { BegriffsnetzBaustein } from "./Begriffsnetz";
import { BildAntippenBaustein } from "./BildAntippen";
import { BilderQuizBaustein } from "./BilderQuiz";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { funktionGenutzt, nutzungEreignis } from "@/lib/browser/nutzung";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { MitErklaerAnders, Vorhersage } from "./LernenInteraktiv";
import WebbildZeile, { type WebbildInfo } from "./WebbildZeile";
import { NaechsterSchritt, useNaechsterSchrittDaten } from "@/components/ueben/NaechsterSchritt";
import { vorschlagWaehlen } from "@/lib/naechster-schritt";

/** url: nur bei Links (YouTube/Vimeo für Video-Stellen); webbild: Lizenz-Schnappschuss bei Bildern aus freien Quellen */
export type MaterialInfo = { id: number; titel: string; dateiname: string; typ: string; art: string; groesse: number; url?: string; webbild?: WebbildInfo };

type Props = { bloecke: SeitenBlock[]; materialien: Record<number, MaterialInfo> };

/** Zeigt eine Seite aus Bausteinen an (für Schüler und als Vorschau im Editor), auch mit Layout-Blöcken. */
export default function BloeckeAnzeige({ bloecke, materialien }: Props) {
  const t = TEXTE[useSprache()].anzeige;
  if (bloecke.length === 0) return <p className="leise">{t.leer}</p>;
  return (
    <div className="bk-seite">
      <Liste bloecke={bloecke} materialien={materialien} />
    </div>
  );
}

function Liste({ bloecke, materialien }: Props) {
  // Schalter lernen_interaktiv: „Erklär's mir anders“ unter passenden Bausteinen (nur auf der Lernseite, LernenInteraktiv.tsx)
  return bloecke.map((b) =>
    istLayout(b) ? (
      <LayoutAnzeige key={b.id} b={b} materialien={materialien} />
    ) : (
      <MitErklaerAnders key={b.id} b={b}>
        <BlockAnzeige b={b} materialien={materialien} />
      </MitErklaerAnders>
    ),
  );
}

/** Kinder eines Layout-Blocks: untereinander wie die Seite selbst */
function Stapel({ bloecke, materialien }: Props) {
  return (
    <div className="bk-stapel">
      <Liste bloecke={bloecke} materialien={materialien} />
    </div>
  );
}

function LayoutAnzeige({ b, materialien }: { b: LayoutBlock; materialien: Record<number, MaterialInfo> }) {
  switch (b.typ) {
    case "abschnitt":
      return (
        <LayoutAbschnitt titel={b.titel}>
          <Stapel bloecke={b.bloecke} materialien={materialien} />
        </LayoutAbschnitt>
      );
    case "spalten":
      return <LayoutSpalten spalten={b.spalten.map((s, i) => <Stapel key={i} bloecke={s.bloecke} materialien={materialien} />)} />;
    case "raster":
      return <LayoutRaster karten={b.karten.map((k) => ({ titel: k.titel, inhalt: <Stapel bloecke={k.bloecke} materialien={materialien} /> }))} />;
    case "tabs":
      return <LayoutTabs tabs={b.tabs.map((t) => ({ titel: t.titel, inhalt: <Stapel bloecke={t.bloecke} materialien={materialien} /> }))} />;
    case "aufklappen":
      return (
        <LayoutAufklappen titel={b.titel} offen={b.offen}>
          <Stapel bloecke={b.bloecke} materialien={materialien} />
        </LayoutAufklappen>
      );
    case "vorhersage":
      return (
        <Vorhersage b={b}>
          <Stapel bloecke={b.bloecke} materialien={materialien} />
        </Vorhersage>
      );
  }
}

/** Ein einzelner Inhalts-Block (auch für den Baukasten, lib/baukasten/puck-config.tsx) */
export function BlockAnzeige({ b, materialien }: { b: Block; materialien: Record<number, MaterialInfo> }) {
  const texte = TEXTE[useSprache()];
  switch (b.typ) {
    case "ueberschrift":
      return b.text ? <h2 className="bk-ueberschrift">{b.text}</h2> : null;
    case "text":
      return <Md text={b.md} />;
    case "kasten":
      return (
        <aside className={`bk-kasten bk-${b.art}`}>
          <b className="bk-kasten-titel">
            {texte.kasten[b.art] ?? KASTEN_NAME[b.art]}
            {b.titel ? `: ${b.titel}` : ""}
          </b>
          <Md text={b.md} />
        </aside>
      );
    case "lernkarten":
      return <Lernkarten blockId={b.id} titel={b.titel} karten={b.karten.filter((k) => k.vorne.trim() || k.hinten.trim())} />;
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
      return <Aufgaben b={b} />;
    case "schreiben":
      return <Schreiben b={b} />;
    case "funktion":
      return <Funktion b={b} />;
    // Etappe 12 (Schalter mathe_interaktiv, sonst als Text)
    case "rechenweg":
    case "variante":
    case "graph":
    case "waage":
      return <MatheBaustein b={b} />;
    // Etappe 13: Fach-Bausteine (ohne Schalter faecher_bausteine als Text)
    case "kette":
    case "person":
    case "vergleich":
    case "zeitquiz":
    case "memo":
    case "quelle":
    case "beschriftung":
    case "kreislauf":
      return <FaecherBaustein b={b} />;
    // Anschaulich (Paket A1): Geometrie (Schalter mathe_interaktiv) und Diagramm (Schalter faecher_bausteine), sonst als Text
    case "geometrie":
      return <GeometrieBaustein b={b} />;
    case "diagramm":
      return <DiagrammBaustein b={b} />;
    // Schalter simulationen (sonst als Text)
    case "simulation":
      return <SimulationBaustein b={b} />;
    // Paket C Physik: Schalter bewegung, kraefte, welle (sonst als Text)
    case "bewegung":
    case "kraefte":
    case "welle":
      return <PhysikBaustein b={b} />;
    // Schalter molekuel / reaktionsgleichung (sonst als Text)
    case "molekuel":
      return <MolekuelBaustein b={b} />;
    case "reaktionsgleichung":
      return <ReaktionBaustein b={b} />;
    // Schalter code_feld (sonst als Text)
    case "code":
      return <CodeMitSchalter b={b} />;
    // Schalter sql_uebung (sonst als Text)
    case "sql":
      return <SqlMitSchalter b={b} />;
    // Schalter er_diagramm (sonst als Text)
    case "er":
      return <ErMitSchalter b={b} />;
    // Schalter karte bzw. begriffsnetz (sonst als Text)
    case "karte":
      return <KarteBaustein b={b} />;
    case "begriffsnetz":
      return <BegriffsnetzBaustein b={b} />;
    // Schalter bild_antippen / bilder_quiz (sonst Bild + Liste bzw. Fragen mit Lösung)
    case "bild_antippen":
      return <BildAntippenBaustein b={b} materialien={materialien} />;
    case "bilder_quiz":
      return <BilderQuizBaustein b={b} materialien={materialien} />;
    case "bild": {
      const m = materialien[b.materialId];
      if (!m) return null;
      return (
        <figure className="bk-bild">
          {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
          <img src={`/api/material/${m.id}`} alt={b.beschriftung || m.titel} loading="lazy" />
          {b.beschriftung && <figcaption>{b.beschriftung}</figcaption>}
          {m.webbild && <WebbildZeile materialId={m.id} w={m.webbild} />}
        </figure>
      );
    }
    case "video":
      return <Video b={b} m={b.materialId ? materialien[b.materialId] : undefined} />;
    case "video-stelle":
      return <VideoStelle b={b} m={materialien[b.materialId]} />;
    case "datei": {
      const m = materialien[b.materialId];
      if (!m) return null;
      if (b.anzeigen && m.typ === "application/pdf") return <PdfAnzeige m={m} titel={b.titel || m.titel} />;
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
              {l.host} – {texte.anzeige.neuesFenster}
            </small>
          </span>
        </a>
      );
    }
  }
}

/**
 * PDF unverändert auf der Seite: der PDF-Betrachter des Browsers in einem Rahmen (blättern, zoomen, suchen).
 * Handys zeigen PDFs in einem Rahmen oft gar nicht oder nur die erste Seite – dort gibt es stattdessen „PDF öffnen“
 * (öffnet den eigenen Betrachter des Handys). Herunterladen geht immer.
 */
function PdfAnzeige({ m, titel }: { m: MaterialInfo; titel: string }) {
  const t = TEXTE[useSprache()].anzeige;
  const src = `/api/material/${m.id}`;
  return (
    <figure className="bk-pdf">
      <figcaption className="bk-pdf-kopf">
        <span>
          <b>📄 {titel}</b>
          <small>
            {m.dateiname} · {groesseText(m.groesse)}
          </small>
        </span>
        <span className="bk-pdf-knoepfe">
          <a className="knopf geist klein" href={src} target="_blank" rel="noopener">
            {t.pdfOeffnen}
          </a>
          <a className="knopf geist klein" href={`${src}?download=1`}>
            {t.herunterladen}
          </a>
        </span>
      </figcaption>
      <iframe className="bk-pdf-rahmen" src={`${src}#view=FitH`} title={titel} loading="lazy" />
    </figure>
  );
}

export function groesseText(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function Lernkarten({ blockId, titel, karten }: { blockId: string; titel: string; karten: { vorne: string; hinten: string }[] }) {
  const [i, setI] = useState(0);
  const [umgedreht, setUmgedreht] = useState(false);
  const rundeGemeldet = useRef(false);
  const erfolgGemeldet = useRef(false);
  const { pruefung, abgegeben } = useUebung();
  const t = TEXTE[useSprache()].anzeige;
  if (karten.length === 0) return null;
  const k = karten[Math.min(i, karten.length - 1)];
  const gehe = (n: number) => {
    // Nutzungsmessung: mit der ersten Karte angefangen; über die letzte hinaus = Runde geschafft (je Block einmal)
    funktionGenutzt("karteikarten");
    if (n === karten.length && !erfolgGemeldet.current) {
      erfolgGemeldet.current = true;
      nutzungEreignis("lern_erfolg", { art: "karteikarten" });
    }
    // Aktives Feedback (lib/umfragen.ts): mit „Weiter“ über die letzte Karte hinaus = Runde fertig, einmal vielleicht fragen (nie mitten in einer Prüfung)
    if (n === karten.length && karten.length >= 3 && !rundeGemeldet.current && !(pruefung && !abgegeben)) {
      rundeGemeldet.current = true;
      umfrageAnfragen("lernkarten", { bezug: `block:${blockId}`, verzoegerung: 600 });
    }
    setI((n + karten.length) % karten.length);
    setUmgedreht(false);
  };
  return (
    <section className="bk-lernkarten">
      <header>
        <h3>{titel || t.lernkarten}</h3>
        <span className="leise klein">
          {t.karteVon(i + 1, karten.length)}
        </span>
      </header>
      <button
        type="button"
        className={`bk-karte${umgedreht ? " hinten" : ""}`}
        onClick={() => {
          funktionGenutzt("karteikarten");
          setUmgedreht((u) => !u);
        }}
        aria-live="polite"
      >
        <span className="bk-karte-seite">{umgedreht ? t.rueckseite : t.vorderseite} · {t.umdrehen}</span>
        <Md text={umgedreht ? k.hinten : k.vorne} />
      </button>
      <div className="reihe" style={{ gap: 8, justifyContent: "center" }}>
        <button type="button" className="knopf geist klein" onClick={() => gehe(i - 1)}>
          {t.zurueck}
        </button>
        <button type="button" className="knopf klein" onClick={() => gehe(i + 1)}>
          {t.weiter}
        </button>
      </div>
    </section>
  );
}

type QuizFrage = { frage: string; antworten: string[]; richtig: number; erklaerung: string };

function Quiz({ blockId, titel, fragen }: { blockId: string; titel: string; fragen: QuizFrage[] }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const t = TEXTE[useSprache()].anzeige;
  const [wahl, setWahl] = useEntwurf<Record<number, number>>(blockId, {});
  const [geprueft, setGeprueft] = useState(false);
  // Schalter naechster_schritt: nur auf der Lernseite (NaechsterSchrittRahmen), nie im Prüfungsmodus
  const schritt = useNaechsterSchrittDaten();
  const auswerten = () => {
    setGeprueft(true);
    fragen.forEach((f, i) =>
      melden?.({ blockId, nr: i, typ: "quiz", frage: f.frage, deine: wahl[i] === undefined ? "" : f.antworten[wahl[i]], loesung: f.antworten[f.richtig] ?? "", richtig: wahl[i] === f.richtig }),
    );
  };
  useBeiAbgabe(auswerten, geprueft);
  if (fragen.length === 0) return null;
  const richtig = fragen.filter((f, i) => wahl[i] === f.richtig).length;
  const nochmal = () => {
    setWahl({});
    setGeprueft(false);
  };
  return (
    <section className="bk-quiz">
      <h3>{titel || t.quiz}</h3>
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
              {t.richtigVon(richtig, fragen.length)}
            </b>
            {!pruefung && (
              <button
                type="button"
                className="knopf geist klein"
                onClick={nochmal}
              >
                {t.nochmal}
              </button>
            )}
          </>
        ) : (
          !pruefung && (
            <button type="button" className="knopf klein" onClick={auswerten} disabled={Object.keys(wahl).length === 0}>
              {t.auswerten}
            </button>
          )
        )}
      </div>
      {geprueft && !pruefung && schritt && (
        <NaechsterSchritt vorschlag={vorschlagWaehlen({ richtig, gesamt: fragen.length, ziel: schritt.ziel, fehlerHref: schritt.fehlerHref, training: schritt.training, nochmal: true })} nochmal={nochmal} />
      )}
    </section>
  );
}

function Video({ b, m }: { b: Extract<Block, { typ: "video" }>; m?: MaterialInfo }) {
  const [laden, setLaden] = useState(false);
  const t = TEXTE[useSprache()].anzeige;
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
          title={b.titel || t.video(name)}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" className="bk-video-start" onClick={() => setLaden(true)}>
          <span className="bk-play" aria-hidden>
            ▶
          </span>
          <b>{b.titel || t.videoAbspielen}</b>
          <small>{t.videoGeladen(name)}</small>
        </button>
      )}
      {laden && b.titel && <figcaption>{b.titel}</figcaption>}
    </figure>
  );
}

/** Adresse zum Einbetten eines Videos ab einer Sekunde – hochgeladen (eigene API) oder YouTube/Vimeo-Link */
export function videoStelleQuelle(m: MaterialInfo, start: number): { art: "datei" | "einbettung"; src: string; anbieter?: string } | null {
  if (m.art === "video") return { art: "datei", src: `/api/material/${m.id}#t=${start}` };
  const link = m.url ? videoLinkLesen(m.url) : null;
  if (!link) return null;
  if (link.anbieter === "youtube") return { art: "einbettung", src: `${link.einbettung}&start=${start}&autoplay=1`, anbieter: "YouTube" };
  return { art: "einbettung", src: `${link.einbettung}&autoplay=1#t=${start}s`, anbieter: "Vimeo" };
}

/** Verweis auf eine Stelle im Video: ein Klick spielt es eingebettet genau ab dort */
function VideoStelle({ b, m }: { b: Extract<Block, { typ: "video-stelle" }>; m?: MaterialInfo }) {
  const [offen, setOffen] = useState(false);
  const t = TEXTE[useSprache()].anzeige;
  if (!m) return null;
  const quelle = videoStelleQuelle(m, b.start);
  if (!quelle) return null;
  return (
    <div className="bk-video-stelle">
      <button type="button" className="bk-video-stelle-knopf" aria-expanded={offen} onClick={() => setOffen(!offen)}>
        <span aria-hidden>📺</span>
        <span>
          <b>
            {t.imVideo(m.titel, zeitText(b.start))}
          </b>
          {b.titel && <small>{b.titel}</small>}
          {quelle.anbieter && !offen && <small className="leise">{t.videoGeladenKurz(quelle.anbieter)}</small>}
        </span>
        <span className="bk-video-stelle-pfeil" aria-hidden>
          {offen ? "▴" : "▶"}
        </span>
      </button>
      {offen &&
        (quelle.art === "datei" ? (
          <video
            controls
            autoPlay
            preload="metadata"
            src={quelle.src}
            data-start={b.start}
            onLoadedMetadata={(e) => {
              // Sicherheitsnetz, falls der Browser „#t=“ nicht beachtet
              if (Math.abs(e.currentTarget.currentTime - b.start) > 1) e.currentTarget.currentTime = b.start;
            }}
          />
        ) : (
          <iframe src={quelle.src} title={t.videoAb(m.titel, zeitText(b.start))} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ))}
    </div>
  );
}
