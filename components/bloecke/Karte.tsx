"use client";

/**
 * Baustein „Karte mit Orten“ (Schalter karte). Rechnungen in lib/karte.ts.
 *   - Erkunden: Marker antippen → Erklärung; optional Zeitregler (Orte bis zu einem Jahr)
 *   - Aufdecken: Orte nacheinander (nach Jahr, wenn es Jahre gibt)
 *   - Setz den Pin: Ort gesucht, Tippen auf die Karte (oder Fadenkreuz mit Pfeiltasten + Enter), Abstand in km wird mit
 *     Toleranz bewertet; danach steht der richtige Ort mit Linie da
 * Kartengrundlage: gibt es am Server eine Kartendatei (/api/karten/basis.pmtiles, docs/karten.md), zeichnet maplibre-gl
 * sie – nachgeladen nur hier (dynamic import). Sonst (und bei Fehlern, z. B. ohne WebGL) die eingebaute Umrisskarte
 * als SVG (lib/karten/umrisse.json). Keine Anfragen an fremde Server.
 * Ohne Schalter: Liste der Orte als Text (karteAlsText).
 */
import "./karte.css";
import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { KarteBlock } from "@/lib/bloecke";
import { abstandKm, bereichFuer, gueltigeOrte, jahreDerOrte, jahrText, karteAlsText, kmText, orteBis, pinBewerten, projektion, type Bereich, type KartenModus, type KartenOrt, type PinBewertung } from "@/lib/karte";
import { useSprache } from "@/components/SprachKontext";
import Md from "./Md";
import { useKarteAn } from "./karte-netz-kontext";
import { KARTE_NETZ_TEXTE } from "./karte-netz-texte";

/** Kartendatei am eigenen Server (app/api/karten/[datei]/route.ts) */
export const KARTEN_URL = "/api/karten/basis.pmtiles";

let dateiDa: Promise<boolean> | null = null;
/** Gibt es eine Kartendatei? (einmal pro Seitenaufruf gefragt) */
function kartenDateiDa(): Promise<boolean> {
  dateiDa ??= fetch(KARTEN_URL, { method: "HEAD", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false);
  return dateiDa;
}

export type KartenMarker = { key: string; lon: number; lat: number; label: string; name: string; aktiv?: boolean; neu?: boolean; onClick?: () => void };
export type KartenAnsichtProps = {
  bereich: Bereich;
  marker: KartenMarker[];
  /** Namen neben den Markern zeigen */
  beschriftet: boolean;
  pin: { lon: number; lat: number } | null;
  loesung: { lon: number; lat: number; name: string } | null;
  /** „Setz den Pin“ aktiv: Tippen setzt den Pin, Fadenkreuz mit Tastatur */
  onPin: ((lon: number, lat: number) => void) | null;
  label: string;
  texte: (typeof KARTE_NETZ_TEXTE)["de"]["karte"];
  onFehler?: () => void;
};

/** Baustein auf der Lernseite: mit Schalter interaktiv, sonst als Text */
export function KarteBaustein({ b }: { b: KarteBlock }) {
  const an = useKarteAn();
  const orte = gueltigeOrte(b.orte);
  if (!an || !orte.length)
    return (
      <div className="fb-ersatz" data-ersatz="karte">
        <Md text={karteAlsText(b)} />
      </div>
    );
  return <KarteSpiel key={`${b.id}:${b.modus}:${orte.length}`} b={b} orte={orte} />;
}

type PinRunde = { pin: { lon: number; lat: number } | null; km: number | null; bewertung: PinBewertung | null };

function KarteSpiel({ b, orte }: { b: KarteBlock; orte: KartenOrt[] }) {
  const t = KARTE_NETZ_TEXTE[useSprache()].karte;
  const [modus, setModus] = useState<KartenModus>(b.modus);
  const bereich = useMemo(() => bereichFuer(b.ausschnitt, orte), [b.ausschnitt, orte]);
  // Zeitregler (nur Erkunden)
  const jahre = useMemo(() => jahreDerOrte(orte), [orte]);
  const zeitAn = b.zeitregler && jahre.length > 1;
  const [jahrNr, setJahrNr] = useState(0);
  const bis = zeitAn ? jahre[Math.min(jahrNr, jahre.length - 1)] : null;
  // Erkunden
  const [aktiv, setAktiv] = useState<number | null>(null);
  // Aufdecken: nach Jahr, wenn es Jahre gibt (sonst Reihenfolge der Lehrkraft)
  const reihe = useMemo(() => (jahre.length ? orte.map((o, i) => ({ o, i })).sort((a, c) => (a.o.jahr ?? Infinity) - (c.o.jahr ?? Infinity) || a.i - c.i).map((x) => x.i) : orte.map((_, i) => i)), [orte, jahre.length]);
  const [offen, setOffen] = useState(0);
  // Setz den Pin
  const [runde, setRunde] = useState(0);
  const [pr, setPr] = useState<PinRunde>({ pin: null, km: null, bewertung: null });
  const [treffer, setTreffer] = useState<PinBewertung[]>([]);
  const [grundlage, setGrundlage] = useState<"svg" | "pmtiles">("svg");
  const [Maplibre, setMaplibre] = useState<ComponentType<KartenAnsichtProps> | null>(null);

  useEffect(() => {
    let weg = false;
    kartenDateiDa().then((da) => {
      if (!da || weg) return;
      import("./KarteMaplibre")
        .then((m) => {
          if (weg) return;
          setMaplibre(() => m.default);
          setGrundlage("pmtiles");
        })
        .catch(() => undefined);
    });
    return () => {
      weg = true;
    };
  }, []);

  const wechseln = (m: KartenModus) => {
    setModus(m);
    setAktiv(null);
    setOffen(0);
    setRunde(0);
    setPr({ pin: null, km: null, bewertung: null });
    setTreffer([]);
  };

  // Marker je Modus
  let marker: KartenMarker[] = [];
  let info: KartenOrt | null = null;
  const jahrVon = (o: KartenOrt) => (typeof o.jahr === "number" ? jahrText(o.jahr) : "");
  const mk = (o: KartenOrt, i: number, extra: Partial<KartenMarker> = {}): KartenMarker => ({ key: `o${i}`, lon: o.lon, lat: o.lat, name: o.ort, label: t.marker(o.ort, jahrVon(o)), ...extra });
  if (modus === "erkunden") {
    const sichtbar = new Set(orteBis(orte, bis));
    marker = orte.flatMap((o, i) => (sichtbar.has(o) ? [mk(o, i, { aktiv: aktiv === i, onClick: () => setAktiv(aktiv === i ? null : i) })] : []));
    info = aktiv !== null && sichtbar.has(orte[aktiv]) ? orte[aktiv] : null;
  } else if (modus === "aufdecken") {
    marker = reihe.slice(0, offen).map((i, n) => mk(orte[i], i, { aktiv: n === offen - 1, neu: n === offen - 1, onClick: () => setAktiv(i) }));
    const zeig = aktiv !== null && reihe.slice(0, offen).includes(aktiv) ? aktiv : offen ? reihe[offen - 1] : null;
    info = zeig !== null ? orte[zeig] : null;
  }
  const gesucht = modus === "pin" && runde < orte.length ? orte[runde] : null;
  const pinFertig = modus === "pin" && runde >= orte.length;

  const pruefen = () => {
    if (!gesucht || !pr.pin) return;
    const km = abstandKm(pr.pin, gesucht);
    const bewertung = pinBewerten(km, b.toleranzKm);
    setPr({ ...pr, km, bewertung });
    setTreffer((x) => [...x, bewertung]);
  };

  const ansicht: KartenAnsichtProps = {
    bereich,
    marker,
    beschriftet: modus !== "pin" && marker.length <= 14,
    pin: modus === "pin" ? pr.pin : null,
    loesung: gesucht && pr.bewertung ? { lon: gesucht.lon, lat: gesucht.lat, name: gesucht.ort } : null,
    onPin: gesucht && !pr.bewertung ? (lon, lat) => setPr({ pin: { lon, lat }, km: null, bewertung: null }) : null,
    label: t.kartenLabel(b.titel || t.marke),
    texte: t,
  };

  return (
    <section className="bk-uebung kt-baustein" data-karte={grundlage} data-modus={modus}>
      <div className="kt-kopf">
        <span className="kt-art">{t.marke}</span>
        {b.titel && <h3>{b.titel}</h3>}
      </div>
      {b.text.trim() && <Md text={b.text} />}
      <div className="kt-modi" role="group" aria-label={t.modusWahl}>
        {(["erkunden", "aufdecken", "pin"] as const).map((m) => (
          <button key={m} type="button" className={`knopf klein${modus === m ? "" : " geist"}`} aria-pressed={modus === m} data-modus-knopf={m} onClick={() => wechseln(m)}>
            {t.modi[m]}
          </button>
        ))}
      </div>

      {modus === "erkunden" && zeitAn && (
        <label className="kt-zeit">
          <span>
            {t.zeitregler}: <b data-jahr>{t.bisJahr(jahrText(bis!))}</b>
          </span>
          <input
            type="range"
            min={0}
            max={jahre.length - 1}
            step={1}
            value={jahrNr}
            aria-valuetext={t.bisJahr(jahrText(bis!))}
            onChange={(e) => {
              setJahrNr(Number(e.target.value));
              setAktiv(null);
            }}
          />
        </label>
      )}
      {modus === "pin" && gesucht && (
        <p className="kt-aufgabe" role="status" data-gesucht={gesucht.ort}>
          <b>{t.wo(gesucht.ort)}</b> <span className="klein">{pr.pin && !pr.bewertung ? t.pinGesetzt : t.pinHinweis}</span>
        </p>
      )}

      {grundlage === "pmtiles" && Maplibre ? (
        <Maplibre
          {...ansicht}
          onFehler={() => {
            setGrundlage("svg");
            setMaplibre(null);
          }}
        />
      ) : (
        <SvgKarte {...ansicht} />
      )}

      {modus === "erkunden" && (info ? <OrtInfo o={info} t={t} onZu={() => setAktiv(null)} /> : <p className="klein kt-hinweis">{marker.length ? t.erkundenHinweis : t.keineOrte}</p>)}

      {modus === "aufdecken" && (
        <>
          {info ? <OrtInfo o={info} t={t} /> : <p className="klein kt-hinweis">{t.aufdeckenStart}</p>}
          <div className="reihe kt-knoepfe">
            <span className="klein" role="status">
              {t.aufgedeckt(offen, orte.length)}
            </span>
            {offen < orte.length ? (
              <>
                <button type="button" className="knopf klein" data-knopf="naechster" onClick={() => (setOffen(offen + 1), setAktiv(null))}>
                  {t.naechsterOrt}
                </button>
                <button type="button" className="knopf geist klein" onClick={() => (setOffen(orte.length), setAktiv(null))}>
                  {t.alleZeigen}
                </button>
              </>
            ) : (
              <button type="button" className="knopf geist klein" onClick={() => (setOffen(0), setAktiv(null))}>
                {t.vonVorne}
              </button>
            )}
          </div>
        </>
      )}

      {modus === "pin" && gesucht && (
        <div className="kt-pin-unten" data-ergebnis={pr.bewertung ?? undefined}>
          {pr.bewertung ? (
            <>
              <p className={`kt-ergebnis ${pr.bewertung}`} role="status">
                <b>{t.ergebnis[pr.bewertung]}</b> {t.abstand(kmText(pr.km!))} <span className="klein">{t.erlaubt(kmText(b.toleranzKm))}</span>
              </p>
              <OrtInfo o={gesucht} t={t} />
              <button type="button" className="knopf klein" data-knopf="weiter" onClick={() => (setRunde(runde + 1), setPr({ pin: null, km: null, bewertung: null }))}>
                {runde + 1 < orte.length ? t.weiter : t.auswertung}
              </button>
            </>
          ) : (
            <button type="button" className="knopf klein" data-knopf="pruefen" disabled={!pr.pin} onClick={pruefen}>
              {t.pruefen}
            </button>
          )}
        </div>
      )}
      {pinFertig && (
        <div className="reihe kt-knoepfe">
          <b role="status" data-fertig>
            {t.fertig(treffer.filter((x) => x === "richtig").length, orte.length)}
          </b>
          <button type="button" className="knopf geist klein" onClick={() => wechseln("pin")}>
            {t.nochmal}
          </button>
        </div>
      )}
      <p className="kt-quelle">
        {grundlage === "pmtiles" ? (
          <>
            {t.attribution.split("OpenStreetMap")[0]}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              OpenStreetMap
            </a>
            {t.attribution.split("OpenStreetMap")[1]}
          </>
        ) : (
          t.umrissQuelle
        )}
      </p>
    </section>
  );
}

function OrtInfo({ o, t, onZu }: { o: KartenOrt; t: KartenAnsichtProps["texte"]; onZu?: () => void }) {
  return (
    <div className="kt-info" data-ort={o.ort}>
      <div className="kt-info-kopf">
        <b>{o.titel.trim() || o.ort}</b>
        {onZu && (
          <button type="button" className="knopf geist klein" onClick={onZu} aria-label={t.schliessen}>
            ✕
          </button>
        )}
      </div>
      <span className="klein">
        {[o.titel.trim() && o.titel.trim() !== o.ort ? o.ort : "", typeof o.jahr === "number" ? jahrText(o.jahr) : ""].filter(Boolean).join(" · ")}
      </span>
      {o.text.trim() && <Md text={o.text} />}
    </div>
  );
}

/* ------------------------------ Umrisskarte (SVG) ------------------------------ */

type Umrisse = { welt: { n: string; i: string; p: number[][] }[]; oesterreich: { n: string; p: number[][] }[] };
let umrisseLaden: Promise<Umrisse> | null = null;

const BREITE = 800;

/** Ringe → SVG-Pfad (nur Ringe, die den Ausschnitt berühren) */
function pfad(ringe: number[][], proj: ReturnType<typeof projektion>, b: Bereich): string {
  let d = "";
  for (const r of ringe) {
    let w = Infinity, o = -Infinity, s = Infinity, n = -Infinity;
    for (let i = 0; i < r.length; i += 2) {
      w = Math.min(w, r[i]);
      o = Math.max(o, r[i]);
      s = Math.min(s, r[i + 1]);
      n = Math.max(n, r[i + 1]);
    }
    if (o < b.west - 5 || w > b.ost + 5 || n < b.sued - 5 || s > b.nord + 5) continue;
    for (let i = 0; i < r.length; i += 2) {
      const p = proj.punkt(r[i], r[i + 1]);
      d += `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    d += "Z";
  }
  return d;
}

function SvgKarte({ bereich, marker, beschriftet, pin, loesung, onPin, label, texte: t }: KartenAnsichtProps) {
  const [umrisse, setUmrisse] = useState<Umrisse | null>(null);
  const proj = useMemo(() => projektion(bereich, BREITE), [bereich]);
  const [kreuz, setKreuz] = useState<{ x: number; y: number } | null>(null);
  const flaeche = useRef<HTMLDivElement>(null);
  useEffect(() => {
    umrisseLaden ??= import("@/lib/karten/umrisse.json").then((m) => (m.default ?? m) as unknown as Umrisse);
    let weg = false;
    umrisseLaden.then((u) => !weg && setUmrisse(u)).catch(() => undefined);
    return () => {
      weg = true;
    };
  }, []);
  const b = proj.bereich;
  const laender = useMemo(() => (umrisse ? umrisse.welt.map((l) => ({ k: l.i, n: l.n, d: pfad(l.p, proj, b) })).filter((x) => x.d) : []), [umrisse, proj, b]);
  // Bundesländer nur, wenn der Ausschnitt nah genug an Österreich ist
  const mitBl = b.ost - b.west < 40 && b.west < 17.2 && b.ost > 9.5 && b.sued < 49 && b.nord > 46.4;
  const laenderAt = useMemo(() => (umrisse && mitBl ? umrisse.oesterreich.map((l) => ({ n: l.n, d: pfad(l.p, proj, b) })) : []), [umrisse, mitBl, proj, b]);
  const pos = (lon: number, lat: number) => {
    const p = proj.punkt(lon, lat);
    return { left: `${(p.x / proj.breite) * 100}%`, top: `${(p.y / proj.hoehe) * 100}%` };
  };
  const pinModus = Boolean(onPin);
  const k = kreuz ?? { x: proj.breite / 2, y: proj.hoehe / 2 };
  const taste = (e: ReactKeyboardEvent) => {
    if (!onPin) return;
    const schritt = (e.shiftKey ? 0.005 : 0.025) * proj.breite;
    const d: Record<string, [number, number]> = { ArrowLeft: [-schritt, 0], ArrowRight: [schritt, 0], ArrowUp: [0, -schritt], ArrowDown: [0, schritt] };
    if (d[e.key]) {
      e.preventDefault();
      setKreuz({ x: Math.min(proj.breite, Math.max(0, k.x + d[e.key][0])), y: Math.min(proj.hoehe, Math.max(0, k.y + d[e.key][1])) });
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const g = proj.zurueck(k.x, k.y);
      onPin(g.lon, g.lat);
    }
  };
  const p1 = pin ? proj.punkt(pin.lon, pin.lat) : null;
  const p2 = loesung ? proj.punkt(loesung.lon, loesung.lat) : null;
  return (
    <div className="kt-karte-rahmen">
      <div
        ref={flaeche}
        className={`kt-flaeche${pinModus ? " pin-modus" : ""}`}
        style={{ aspectRatio: `${proj.breite} / ${proj.hoehe}` }}
        tabIndex={pinModus ? 0 : undefined}
        role={pinModus ? "application" : undefined}
        aria-label={pinModus ? `${label}. ${t.pinHinweis}` : undefined}
        onKeyDown={taste}
        onClick={(e) => {
          if (!onPin || !flaeche.current) return;
          if ((e.target as HTMLElement).closest("button")) return;
          const r = flaeche.current.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * proj.breite;
          const y = ((e.clientY - r.top) / r.height) * proj.hoehe;
          setKreuz({ x, y });
          const g = proj.zurueck(x, y);
          onPin(g.lon, g.lat);
        }}
      >
        <svg className="kt-svg" viewBox={`0 0 ${proj.breite} ${proj.hoehe}`} role="img" aria-label={`${label} (${t.umriss})`} preserveAspectRatio="none">
          <rect className="kt-meer" x={0} y={0} width={proj.breite} height={proj.hoehe} />
          {/* Nah an Österreich: Österreich aus den (feineren) Bundesländern statt aus dem groben Welt-Umriss */}
          {laender.filter((l) => !(mitBl && l.k === "AUT")).map((l) => (
            <path key={l.k + l.n} className={`kt-land${l.k === "AUT" ? " at" : ""}`} d={l.d}>
              <title>{l.n}</title>
            </path>
          ))}
          {laenderAt.map((l) => (
            <path key={l.n} className="kt-land at kt-bl" d={l.d}>
              <title>{l.n}</title>
            </path>
          ))}
          {p1 && p2 && <line className="kt-linie" x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />}
          {pinModus && (
            <g className="kt-kreuz" aria-hidden>
              <line x1={k.x - 14} y1={k.y} x2={k.x + 14} y2={k.y} />
              <line x1={k.x} y1={k.y - 14} x2={k.x} y2={k.y + 14} />
              <circle cx={k.x} cy={k.y} r={6} />
            </g>
          )}
        </svg>
        <div className="kt-ueber">
          {marker.map((m) => (
            <button key={m.key} type="button" className={`kt-marker${m.aktiv ? " aktiv" : ""}${m.neu ? " neu" : ""}`} style={pos(m.lon, m.lat)} aria-label={m.label} aria-pressed={m.aktiv ?? false} data-marker={m.name} onClick={m.onClick}>
              <span className="kt-punkt" aria-hidden />
              {beschriftet && (
                <span className="kt-name" aria-hidden>
                  {m.name}
                </span>
              )}
            </button>
          ))}
          {pin && (
            <span className="kt-pin" style={pos(pin.lon, pin.lat)} data-pin aria-hidden title={t.deinPin}>
              <span />
            </span>
          )}
          {loesung && (
            <span className="kt-ziel" style={pos(loesung.lon, loesung.lat)} data-loesung aria-hidden>
              <span className="kt-punkt" />
              <span className="kt-name">{loesung.name}</span>
            </span>
          )}
        </div>
      </div>
      {pinModus && (
        <button
          type="button"
          className="knopf geist klein kt-kreuz-knopf"
          onClick={() => {
            const g = proj.zurueck(k.x, k.y);
            onPin!(g.lon, g.lat);
          }}
        >
          {t.pinMitte}
        </button>
      )}
    </div>
  );
}
