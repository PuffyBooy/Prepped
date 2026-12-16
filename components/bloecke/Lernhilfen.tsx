"use client";

/**
 * Lernhilfen in den Übungen:
 * - Tipps: gestufte Hinweise, erst danach die Lösung (zählt mit – „mit 2 Tipps gelöst“ steht im Fehlerheft)
 * - FotoPruefen: Foto der eigenen Rechnung → die KI zeigt, wo der Fehler steckt (ohne Lösung)
 * - Aufgaben: Übungsaufgaben mit Tipps, Lösung, Selbsteinschätzung und Foto-Prüfung
 * - RechnenAnpassen: Rechnen mit Zufallszahlen, das leichter/schwerer wird
 * - Schreiben: Text schreiben, die KI korrigiert nach Kriterien
 * - Funktion: Graph mit Schiebereglern
 */
import { useId, useMemo, useRef, useState, useTransition } from "react";
import { zufallsGenerator, type Block } from "@/lib/bloecke";
import { auswerten, eingabeLesen, einsetzen, stimmt, zahlText, zufallsWerte, type Variable } from "@/lib/rechnen";
import { rechnungPruefen, textKorrigieren, type FotoErgebnis, type Korrektur } from "@/app/uebungen/lernhilfen";
import { FEHLERARTEN, istFehlerart } from "@/lib/fehlerarten";
import Md from "./Md";
import { useUebung } from "./uebung-kontext";
import TippAngebot, { angebotZurueckziehen, type AngebotInfo } from "@/components/mitdenken/TippAngebot";
import WarumFalsch from "@/components/mitdenken/WarumFalsch";
import { SchrittLoesenBeiAufgabe } from "@/components/schritt-loesen/SchrittLoesenKnopf";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type B<T extends Block["typ"]> = Extract<Block, { typ: T }>;

/* ------------------------------ Tipps ------------------------------ */

/**
 * Gestufte Tipps: „💡 Tipp 1“ → „Tipp 2“ … Meldet, wie viele aufgedeckt sind.
 * angebot: „Tipp im richtigen Moment“ (Schalter „mitdenken“, components/mitdenken/TippAngebot.tsx) – ohne bleibt alles wie vorher.
 */
export function Tipps({ tipps, anzahl, setAnzahl, ersetzen, angebot }: { tipps: string[]; anzahl: number; setAnzahl: (n: number) => void; ersetzen?: (t: string) => string; angebot?: AngebotInfo }) {
  const anker = useRef<HTMLDivElement>(null);
  const tx = TEXTE[useSprache()].lernhilfen;
  const liste = tipps.filter((t) => t.trim());
  if (!liste.length) return null;
  return (
    <div className="bk-tipps" ref={anker}>
      {liste.slice(0, anzahl).map((t, i) => (
        <div key={i} className="bk-tipp" role="note">
          <b>{tx.tipp(i + 1)}</b> <Md text={ersetzen ? ersetzen(t) : t} inline />
        </div>
      ))}
      {angebot && <TippAngebot angebot={angebot} anzahl={anzahl} gesamt={liste.length} zeigen={() => setAnzahl(anzahl + 1)} anker={anker} />}
      {anzahl < liste.length && (
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            if (angebot) angebotZurueckziehen(angebot.id);
            setAnzahl(anzahl + 1);
          }}
        >
          💡 {anzahl === 0 ? tx.tippKnopf : tx.nochTipp} ({anzahl + 1}/{liste.length})
        </button>
      )}
    </div>
  );
}

/* ------------------------------ Foto der Rechnung ------------------------------ */

/** Foto im Browser verkleinern (lange Seite höchstens 1600 px, JPEG) – spart Zeit, Datenvolumen und KI-Kosten */
async function verkleinern(datei: File): Promise<Blob> {
  const bild = await createImageBitmap(datei);
  const faktor = Math.min(1, 1600 / Math.max(bild.width, bild.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bild.width * faktor);
  canvas.height = Math.round(bild.height * faktor);
  canvas.getContext("2d")!.drawImage(bild, 0, 0, canvas.width, canvas.height);
  bild.close();
  for (const q of [0.82, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size < 900_000) return blob;
  }
  throw new Error("zu groß");
}

/** „📷 Meine Rechnung prüfen“: Foto aufnehmen oder wählen, die KI findet den ersten Fehler. Nur mit Quelle (Lernseite/Set). */
export function FotoPruefen({ blockId, nr, werte }: { blockId: string; nr: number; werte?: Record<string, number> }) {
  const { quelle, pruefung, abgegeben } = useUebung();
  const eingabe = useRef<HTMLInputElement>(null);
  const [laeuft, starten] = useTransition();
  const [erg, setErg] = useState<FotoErgebnis | null>(null);
  const t = TEXTE[useSprache()].lernhilfen;
  const m = useMeldung();
  if (!quelle || (pruefung && !abgegeben)) return null;
  return (
    <div className="bk-foto">
      <input
        ref={eingabe}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        aria-label={t.fotoLabel}
        onChange={(e) => {
          const datei = e.target.files?.[0];
          e.target.value = "";
          if (!datei) return;
          starten(async () => {
            setErg(null);
            try {
              const f = new FormData();
              f.set("quelle", quelle);
              f.set("blockId", blockId);
              f.set("nr", String(nr));
              f.set("werte", JSON.stringify(werte ?? {}));
              f.set("bild", await verkleinern(datei), "rechnung.jpg");
              setErg(await rechnungPruefen(f));
            } catch {
              setErg({ ok: false, text: t.fotoFehler });
            }
          });
        }}
      />
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => eingabe.current?.click()} title={t.fotoTitel}>
        {laeuft ? t.kiSchaut : t.rechnungPruefen}
      </button>
      {erg && (
        <div className={`bk-erklaerung bk-foto-ergebnis ${erg.status ?? "fehler"}`} role="status">
          {erg.ok ? (
            <>
              <b>{erg.status === "richtig" ? t.siehtRichtig : erg.status === "fehler" ? t.einFehler : erg.status === "unlesbar" ? t.schwerLesbar : t.passtNicht}</b>
              {erg.stelle && erg.status === "fehler" && <p style={{ margin: "4px 0" }}>{erg.stelle}</p>}
              <Md text={erg.text} kiAntwort />
              {erg.status === "fehler" && <small className="leise">{t.imFehlerheft}</small>}
            </>
          ) : (
            <span>
              {m(erg.text)}
              <KiZustimmenLink text={erg.text} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Übungsaufgaben ------------------------------ */

/** Übungsaufgaben: Tipps, Lösung aufklappen, dann selbst sagen „hatte ich richtig/falsch“ (→ Fehlerheft) */
export function Aufgaben({ b }: { b: B<"aufgaben"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const [tipps, setTipps] = useState<Record<number, number>>({});
  const [offen, setOffen] = useState<Record<number, boolean>>({});
  const [selbst, setSelbst] = useState<Record<number, boolean>>({});
  const t = TEXTE[useSprache()].lernhilfen;
  const loesungZeigen = !pruefung || abgegeben;
  return (
    <section className="bk-aufgaben">
      {b.titel && <h3>{b.titel}</h3>}
      <ol>
        {b.aufgaben.map((a, i) => (
          <li key={i}>
            <Md text={a.frage} />
            {loesungZeigen && <Tipps tipps={a.tipps ?? []} anzahl={tipps[i] ?? 0} setAnzahl={(n) => setTipps((x) => ({ ...x, [i]: n }))} angebot={{ id: `${b.id}:${i}`, geloest: Boolean(offen[i]) || selbst[i] !== undefined }} />}
            {loesungZeigen && a.loesung.trim() && (
              <details onToggle={(e) => setOffen((x) => ({ ...x, [i]: (e.target as HTMLDetailsElement).open }))}>
                <summary>{t.loesungAnzeigen}</summary>
                <Md text={a.loesung} />
              </details>
            )}
            {melden && !pruefung && offen[i] && (
              <div className="reihe bk-selbst" style={{ gap: 8 }}>
                {selbst[i] === undefined ? (
                  <>
                    <span className="leise klein">{t.hattestDu}</span>
                    {[true, false].map((ok) => (
                      <button
                        key={String(ok)}
                        type="button"
                        className="knopf geist klein"
                        onClick={() => {
                          setSelbst((x) => ({ ...x, [i]: ok }));
                          melden({ blockId: b.id, nr: i, typ: b.typ, frage: a.frage, deine: ok ? "richtig (selbst eingeschätzt)" : "falsch (selbst eingeschätzt)", loesung: a.loesung.slice(0, 2000), richtig: ok, tipps: tipps[i] ?? 0 });
                        }}
                      >
                        {ok ? t.richtig : t.nochNicht}
                      </button>
                    ))}
                  </>
                ) : (
                  <span className="leise klein">{selbst[i] ? t.super : t.insFehlerheft}</span>
                )}
              </div>
            )}
            <FotoPruefen blockId={b.id} nr={i} />
            <SchrittLoesenBeiAufgabe blockId={b.id} nr={i} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------ Rechnen: Anpassen-Modus ------------------------------ */

const STUFEN = [0.34, 0.67, 1];

/** Variablen für eine Stufe: kleinerer Zahlenbereich, auf Stufe 1 möglichst ganze Zahlen */
function stufenVariablen(variablen: Variable[], stufe: number): Variable[] {
  return variablen.map((v) => {
    const max = v.min + (v.max - v.min) * STUFEN[stufe - 1];
    const schritt = stufe === 1 && v.schritt < 1 && max - v.min >= 3 ? 1 : v.schritt;
    return { ...v, max: Math.max(v.min, max), schritt };
  });
}

/**
 * Eine Aufgabe nach der anderen; zwei richtig hintereinander → Stufe höher (größere, krummere Zahlen),
 * falsch → Stufe niedriger. Ergebnisse gehen ins Fehlerheft wie beim normalen Rechnen.
 */
export function RechnenAnpassen({ b, beenden }: { b: B<"rechnen">; beenden: () => void }) {
  const { melden } = useUebung();
  const [stufe, setStufe] = useState(1);
  const [serie, setSerie] = useState(0);
  const [nr, setNr] = useState(0);
  const [runde, setRunde] = useState(0);
  const [eingabe, setEingabe] = useState("");
  const [tipps, setTipps] = useState(0);
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string } | null>(null);
  const [geschafft, setGeschafft] = useState({ richtig: 0, gesamt: 0 });
  const t = TEXTE[useSprache()].lernhilfen;
  const a = b.aufgaben[nr % b.aufgaben.length];
  const werte = useMemo(() => zufallsWerte(stufenVariablen(a.variablen, stufe), zufallsGenerator(`${b.id}:${nr}:a${runde}:${stufe}`)), [a, b.id, nr, runde, stufe]);
  let richtig: number | null = null;
  try {
    richtig = auswerten(a.ergebnis, werte);
  } catch {}

  const pruefen = () => {
    const x = eingabeLesen(eingabe);
    const ok = x !== null && richtig !== null && stimmt(x, richtig, a.stellen);
    melden?.({ blockId: b.id, nr: nr % b.aufgaben.length, variante: true, typ: b.typ, frage: einsetzen(a.frage, werte, a.stellen), deine: eingabe, loesung: richtig === null ? "?" : `${zahlText(richtig, a.stellen)}${a.einheit ? ` ${a.einheit}` : ""}`, richtig: ok, tipps });
    setGeschafft((g) => ({ richtig: g.richtig + (ok ? 1 : 0), gesamt: g.gesamt + 1 }));
    if (ok) {
      const neu = serie + 1;
      if (neu >= 2 && stufe < 3) {
        setErgebnis({ ok, text: t.stufeHoeher(stufe + 1) });
        setStufe(stufe + 1);
        setSerie(0);
      } else {
        setErgebnis({ ok, text: stufe === 3 && neu >= 2 ? t.hoechsteStufe : t.richtigAusruf });
        setSerie(neu);
      }
    } else {
      setErgebnis({ ok, text: t.leiderNicht(`${richtig === null ? "?" : zahlText(richtig, a.stellen)}${a.einheit ? ` ${a.einheit}` : ""}`, stufe > 1 ? stufe - 1 : null) });
      setStufe(Math.max(1, stufe - 1));
      setSerie(0);
    }
  };
  const weiter = () => {
    setNr((n) => n + 1);
    setRunde((r) => r + 1);
    setEingabe("");
    setTipps(0);
    setErgebnis(null);
  };
  return (
    <div className="bk-anpassen stapel" style={{ gap: 10 }}>
      <div className="reihe" style={{ justifyContent: "space-between" }}>
        <span className="bk-stufe" aria-label={t.stufeVon(stufe)}>
          {t.stufe} {[1, 2, 3].map((s) => (
            <span key={s} className={`bk-stufe-punkt${s <= stufe ? " an" : ""}`} aria-hidden>
              ●
            </span>
          ))}
        </span>
        <span className="leise klein">
          {t.richtigVon(geschafft.richtig, geschafft.gesamt)}
        </span>
      </div>
      <Md text={einsetzen(a.frage, werte, a.stellen)} />
      <Tipps tipps={a.tipps ?? []} anzahl={tipps} setAnzahl={setTipps} ersetzen={(t) => einsetzen(t, werte, a.stellen)} angebot={{ id: `${b.id}:anpassen:${nr}`, eingabe, geloest: Boolean(ergebnis) }} />
      <form
        className="reihe"
        style={{ gap: 8, alignItems: "center" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (ergebnis) weiter();
          else if (eingabe.trim()) pruefen();
        }}
      >
        <input
          className={`eingabe bk-zahl${ergebnis ? (ergebnis.ok ? " richtig" : " falsch") : ""}`}
          inputMode="decimal"
          value={eingabe}
          readOnly={Boolean(ergebnis)}
          onChange={(e) => setEingabe(e.target.value)}
          aria-label={t.ergebnis}
          placeholder={t.ergebnis}
          autoFocus
        />
        {a.einheit && <span>{a.einheit}</span>}
        <button type="submit" className="knopf klein" disabled={!ergebnis && !eingabe.trim()}>
          {ergebnis ? t.naechsteAufgabe : t.pruefen}
        </button>
      </form>
      {ergebnis && (
        <div className="bk-erklaerung" role="status">
          <b>{ergebnis.text}</b>
          {!ergebnis.ok && richtig !== null && <WarumFalsch frage={einsetzen(a.frage, werte, a.stellen)} deine={eingabe} richtig={zahlText(richtig, a.stellen)} formel={a.ergebnis} werte={werte} stellen={a.stellen} />}
          {!ergebnis.ok && a.loesung.trim() && <Md text={einsetzen(a.loesung, werte, a.stellen)} />}
        </div>
      )}
      <FotoPruefen blockId={b.id} nr={nr % b.aufgaben.length} werte={werte} />
      <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={beenden}>
        {t.zurueckZuAllen}
      </button>
    </div>
  );
}

/* ------------------------------ Schreibaufgabe ------------------------------ */

export function Schreiben({ b }: { b: B<"schreiben"> }) {
  const { quelle, pruefung, abgegeben } = useUebung();
  const [text, setText] = useState("");
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [korrektur, setKorrektur] = useState<Korrektur | null>(null);
  const id = useId();
  const t = TEXTE[useSprache()].lernhilfen;
  const m = useMeldung();
  const woerter = text.split(/\s+/).filter(Boolean).length;
  const zuWenig = b.minWoerter > 0 && woerter < b.minWoerter;
  const zuViel = b.maxWoerter > 0 && woerter > b.maxWoerter;
  const darfKorrigieren = Boolean(quelle) && (!pruefung || abgegeben);
  return (
    <section className="bk-uebung bk-schreiben">
      <h3>{b.titel || t.schreibaufgabe}</h3>
      <Md text={b.auftrag} />
      <p className="leise klein" style={{ margin: 0 }}>
        {b.sprache ? t.aufSprache(b.sprache) : ""}
        {b.minWoerter || b.maxWoerter ? t.woerterSpanne(b.minWoerter, b.maxWoerter) : ""}
        {b.kriterien.length > 0 && t.bewertet(b.kriterien.join(", "))}
      </p>
      <textarea
        id={id}
        className="eingabe"
        rows={8}
        maxLength={12_000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        lang={sprachCode(b.sprache)}
        spellCheck={false}
        aria-label={t.deinText}
        placeholder={b.sprache ? t.deinTextAuf(b.sprache) : t.deinTextPunkte}
      />
      <div className="reihe" style={{ gap: 10, justifyContent: "space-between" }}>
        <span className={`klein ${zuWenig || zuViel ? "bk-woerter-warn" : "leise"}`}>
          {t.woerter(woerter)}{zuWenig ? t.nochBis(b.minWoerter - woerter, b.minWoerter) : zuViel ? t.zuLang(b.maxWoerter) : ""}
        </span>
        {darfKorrigieren && (
          <button
            type="button"
            className="knopf klein"
            disabled={laeuft || woerter < 10}
            onClick={() =>
              starten(async () => {
                setMeldung(null);
                const r = await textKorrigieren(quelle!, b.id, text);
                if (r.ok && r.korrektur) setKorrektur(r.korrektur);
                else setMeldung(r.text);
              })
            }
          >
            {laeuft ? t.kiKorrigiert : korrektur ? t.nochmalKorrigieren : t.korrigieren}
          </button>
        )}
      </div>
      {darfKorrigieren && (
        <span className="leise klein">
          {t.tutorFrage}{quelle?.startsWith("seite:") ? t.lehrkraftSieht : ""}
        </span>
      )}
      {meldung && (
        <p className="meldung fehler klein" role="alert">
          {m(meldung)}
          <KiZustimmenLink text={meldung} />
        </p>
      )}
      {korrektur && <KorrekturAnzeige k={korrektur} />}
    </section>
  );
}

function sprachCode(sprache: string) {
  const s = sprache.toLowerCase();
  return s.startsWith("span") ? "es" : s.startsWith("engl") ? "en" : s.startsWith("franz") ? "fr" : s.startsWith("ital") ? "it" : s.startsWith("lat") ? "la" : "de";
}

/** Ergebnis der Korrektur: Punkte je Kriterium, Fehler, Gesamteindruck, verbesserte Fassung (auch für die Lehrkraft) */
export function KorrekturAnzeige({ k }: { k: Korrektur }) {
  const t = TEXTE[useSprache()].lernhilfen;
  return (
    <div className="bk-korrektur stapel" style={{ gap: 12 }} role="status">
      <div className="reihe" style={{ justifyContent: "space-between" }}>
        <b>
          {t.punkteVon(k.punkte, k.maxPunkte)}
        </b>
        <span className="leise klein">{t.woerter(k.woerter)}</span>
      </div>
      <ul className="bk-kriterien">
        {k.kriterien.map((x) => (
          <li key={x.name}>
            <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
              <span>{x.name}</span>
              <span className="leise klein">
                {x.punkte}/3 · {t.punkteText[x.punkte]}
              </span>
            </div>
            <div className="bk-balken" aria-hidden>
              <span style={{ width: `${(x.punkte / 3) * 100}%` }} />
            </div>
            {x.kommentar && <small className="leise">{x.kommentar}</small>}
          </li>
        ))}
      </ul>
      <Md text={k.gesamteindruck} kiAntwort />
      {k.fehler.length > 0 && (
        <details open>
          <summary>
            <b>{t.fehlerZumVerbessern(k.fehler.length)}</b>
          </summary>
          <ol className="bk-fehlerliste">
            {k.fehler.map((f, i) => (
              <li key={i}>
                <span className="bk-falsch">{f.original}</span> → <span className="bk-richtig">{f.korrektur}</span>
                {istFehlerart(f.art) && <span className="abzeichen grau klein">{FEHLERARTEN[f.art].name}</span>}
                <br />
                <small className="leise">{f.erklaerung}</small>
              </li>
            ))}
          </ol>
        </details>
      )}
      {k.verbessert && (
        <details>
          <summary>{t.verbessert}</summary>
          <p style={{ whiteSpace: "pre-wrap" }}>{k.verbessert}</p>
        </details>
      )}
    </div>
  );
}

/* ------------------------------ Funktion mit Schiebereglern ------------------------------ */

const FARBEN = ["var(--accent)", "var(--pi)", "var(--good)"];
const W = 400;
const H = 280;

/** schöne Gitterweite: 1, 2, 5, 10 … so dass etwa 8–12 Linien entstehen */
function gitter(spanne: number) {
  const roh = spanne / 10;
  const p = 10 ** Math.floor(Math.log10(roh));
  return [1, 2, 5, 10].map((f) => f * p).find((x) => x >= roh) ?? roh;
}

/**
 * Bei einer linearen Funktion (k·x + d) mit den aktuellen Reglerwerten: Punkt (0 | d) und Steigungsdreieck
 * (1 nach rechts, k nach oben/unten). Nur im Tutor (marken), Lernseiten bleiben wie gehabt.
 */
function lineareMarken(term: string, werte: Record<string, number>, bereich: { xMin: number; xMax: number; yMin: number; yMax: number }) {
  const f = (x: number) => {
    try {
      return auswerten(term, { ...werte, x });
    } catch {
      return Number.NaN;
    }
  };
  const d = f(0);
  const k = f(1) - d;
  if (!Number.isFinite(d) || !Number.isFinite(k)) return null;
  const toleranz = 1e-6 * Math.max(1, Math.abs(k), Math.abs(d));
  if (![-2.5, 3.7, 7.1].every((x) => Math.abs(f(x) - (k * x + d)) < toleranz)) return null;
  const drin = (x: number, y: number) => x >= bereich.xMin && x <= bereich.xMax && y >= bereich.yMin && y <= bereich.yMax;
  const x0 = Math.abs(k) < 1e-9 ? null : ([1, 0, 2, -1, -2, 3].find((x) => drin(x, k * x + d) && drin(x + 1, k * (x + 1) + d)) ?? null);
  return { k, d, x0, dZeigen: drin(0, d) };
}

export function Funktion({ b, marken = false }: { b: B<"funktion">; marken?: boolean }) {
  const start = useMemo(() => Object.fromEntries(b.regler.map((r) => [r.name, r.start])), [b.regler]);
  const [werte, setWerte] = useState<Record<string, number>>(start);
  const tx = TEXTE[useSprache()].lernhilfen;
  const { xMin, xMax, yMin, yMax } = b;
  const sx = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
  const sy = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;
  const gx = gitter(xMax - xMin);
  const gy = gitter(yMax - yMin);
  const linien = (min: number, max: number, g: number) => {
    const aus: number[] = [];
    for (let v = Math.ceil(min / g) * g; v <= max + 1e-9 && aus.length < 60; v += g) aus.push(Math.round(v * 1e9) / 1e9);
    return aus;
  };
  const pfade = b.terme.map((t) => {
    let d = "";
    let zuletzt: number | null = null;
    const n = 400;
    for (let i = 0; i <= n; i++) {
      const x = xMin + ((xMax - xMin) * i) / n;
      let y: number | null = null;
      try {
        y = auswerten(t.term, { ...werte, x });
      } catch {
        y = null;
      }
      // Lücke bei undefinierten Stellen oder Sprüngen weit aus dem Bild (z. B. 1/x)
      if (y === null || !Number.isFinite(y) || Math.abs(y) > 1e6 || (zuletzt !== null && Math.abs(y - zuletzt) > (yMax - yMin) * 3)) {
        zuletzt = null;
        continue;
      }
      const py = Math.max(-H, Math.min(2 * H, sy(y)));
      d += `${zuletzt === null ? "M" : "L"}${sx(x).toFixed(1)},${py.toFixed(1)}`;
      zuletzt = y;
    }
    return d;
  });
  // Parameter einsetzen: positive Werte ohne Klammer, negative in Klammern
  const lin = marken && b.terme.length === 1 ? lineareMarken(b.terme[0].term, werte, { xMin, xMax, yMin, yMax }) : null;
  const anzeige = (term: string) => term.replace(/\b([a-wyz])\b/g, (m) => (m in werte ? (werte[m] < 0 ? `(${zahlText(werte[m], 3)})` : zahlText(werte[m], 3)) : m)).replace(/\*/g, "·");
  return (
    <section className="bk-uebung bk-funktion">
      <h3>{b.titel || tx.funktion}</h3>
      {b.text.trim() && <Md text={b.text} />}
      <svg viewBox={`0 0 ${W} ${H}`} className="bk-graph" role="img" aria-label={tx.graph(`${b.terme.map((t) => `${t.name || "f"}(x) = ${anzeige(t.term)}`).join("; ")}`)}>
        {linien(xMin, xMax, gx).map((x) => (
          <line key={`x${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={H} className="bk-gitter" />
        ))}
        {linien(yMin, yMax, gy).map((y) => (
          <line key={`y${y}`} x1={0} x2={W} y1={sy(y)} y2={sy(y)} className="bk-gitter" />
        ))}
        {yMin <= 0 && yMax >= 0 && <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} className="bk-achse" />}
        {xMin <= 0 && xMax >= 0 && <line x1={sx(0)} x2={sx(0)} y1={0} y2={H} className="bk-achse" />}
        {linien(xMin, xMax, gx)
          .filter((x) => x !== 0 && sx(x) > 14 && sx(x) < W - 14)
          .map((x) => (
            <text key={`tx${x}`} x={sx(x)} y={Math.min(H - 4, Math.max(12, sy(0) + 13))} className="bk-zahl-text" textAnchor="middle">
              {zahlText(x, 3)}
            </text>
          ))}
        {linien(yMin, yMax, gy)
          .filter((y) => y !== 0 && sy(y) > 12 && sy(y) < H - 8)
          .map((y) => (
            <text key={`ty${y}`} x={Math.min(W - 4, Math.max(4, sx(0) + 4))} y={sy(y) + 4} className="bk-zahl-text">
              {zahlText(y, 3)}
            </text>
          ))}
        {pfade.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={FARBEN[i % FARBEN.length]} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        ))}
        {lin && lin.x0 !== null && (
          <g>
            <path d={`M${sx(lin.x0)},${sy(lin.k * lin.x0 + lin.d)} H${sx(lin.x0 + 1)} V${sy(lin.k * (lin.x0 + 1) + lin.d)}`} className="tz-marke-k" />
            <text x={(sx(lin.x0) + sx(lin.x0 + 1)) / 2} y={sy(lin.k * lin.x0 + lin.d) + (lin.k > 0 ? 15 : -7)} textAnchor="middle" className="tz-marke-text" fill="var(--diagramm)">
              1
            </text>
            <text x={sx(lin.x0 + 1) + 6} y={(sy(lin.k * lin.x0 + lin.d) + sy(lin.k * (lin.x0 + 1) + lin.d)) / 2 + 4} className="tz-marke-text" fill="var(--diagramm)">
              k = {zahlText(lin.k, 3)}
            </text>
          </g>
        )}
        {lin && lin.dZeigen && (
          <g>
            <circle cx={sx(0)} cy={sy(lin.d)} r={5} className="tz-marke-d" />
            <text x={sx(0) - 8} y={sy(lin.d) - 8} textAnchor="end" className="tz-marke-text" fill="var(--pi)">
              d = {zahlText(lin.d, 3)}
            </text>
          </g>
        )}
      </svg>
      <ul className="bk-terme">
        {b.terme.map((t, i) => (
          <li key={i} className="mono">
            <span className="bk-farbpunkt" style={{ background: FARBEN[i % FARBEN.length] }} aria-hidden />
            {t.name || "f"}(x) = {anzeige(t.term)}
          </li>
        ))}
      </ul>
      {b.regler.length > 0 && (
        <div className="bk-regler">
          {b.regler.map((r) => (
            <label key={r.name} className="bk-regler-zeile">
              <span className="mono">
                {r.name} = <b>{zahlText(werte[r.name] ?? r.start, 3)}</b>
              </span>
              <input type="range" min={r.min} max={r.max} step={r.schritt} value={werte[r.name] ?? r.start} onChange={(e) => setWerte((w) => ({ ...w, [r.name]: Number(e.target.value) }))} aria-label={tx.parameter(r.name)} />
            </label>
          ))}
          <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => setWerte(start)}>
            {tx.zuruecksetzen}
          </button>
        </div>
      )}
    </section>
  );
}
