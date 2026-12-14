"use client";

/**
 * Bild mit Antippstellen (Schalter bild_antippen): ein echtes Bild aus dem Material (Upload oder freies Bild mit
 * Lizenzzeile und „Bild melden“) mit Punkten bzw. Bereichen in Prozent-Koordinaten – passt bei jeder Größe.
 *   Erkunden  Punkt (oder Eintrag der Liste) antippen → Titel und Erklärung
 *   Üben      „Tipp auf den Zellkern“: Treffer im Bereich (in echten Pixeln, mind. Fingerbreite), nach zwei Fehlern
 *             wird die Stelle gezeigt; ODER Begriffe den Nummern zuordnen (antippen oder ziehen)
 * Tastatur: alle Punkte sind Knöpfe (beim Antipp-Üben unsichtbar, bis sie den Fokus haben oder „Stellen zeigen“ an ist).
 * Ohne Schalter (useBilderAn) bzw. ohne Rahmen: Bild + nummerierte Liste (BildAntippenErsatz). Ohne KI, auch unter 14.
 */
import "./bilder.css";
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { antippenUebbar, antippStellen, antippTreffer, antwortNormal, gemischt, hatPosition, type AntippStelle, type BildAntippenBlock } from "@/lib/bloecke";
import { useSprache } from "@/components/SprachKontext";
import type { MaterialInfo } from "./BloeckeAnzeige";
import Md from "./Md";
import WebbildZeile from "./WebbildZeile";
import { useBilderAn } from "./bilder-kontext";
import { BILDER_TEXTE } from "./bilder-texte";

type Gesetzt = AntippStelle & { x: number; y: number };

export function BildAntippenBaustein({ b, materialien }: { b: BildAntippenBlock; materialien: Record<number, MaterialInfo> }) {
  const { antippen } = useBilderAn();
  const m = b.materialId ? materialien[b.materialId] : undefined;
  if (!antippen) return <BildAntippenErsatz b={b} m={m} />;
  return <BildAntippen b={b} m={m} />;
}

/** Ohne Schalter: das Bild und darunter die nummerierte Liste (nichts geht verloren) */
export function BildAntippenErsatz({ b, m }: { b: BildAntippenBlock; m?: MaterialInfo }) {
  const stellen = antippStellen(b);
  return (
    <section className="fb-ersatz ba-ersatz" data-ersatz="bild_antippen">
      {b.titel.trim() && <b>{b.titel}</b>}
      {b.text.trim() && <Md text={b.text} />}
      {m && (
        <figure className="bk-bild">
          {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
          <img src={`/api/material/${m.id}`} alt={b.alt || m.titel} loading="lazy" />
          {m.webbild && <WebbildZeile materialId={m.id} w={m.webbild} />}
        </figure>
      )}
      <ol>
        {stellen.map((s, i) => (
          <li key={i}>
            <b>{s.titel}</b>
            {s.text.trim() ? <> – {s.text}</> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function BildAntippen({ b, m }: { b: BildAntippenBlock; m?: MaterialInfo }) {
  const t = BILDER_TEXTE[useSprache()];
  const stellen = antippStellen(b);
  const uebbar = antippenUebbar(b) && Boolean(m);
  const nurUeben = b.modus === "ueben" && uebbar;
  const [modus, setModus] = useState<"erkunden" | "ueben">(nurUeben ? "ueben" : "erkunden");
  const wahl = b.modus === "beides" && uebbar;
  const tabId = useId();
  if (!stellen.length && !m) return null;
  const gesetzt = stellen.filter(hatPosition) as Gesetzt[];
  return (
    <section className="ba-baustein bk-uebung" data-bild-antippen={b.id} data-modus={modus}>
      <div className="ba-kopf">
        <h3>{b.titel || t.antippen}</h3>
        {wahl && (
          <div className="ba-modi" role="tablist" aria-label={t.modusWahl}>
            {(["erkunden", "ueben"] as const).map((x) => (
              <button
                key={x}
                type="button"
                role="tab"
                id={`${tabId}-${x}`}
                aria-selected={modus === x}
                aria-controls={`${tabId}-inhalt`}
                className={`knopf klein${modus === x ? "" : " geist"}`}
                data-modus-knopf={x}
                onClick={() => setModus(x)}
              >
                {x === "erkunden" ? t.erkunden : t.ueben}
              </button>
            ))}
          </div>
        )}
      </div>
      {b.text.trim() && <Md text={b.text} />}
      <div id={`${tabId}-inhalt`} role={wahl ? "tabpanel" : undefined} aria-labelledby={wahl ? `${tabId}-${modus}` : undefined}>
        {modus === "erkunden" || !m ? (
          <Erkunden stellen={stellen} m={m} alt={b.alt} />
        ) : b.uebung === "zuordnen" ? (
          <UebenZuordnen key="zuordnen" id={b.id} stellen={gesetzt} m={m} alt={b.alt} />
        ) : (
          <UebenAntippen key="antippen" id={b.id} stellen={gesetzt} m={m} alt={b.alt} />
        )}
      </div>
    </section>
  );
}

/** Das Bild mit einer Ebene darüber (Punkte in %); onTipp bekommt die Stelle in % und die angezeigte Größe in px */
function BildFlaeche({ m, alt, children, onTipp, beschriftung }: { m: MaterialInfo; alt: string; children?: ReactNode; onTipp?: (x: number, y: number, breite: number, hoehe: number) => void; beschriftung?: string }) {
  const bild = useRef<HTMLImageElement>(null);
  return (
    <figure className="ba-figur">
      <div
        className={`ba-flaeche${onTipp ? " ba-tippbar" : ""}`}
        onClick={
          onTipp
            ? (e) => {
                const r = bild.current?.getBoundingClientRect();
                if (!r || !r.width || !r.height) return;
                onTipp(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100, r.width, r.height);
              }
            : undefined
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
        <img ref={bild} src={`/api/material/${m.id}`} alt={beschriftung ?? (alt || m.titel)} draggable={false} />
        {children}
      </div>
      {m.webbild && <WebbildZeile materialId={m.id} w={m.webbild} />}
    </figure>
  );
}

const lage = (s: Gesetzt) => ({ left: `${s.x}%`, top: `${s.y}%` });

/* ------------------------------ Erkunden ------------------------------ */

function Erkunden({ stellen, m, alt }: { stellen: AntippStelle[]; m?: MaterialInfo; alt: string }) {
  const t = BILDER_TEXTE[useSprache()];
  const [aktiv, setAktiv] = useState<number | null>(null);
  const [gesehen, setGesehen] = useState<Set<number>>(() => new Set());
  const infoId = useId();
  const waehle = (i: number) => {
    setAktiv((a) => (a === i ? null : i));
    setGesehen((g) => new Set(g).add(i));
  };
  const ohne = stellen.some((s) => !hatPosition(s));
  const s = aktiv === null ? null : stellen[aktiv];
  return (
    <div className="ba-erkunden">
      {m ? (
        <BildFlaeche m={m} alt={alt}>
          {stellen.map((x, i) =>
            hatPosition(x) ? (
              <button
                key={i}
                type="button"
                className={`ba-punkt${aktiv === i ? " aktiv" : ""}${gesehen.has(i) ? " gesehen" : ""}`}
                style={lage(x)}
                aria-label={t.stelleKnopf(i + 1, x.titel)}
                aria-pressed={aktiv === i}
                aria-controls={infoId}
                data-stelle={i}
                onClick={() => waehle(i)}
              >
                {i + 1}
              </button>
            ) : null,
          )}
        </BildFlaeche>
      ) : (
        <p className="leise klein">{t.keinBild}</p>
      )}
      <div id={infoId} className="ba-info" aria-live="polite" data-info={aktiv ?? ""}>
        {s ? (
          <>
            <b>
              <span className="fb-nr" aria-hidden>
                {(aktiv ?? 0) + 1}
              </span>{" "}
              {s.titel}
            </b>
            {s.text.trim() && <Md text={s.text} />}
          </>
        ) : (
          <span className="leise">{t.erkundenHinweis}</span>
        )}
      </div>
      <p className="leise klein ba-stand" role="status">
        {t.gesehen(gesehen.size, stellen.length)}
      </p>
      <details className="ba-alle" open={!m || ohne}>
        <summary>{t.alleStellen}</summary>
        {ohne && m && <p className="leise klein">{t.ohnePosition}</p>}
        <ol className="ba-liste">
          {stellen.map((x, i) => (
            <li key={i}>
              <button type="button" className={`ba-listen-knopf${aktiv === i ? " aktiv" : ""}`} aria-pressed={aktiv === i} aria-controls={infoId} onClick={() => waehle(i)} data-liste={i}>
                <span className="fb-nr" aria-hidden>
                  {i + 1}
                </span>
                {x.titel}
              </button>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

/* ------------------------------ Üben: antippen ------------------------------ */

function UebenAntippen({ id, stellen, m, alt }: { id: string; stellen: Gesetzt[]; m: MaterialInfo; alt: string }) {
  const t = BILDER_TEXTE[useSprache()];
  const [runde, setRunde] = useState(0);
  const reihe = useMemo(() => gemischt(stellen.map((_, i) => i), `${id}:${runde}`), [stellen, id, runde]);
  const [nr, setNr] = useState(0);
  const [fehler, setFehler] = useState(0);
  const [zustand, setZustand] = useState<"offen" | "treffer" | "aufgeloest">("offen");
  const [tipp, setTipp] = useState<{ x: number; y: number } | null>(null);
  const [erste, setErste] = useState(0);
  const [hilfe, setHilfe] = useState(false);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const fertig = nr >= reihe.length;
  const ziel = fertig ? -1 : reihe[nr];
  useEffect(() => {
    if (zustand !== "offen") weiterKnopf.current?.focus({ preventScroll: true });
  }, [zustand]);

  const antippen = (x: number, y: number, breite: number, hoehe: number) => {
    if (zustand !== "offen" || fertig) return;
    const getroffen = antippTreffer(stellen, x, y, breite, hoehe);
    if (getroffen === ziel) {
      setZustand("treffer");
      setTipp(null);
      if (fehler === 0) setErste((n) => n + 1);
      return;
    }
    setTipp({ x, y });
    setFehler((f) => f + 1);
    if (fehler >= 1) setZustand("aufgeloest");
  };
  const weiter = () => {
    setNr((n) => n + 1);
    setFehler(0);
    setZustand("offen");
    setTipp(null);
  };
  const nochmal = () => {
    setRunde((r) => r + 1);
    setNr(0);
    setFehler(0);
    setErste(0);
    setZustand("offen");
    setTipp(null);
  };

  if (fertig)
    return (
      <div className="ba-ergebnis stapel" data-ergebnis={`${erste}/${reihe.length}`}>
        <BildFlaeche m={m} alt={alt}>
          {stellen.map((s, i) => (
            <span key={i} className="ba-punkt gesehen" style={lage(s)} aria-hidden>
              {i + 1}
            </span>
          ))}
        </BildFlaeche>
        <b className="fb-ergebnis" role="status">
          {t.ergebnis}: {t.ersterVersuch(erste, reihe.length)}
        </b>
        <div>
          <button type="button" className="knopf geist klein" onClick={nochmal} data-knopf="nochmal">
            {t.nochmal}
          </button>
        </div>
      </div>
    );

  const s = stellen[ziel];
  const gezeigt = zustand !== "offen";
  return (
    <div className="ba-ueben" data-aufgabe={nr} data-zustand={zustand}>
      <div className="ba-aufgabe">
        <span className="leise klein">{t.aufgabe(nr + 1, reihe.length)}</span>
        <p className="ba-auftrag" aria-live="polite">
          {t.tippAuf} <b data-ziel>{s.titel}</b>
        </p>
      </div>
      <BildFlaeche m={m} alt={alt} onTipp={antippen} beschriftung={t.bildFlaeche(alt || m.titel)}>
        {stellen.map((x, i) => {
          const zeigen = gezeigt && i === ziel;
          return (
            <button
              key={i}
              type="button"
              className={`ba-punkt${hilfe || zeigen ? "" : " ba-versteckt"}${zeigen ? (zustand === "treffer" ? " richtig" : " zeigen") : ""}`}
              style={lage(x)}
              aria-label={t.stelle(i + 1)}
              data-stelle={i}
              tabIndex={gezeigt ? -1 : 0}
              onClick={(e) => {
                e.stopPropagation();
                const r = (e.currentTarget.parentElement?.querySelector("img") as HTMLImageElement | null)?.getBoundingClientRect();
                antippen(x.x, x.y, r?.width || 100, r?.height || 100);
              }}
            />
          );
        })}
        {tipp && <span className="ba-tipp" style={{ left: `${tipp.x}%`, top: `${tipp.y}%` }} aria-hidden data-tipp />}
      </BildFlaeche>
      <div className="ba-rueckmeldung" role="status" data-rueckmeldung={zustand === "offen" ? (fehler ? "daneben" : "") : zustand}>
        {zustand === "treffer" && <b className="ba-gut">{t.treffer}</b>}
        {zustand === "offen" && fehler > 0 && <b className="ba-schlecht">{t.daneben}</b>}
        {zustand === "aufgeloest" && <b className="ba-schlecht">{t.hierWaere}</b>}
        {gezeigt && (
          <div className="bk-erklaerung">
            <b>{s.titel}</b>
            {s.text.trim() && <Md text={s.text} />}
          </div>
        )}
      </div>
      <div className="reihe" style={{ gap: 10 }}>
        {gezeigt ? (
          <button ref={weiterKnopf} type="button" className="knopf klein" onClick={weiter} data-knopf="weiter">
            {t.weiter}
          </button>
        ) : (
          <button type="button" className="knopf geist klein" aria-pressed={hilfe} onClick={() => setHilfe((h) => !h)} data-knopf="hilfe">
            {hilfe ? t.hilfeAus : t.hilfeZeigen}
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Üben: zuordnen ------------------------------ */

function UebenZuordnen({ id, stellen, m, alt }: { id: string; stellen: Gesetzt[]; m: MaterialInfo; alt: string }) {
  const t = BILDER_TEXTE[useSprache()];
  const [runde, setRunde] = useState(0);
  // Begriffe = Stellen-Nummern gemischt (gleiche Begriffe zählen gleich, siehe stimmt)
  const bank = useMemo(() => gemischt(stellen.map((_, i) => i), `${id}:z${runde}`), [stellen, id, runde]);
  const [zu, setZu] = useState<Record<number, number>>({});
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [geprueft, setGeprueft] = useState(false);
  const [ziehen, setZiehen] = useState<{ j: number; x: number; y: number } | null>(null);
  const zug = useRef<{ j: number; x0: number; y0: number; bewegt: boolean } | null>(null);
  // nach einem Zug den Maus-Klick auf genau diesen Begriff schlucken (kurz, nie Tastatur-Klicks)
  const klickSperre = useRef<{ j: number; bis: number } | null>(null);
  const wurzel = useRef<HTMLDivElement>(null);
  const vergeben = new Set(Object.values(zu));
  const stimmt = (i: number) => zu[i] !== undefined && antwortNormal(stellen[zu[i]].titel) === antwortNormal(stellen[i].titel);
  const richtig = stellen.filter((_, i) => stimmt(i)).length;

  const zuordnen = (i: number, j: number) => {
    setZu((alt) => {
      const neu = Object.fromEntries(Object.entries(alt).filter(([, v]) => v !== j)) as Record<number, number>;
      neu[i] = j;
      return neu;
    });
    setGewaehlt(null);
  };
  const punktTippen = (i: number) => {
    if (geprueft) return;
    if (gewaehlt !== null) zuordnen(i, gewaehlt);
    else if (zu[i] !== undefined)
      setZu((alt) => {
        const neu = { ...alt };
        delete neu[i];
        return neu;
      });
  };
  // Ziehen (Maus und Finger): Begriff festhalten, über einer Nummer loslassen
  const runter = (e: ReactPointerEvent<HTMLButtonElement>, j: number) => {
    if (geprueft || e.button > 0) return;
    zug.current = { j, x0: e.clientX, y0: e.clientY, bewegt: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const bewegen = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const z = zug.current;
    if (!z) return;
    if (!z.bewegt && Math.hypot(e.clientX - z.x0, e.clientY - z.y0) < 8) return;
    z.bewegt = true;
    setZiehen({ j: z.j, x: e.clientX, y: e.clientY });
  };
  const hoch = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const z = zug.current;
    zug.current = null;
    setZiehen(null);
    if (!z?.bewegt) return;
    // den Maus-Klick direkt nach dem Ziehen schlucken (nur dieser Begriff, max. 400 ms)
    klickSperre.current = { j: z.j, bis: e.timeStamp + 400 };
    const ziel = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.stelle !== undefined && wurzel.current?.contains(el)) as HTMLElement | undefined;
    if (ziel) zuordnen(Number(ziel.dataset.stelle), z.j);
  };

  return (
    <div className="ba-zuordnen" ref={wurzel} data-geprueft={geprueft ? "1" : "0"}>
      <p className="leise klein" aria-live="polite">
        {gewaehlt !== null ? t.begriffGewaehlt(stellen[gewaehlt].titel) : t.begriffWaehlen}
      </p>
      <div className="ba-bank" role="group" aria-label={t.begriffe}>
        {bank
          .filter((j) => !vergeben.has(j))
          .map((j) => (
            <button
              key={j}
              type="button"
              className={`ba-chip${gewaehlt === j ? " gewaehlt" : ""}${ziehen?.j === j ? " zieht" : ""}`}
              aria-pressed={gewaehlt === j}
              disabled={geprueft}
              data-begriff={stellen[j].titel}
              onPointerDown={(e) => runter(e, j)}
              onPointerMove={bewegen}
              onPointerUp={hoch}
              onPointerCancel={() => {
                zug.current = null;
                setZiehen(null);
              }}
              onClick={(e) => {
                const sperre = klickSperre.current;
                klickSperre.current = null;
                // e.detail 0 = Tastatur (Enter/Leertaste) – die nie schlucken
                if (sperre && sperre.j === j && e.detail > 0 && e.timeStamp < sperre.bis) return;
                setGewaehlt((g) => (g === j ? null : j));
              }}
            >
              {stellen[j].titel}
            </button>
          ))}
      </div>
      <BildFlaeche m={m} alt={alt}>
        {stellen.map((s, i) => (
          <span key={i} className="ba-ort" style={lage(s)}>
            <button
              type="button"
              className={`ba-punkt${zu[i] !== undefined ? " belegt" : ""}${geprueft ? (stimmt(i) ? " richtig" : " falsch") : ""}${gewaehlt !== null && !geprueft ? " ziel" : ""}`}
              aria-label={t.zuordnung(i + 1, zu[i] !== undefined ? stellen[zu[i]].titel : "")}
              data-stelle={i}
              disabled={geprueft}
              onClick={() => punktTippen(i)}
            >
              {i + 1}
            </button>
            {zu[i] !== undefined && (
              <span className={`ba-etikett${s.x > 60 ? " links" : ""}`} aria-hidden>
                {stellen[zu[i]].titel}
              </span>
            )}
          </span>
        ))}
      </BildFlaeche>
      <ol className="ba-zuordnung">
        {stellen.map((s, i) => (
          <li key={i} className={geprueft ? (stimmt(i) ? "richtig" : "falsch") : ""} data-zeile={i}>
            <span className="fb-nr" aria-hidden>
              {i + 1}
            </span>
            <span>{zu[i] !== undefined ? stellen[zu[i]].titel : "—"}</span>
            {!geprueft && zu[i] !== undefined && (
              <button type="button" className="knopf geist klein" aria-label={t.leeren(i + 1)} onClick={() => punktTippen(i)} style={{ marginLeft: "auto" }}>
                ✕
              </button>
            )}
            {geprueft && !stimmt(i) && <span className="bk-luecke-loesung">{t.richtigIst(s.titel)}</span>}
          </li>
        ))}
      </ol>
      <div className="reihe" style={{ gap: 10 }}>
        {geprueft ? (
          <>
            <b className="fb-ergebnis" role="status">
              {richtig === stellen.length ? t.allesRichtig : t.richtigVon(richtig, stellen.length)}
            </b>
            <button
              type="button"
              className="knopf geist klein"
              data-knopf="nochmal"
              onClick={() => {
                setZu({});
                setGeprueft(false);
                setRunde((r) => r + 1);
              }}
            >
              {t.nochmal}
            </button>
          </>
        ) : (
          <button type="button" className="knopf klein" onClick={() => setGeprueft(true)} disabled={Object.keys(zu).length === 0} data-knopf="pruefen">
            {t.pruefen}
          </button>
        )}
      </div>
      {ziehen && (
        <span className="ba-chip ba-geist" style={{ left: ziehen.x, top: ziehen.y }} aria-hidden>
          {stellen[ziehen.j].titel}
        </span>
      )}
    </div>
  );
}
