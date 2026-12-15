"use client";
import "./fokus.css";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import type { UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import { platzFreigeben, platzNehmen, usePlatz } from "@/components/mitdenken/TippAngebot";
import { useSprache } from "@/components/SprachKontext";
import { fehlerDiagnose, type DiagnoseArt } from "@/lib/fehler-diagnose";
import { FOKUS_TEXTE } from "./fokus-texte";

/**
 * Schalter „fokus_sitzung“: Fokus-Sitzung beim Üben (Übungsset und Quiz auf der Lernseite – nie im Prüfungsmodus).
 * Alles nur im Browser (sessionStorage), nichts geht an den Server:
 *   - Uhr: 25 Minuten Fokus ab der ersten Antwort, danach der Vorschlag „5 Min Pause“ (oder weiter üben)
 *   - „Diese Sitzung“: richtig x/y (jede ausgewertete Aufgabe), in Folge richtig, neu sicher
 *   - „Fast geschafft“: ein Thema gilt in der Sitzung als sicher, wenn SICHER_AB Aufgaben dazu hintereinander richtig sind
 *   - Fehlerserie: drei verschiedene Aufgaben hintereinander falsch → ruhige Karte mit der häufigsten Fehlerart
 *     (lib/fehler-diagnose.ts, ohne KI) und „Kurz erklärt“ / „Leichtere Aufgabe“ / „Weiter so“.
 * Zusammenspiel mit dem Tipp-Angebot (Schalter „mitdenken“, components/mitdenken/TippAngebot.tsx): das hilft bei EINER
 * Aufgabe, an der man hängt; die Fehlerserie schaut über mehrere Aufgaben. Beide teilen sich den einen Platz für
 * ungefragte Angebote (platzNehmen) – nie zwei Hinweise gleichzeitig.
 *
 * Bausteine: <FokusSitzung> (Kontext, umschließt Aufgaben UND Leiste), <FokusLeiste /> (rechts) bzw. <FokusLeiste mobil />
 * (oben, eingeklappt), <FehlerSerie /> (unter den Aufgaben, bleibt beim Scrollen unten sichtbar). Die Ergebnisse kommen
 * über components/bloecke/ErgebnisSammler.tsx (useFokusMelden); useFokusAus schaltet sie z. B. im Prüfungsmodus ab.
 */

export const FOKUS_MIN = 25;
export const PAUSE_MIN = 5;
export const SICHER_AB = 5;
const SERIE = 3;
const SCHLUESSEL = "prepped-fokus";
/** nach so langer Ruhe beginnt eine neue Sitzung */
const ALT_MS = 90 * 60_000;

type Stand = {
  start: number | null;
  pauseBis: number | null;
  /** zuletzt etwas getan (für ALT_MS) */
  zuletzt: number;
  richtig: number;
  gesamt: number;
  inFolge: number;
  /** je Thema: richtig in Folge */
  themen: Record<string, number>;
  sicher: { id: string; titel: string }[];
};
const LEER: Stand = { start: null, pauseBis: null, zuletzt: 0, richtig: 0, gesamt: 0, inFolge: 0, themen: {}, sicher: [] };

function lesen(): Stand {
  try {
    const s = JSON.parse(sessionStorage.getItem(SCHLUESSEL) ?? "null") as Stand | null;
    if (!s || typeof s !== "object" || Date.now() - (s.zuletzt ?? 0) > ALT_MS) return LEER;
    return { ...LEER, ...s };
  } catch {
    return LEER;
  }
}

type Serie = { offen: boolean; schluessel: string[]; arten: (DiagnoseArt | null)[] };

type Wert = {
  stand: Stand;
  jetzt: number;
  aus: boolean;
  thema: { id: string; titel: string } | null;
  hilfe: { erklaert: string | null; leichter: string | null };
  nurWennLaeuft: boolean;
  beta: boolean;
  serie: Serie;
  setAus: (aus: boolean) => void;
  melden: (e: UebungsErgebnis) => void;
  pauseStarten: () => void;
  neuStarten: () => void;
  serieWeg: () => void;
};

const Kontext = createContext<Wert | null>(null);

/** Für ErgebnisSammler: jede ausgewertete Aufgabe an die Sitzung (null = keine Fokus-Sitzung auf dieser Seite) */
export function useFokusMelden(): ((e: UebungsErgebnis) => void) | null {
  return useContext(Kontext)?.melden ?? null;
}

/** z. B. im Prüfungsmodus: Leiste weg, nichts zählen */
export function useFokusAus(aus: boolean) {
  const setAus = useContext(Kontext)?.setAus;
  useEffect(() => {
    setAus?.(aus);
  }, [aus, setAus]);
}

/** Aufgaben ohne richtig/falsch (freie Antworten) zählen nicht mit */
const ZAEHLT_NICHT = new Set(["erklaeren", "schreiben"]);

export function FokusSitzung({
  thema,
  hilfe,
  nurWennLaeuft = false,
  beta,
  children,
}: {
  thema: { id: string; titel: string } | null;
  hilfe: { erklaert: string | null; leichter: string | null };
  /** Lernseite: die Leiste erst zeigen, wenn eine Sitzung läuft (beim reinen Lesen keine Uhr) */
  nurWennLaeuft?: boolean;
  beta: boolean;
  children: React.ReactNode;
}) {
  const [stand, setStand] = useState<Stand>(LEER);
  const [jetzt, setJetzt] = useState(0);
  const [aus, setAus] = useState(false);
  const [serie, setSerie] = useState<Serie>({ offen: false, schluessel: [], arten: [] });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- erst im Browser bekannt (sessionStorage, Uhr)
    setStand(lesen());
    setJetzt(Date.now());
  }, []);
  // Uhr: jede Sekunde, solange eine Sitzung läuft
  const laeuft = stand.start !== null;
  useEffect(() => {
    if (!laeuft) return;
    const t = setInterval(() => setJetzt(Date.now()), 1000);
    return () => clearInterval(t);
  }, [laeuft]);
  const aendern = useCallback((f: (s: Stand) => Stand) => {
    setStand((alt) => {
      const neu = { ...f(alt), zuletzt: Date.now() };
      try {
        sessionStorage.setItem(SCHLUESSEL, JSON.stringify(neu));
      } catch {
        /* privates Fenster – dann nur auf dieser Seite */
      }
      return neu;
    });
    setJetzt(Date.now());
  }, []);

  const melden = useCallback(
    (e: UebungsErgebnis) => {
      if (aus || ZAEHLT_NICHT.has(e.typ)) return;
      const tid = thema?.id ?? "";
      aendern((alt) => {
        const s = Date.now() - alt.zuletzt > ALT_MS ? LEER : alt;
        const themen = { ...s.themen };
        let sicher = s.sicher;
        if (tid) {
          themen[tid] = e.richtig ? (themen[tid] ?? 0) + 1 : 0;
          if (e.richtig && themen[tid] >= SICHER_AB && thema && !sicher.some((x) => x.id === tid)) sicher = [...sicher, { id: tid, titel: thema.titel }];
        }
        return { ...s, start: s.start ?? Date.now(), richtig: s.richtig + (e.richtig ? 1 : 0), gesamt: s.gesamt + 1, inFolge: e.richtig ? s.inFolge + 1 : 0, themen, sicher };
      });
      // Fehlerserie: verschiedene Aufgaben hintereinander falsch (dieselbe nochmal falsch zählt nicht doppelt – dafür ist das Tipp-Angebot da)
      const k = `${e.blockId}:${e.nr}`;
      setSerie((alt) => {
        if (e.richtig) return alt.offen ? alt : { offen: false, schluessel: [], arten: [] };
        if (alt.offen || alt.schluessel.includes(k)) return alt;
        const art = e.deine ? (fehlerDiagnose({ deine: e.deine, richtig: e.loesung })?.art ?? null) : "leer";
        const schluessel = [...alt.schluessel, k];
        const arten = [...alt.arten, art];
        return { offen: schluessel.length >= SERIE, schluessel, arten };
      });
    },
    [aus, thema, aendern],
  );
  const pauseStarten = useCallback(() => aendern((s) => ({ ...s, pauseBis: Date.now() + PAUSE_MIN * 60_000 })), [aendern]);
  const neuStarten = useCallback(() => aendern((s) => ({ ...s, start: Date.now(), pauseBis: null })), [aendern]);
  const serieWeg = useCallback(() => setSerie({ offen: false, schluessel: [], arten: [] }), []);

  const wert = useMemo<Wert>(
    () => ({ stand, jetzt, aus, thema, hilfe, nurWennLaeuft, beta, serie, setAus, melden, pauseStarten, neuStarten, serieWeg }),
    [stand, jetzt, aus, thema, hilfe, nurWennLaeuft, beta, serie, melden, pauseStarten, neuStarten, serieWeg],
  );
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

const uhr = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type Phase = { art: "bereit" } | { art: "fokus"; rest: number } | { art: "pauseVorschlag" } | { art: "pause"; rest: number } | { art: "pauseVorbei" };

function phaseVon(s: Stand, jetzt: number): Phase {
  if (s.start === null) return { art: "bereit" };
  if (s.pauseBis !== null) return s.pauseBis > jetzt ? { art: "pause", rest: s.pauseBis - jetzt } : { art: "pauseVorbei" };
  const rest = s.start + FOKUS_MIN * 60_000 - jetzt;
  return rest > 0 ? { art: "fokus", rest } : { art: "pauseVorschlag" };
}

/** Die Leiste: rechts neben den Aufgaben (Desktop) bzw. mobil = oben, eingeklappt */
export function FokusLeiste({ mobil = false }: { mobil?: boolean }) {
  const k = useContext(Kontext);
  const t = FOKUS_TEXTE[useSprache()];
  if (!k || k.aus || (k.nurWennLaeuft && k.stand.start === null)) return null;
  const { stand, thema } = k;
  const phase = phaseVon(stand, k.jetzt);
  const zeit = phase.art === "fokus" || phase.art === "pause" ? uhr(phase.rest) : phase.art === "bereit" ? uhr(FOKUS_MIN * 60_000) : "0:00";
  const anteil = phase.art === "fokus" ? 1 - phase.rest / (FOKUS_MIN * 60_000) : phase.art === "pause" ? 1 - phase.rest / (PAUSE_MIN * 60_000) : phase.art === "bereit" ? 0 : 1;
  const inThema = thema ? (stand.themen[thema.id] ?? 0) : 0;
  const istSicher = thema ? stand.sicher.some((x) => x.id === thema.id) : false;
  const noch = SICHER_AB - inThema;
  const neuSicher = stand.sicher.at(-1)?.titel ?? null;

  const inhalt = (
    <>
      <section className={`fokus-karte fokus-uhr${phase.art === "pause" || phase.art === "pauseVorschlag" || phase.art === "pauseVorbei" ? " pause" : ""}`} data-test="fokus-uhr" data-phase={phase.art} aria-label={t.fokus}>
        <span className="fokus-kicker">
          {phase.art === "pause" ? t.pause : t.fokus} {k.beta && <BetaAbzeichen />}
        </span>
        <b className="fokus-zeit" aria-live="off" data-test="fokus-zeit">
          {zeit}
        </b>
        <span className="fokus-balken" aria-hidden>
          <i style={{ width: `${Math.round(Math.min(1, Math.max(0, anteil)) * 100)}%` }} />
        </span>
        {phase.art === "bereit" && <span className="leise klein">{t.startetGleich}</span>}
        {phase.art === "fokus" && <span className="leise klein">{t.pauseIn(Math.ceil(phase.rest / 60_000))}</span>}
        {phase.art === "pauseVorschlag" && (
          <div className="fokus-pause" role="status" data-test="fokus-pause-vorschlag">
            <b>{t.zeitFuerPause}</b>
            <span className="leise klein">{t.pauseText}</span>
            <span className="reihe" style={{ gap: 8 }}>
              <button type="button" className="knopf klein" onClick={k.pauseStarten} data-test="fokus-pause-starten">
                {t.pauseStarten}
              </button>
              <button type="button" className="knopf geist klein" onClick={k.neuStarten}>
                {t.weiterUeben}
              </button>
            </span>
          </div>
        )}
        {phase.art === "pause" && (
          <>
            <span className="leise klein">{t.pauseLaeuft}</span>
            <button type="button" className="knopf geist klein" onClick={k.neuStarten}>
              {t.pauseBeenden}
            </button>
          </>
        )}
        {phase.art === "pauseVorbei" && (
          <>
            <span className="leise klein">{t.pauseVorbei}</span>
            <button type="button" className="knopf klein" onClick={k.neuStarten}>
              {t.neueSitzung}
            </button>
          </>
        )}
      </section>
      <section className="fokus-karte" aria-label={t.sitzung} data-test="fokus-sitzung">
        <span className="fokus-kicker">{t.sitzung}</span>
        <dl className="fokus-zahlen">
          <div>
            <dt>{t.richtig}</dt>
            <dd data-test="fokus-richtig">
              {stand.richtig} / {stand.gesamt}
            </dd>
          </div>
          <div>
            <dt>{t.inFolge}</dt>
            <dd data-test="fokus-folge">{stand.inFolge}</dd>
          </div>
          <div>
            <dt>{t.neuSicher}</dt>
            <dd data-test="fokus-sicher">{neuSicher ?? t.nochNichts}</dd>
          </div>
        </dl>
      </section>
      {thema && (istSicher || (inThema > 0 && noch <= 3)) && (
        <section className="fokus-karte fokus-fast" data-test="fokus-fast" data-noch={istSicher ? 0 : noch} title={t.regel(SICHER_AB)}>
          <span className="fokus-kicker">{istSicher ? t.geschafft : t.fast}</span>
          <p>
            {istSicher ? (
              <>
                {t.geschafftText(thema.titel)}
                <mark>{t.sicher}</mark>.
              </>
            ) : (
              <>
                <b>{t.fastText(noch)}</b>
                {t.fastDann(thema.titel)}
                <mark>{t.sicher}</mark>.
              </>
            )}
          </p>
        </section>
      )}
    </>
  );
  if (mobil)
    return (
      <details className="fokus-mobil" data-test="fokus-mobil">
        <summary>{t.mobil(zeit, stand.richtig, stand.gesamt)}</summary>
        <div className="fokus-leiste">{inhalt}</div>
      </details>
    );
  return (
    <div className="fokus-leiste fokus-rand-leiste" data-test="fokus-leiste">
      {inhalt}
    </div>
  );
}

/** Ruhiger Hinweis nach drei Fehlern in Folge – teilt sich den Platz mit dem Tipp-Angebot */
export function FehlerSerie() {
  const k = useContext(Kontext);
  const t = FOKUS_TEXTE[useSprache()];
  const platz = usePlatz();
  const offen = Boolean(k && !k.aus && k.serie.offen);
  const ID = "fokus-serie";
  useEffect(() => {
    if (offen) platzNehmen(ID);
    else platzFreigeben(ID);
  }, [offen, platz]);
  useEffect(() => () => platzFreigeben(ID), []);
  if (!k || !offen || platz !== ID) return null;
  // häufigste erkannte Fehlerart (mindestens zweimal), sonst ohne „Meist …“
  const zaehlung = new Map<DiagnoseArt, number>();
  for (const a of k.serie.arten) if (a) zaehlung.set(a, (zaehlung.get(a) ?? 0) + 1);
  const [meist] = [...zaehlung].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0] ?? [];
  const knapp = k.serie.arten.some((a) => a && a !== "leer");
  return (
    <section className="fokus-serie" role="status" aria-live="polite" data-test="fokus-serie" data-art={meist ?? ""}>
      <div className="fokus-serie-text">
        <b>{t.serieTitel(knapp)}</b>
        <span>{meist ? t.serieMeist(t.meist[meist]) : t.serieOhne}</span>
      </div>
      <div className="fokus-serie-knoepfe">
        {k.hilfe.erklaert && (
          <Link href={k.hilfe.erklaert} className="knopf geist klein" onClick={k.serieWeg}>
            {t.kurzErklaert}
          </Link>
        )}
        {k.hilfe.leichter && (
          <Link href={k.hilfe.leichter} className="knopf geist klein" onClick={k.serieWeg}>
            {t.leichter}
          </Link>
        )}
        <button type="button" className="knopf geist klein" onClick={k.serieWeg} data-test="fokus-serie-weiter">
          {t.weiterSo}
        </button>
      </div>
    </section>
  );
}

/** Set-Seite: zwei Spalten (Aufgaben | Leiste), am Handy die Leiste oben eingeklappt */
export function FokusRaster({ children }: { children: React.ReactNode }) {
  return (
    <div className="fokus-raster">
      <div className="fokus-haupt">
        <FokusLeiste mobil />
        {children}
        <FehlerSerie />
      </div>
      <aside className="fokus-rand">
        <FokusLeiste />
      </aside>
    </div>
  );
}
