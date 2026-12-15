"use client";
import { useEffect, useRef, useState } from "react";
import Auswahl from "@/components/Auswahl";
import { ARTEN, ARTEN_LISTE, GEWICHT_STUFEN, rechnen, schnittMitSchularbeit, type Gewichte, type NotenArt, type NotenEintrag } from "@/lib/notenrechner-rechnen";
import { notenSpeichernAktion } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { noteName, zahl } from "../texte";
import { TEXTE } from "./texte";

type Start = { eintraege: NotenEintrag[]; gewichte: Gewichte; ziel: number; schluessel: number[] };

/**
 * Notenrechner für ein Fach: Chips je Note (Schularbeiten schwarz, der Rest weiß), Ziel 1–4, der Satz rechnet beim Tippen mit.
 * Gespeichert wird kurz nach jeder Änderung (lib/notenrechner.ts).
 */
export default function Rechner({ fach, fachName, start, probeNote }: { fach: string; fachName: string; start: Start; probeNote: number | null }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const komma = (x: number, stellen?: number) => zahl(x, sprache, stellen);
  const artName = (a: NotenArt) => (t.arten ? t.arten[a].name : ARTEN[a].name);
  const [eintraege, setEintraege] = useState<NotenEintrag[]>(start.eintraege);
  const [gewichte, setGewichte] = useState<Gewichte>(start.gewichte);
  const [ziel, setZiel] = useState(start.ziel);
  const [art, setArt] = useState<NotenArt>("sa");
  const [note, setNote] = useState(2);
  const [punkteMax, setPunkteMax] = useState(48);
  const [stand, setStand] = useState<"" | "speichert" | "gespeichert" | "fehler">("");
  const erstes = useRef(true);

  // kurz nach jeder Änderung speichern
  useEffect(() => {
    if (erstes.current) {
      erstes.current = false;
      return;
    }
    setStand("speichert");
    const t = setTimeout(() => {
      notenSpeichernAktion(fach, eintraege, gewichte, ziel)
        .then((r) => setStand(r.ok ? "gespeichert" : "fehler"))
        .catch(() => setStand("fehler"));
    }, 500);
    return () => clearTimeout(t);
  }, [fach, eintraege, gewichte, ziel]);

  const roh = rechnen(eintraege, ziel, gewichte, { punkteMax, schluessel: start.schluessel });
  const r = t.satz ? { ...roh, ...t.satz(roh, ziel, { punkteMax, schluessel: start.schluessel }) } : roh;
  const zielName = noteName(ziel, sprache);

  return (
    <section className="stapel" data-test="notenrechner" data-speichern={stand}>
      <div className="app-kachel">
        <div className="app-kachel-kopf">
          <h2>{t.bisher(fachName)}</h2>
          <span className="leise klein">{r.schnitt === null ? t.keineNoten : t.schnitt(komma(r.schnitt))}</span>
        </div>
        {eintraege.length === 0 ? (
          <p className="leise klein" style={{ margin: 0 }}>
            {t.leer}
          </p>
        ) : (
          <ul className="nr-chips" aria-label={t.bisherigeNoten} style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {eintraege.map((e, i) => (
              <li key={i} className={`nr-chip${e.art === "sa" ? " sa" : ""}`} data-test="nr-eintrag">
                <span>{e.titel || artName(e.art)}</span>
                <b aria-label={t.note(e.note)}>{e.note}</b>
                <button type="button" aria-label={t.entfernen(e.titel || artName(e.art), e.note)} onClick={() => setEintraege((x) => x.filter((_, j) => j !== i))}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="nr-neu"
          onSubmit={(e) => {
            e.preventDefault();
            const zahl = eintraege.filter((x) => x.art === art).length + 1;
            setEintraege((x) => [...x, { art, note, titel: t.neuerTitel(art, zahl, t.arten ? t.arten[art].kurz : ARTEN[art].kurz) }].slice(0, 40));
          }}
        >
          <div className="feld">
            <label htmlFor="nr-art">{t.art}</label>
            <Auswahl id="nr-art" className="eingabe schmal" style={{ width: "auto", minWidth: "10.5em" }} value={art} onChange={(e) => setArt(e.target.value as NotenArt)}>
              {ARTEN_LISTE.map((a) => (
                <option key={a} value={a}>
                  {artName(a)}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="feld">
            <label htmlFor="nr-note">{t.noteLabel}</label>
            <Auswahl id="nr-note" className="eingabe schmal" style={{ width: "auto", minWidth: "4.5em" }} value={note} onChange={(e) => setNote(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Auswahl>
          </div>
          <button type="submit" className="knopf klein">
            {t.dazu}
          </button>
        </form>
        <details>
          <summary className="klein">{t.gewichtung}</summary>
          <div className="reihe" style={{ gap: 12, marginTop: 8 }}>
            {ARTEN_LISTE.map((a) => (
              <label key={a} className="reihe klein" style={{ gap: 6 }}>
                {artName(a)}
                <Auswahl className="eingabe schmal" style={{ width: "auto", minWidth: "5em" }} value={gewichte[a]} onChange={(e) => setGewichte((g) => ({ ...g, [a]: Number(e.target.value) }))} aria-label={t.gewicht(artName(a))}>
                  {GEWICHT_STUFEN.map((s) => (
                    <option key={s} value={s}>
                      ×{komma(s, s % 1 ? 1 : 0)}
                    </option>
                  ))}
                </Auswahl>
              </label>
            ))}
          </div>
          <p className="leise klein" style={{ marginTop: 8 }}>
            {t.standard}
          </p>
        </details>
      </div>

      <div className="sticker gerade nr-aus" aria-live="polite">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 10 }}>
          <span className="kicker">{t.ziel}</span>
          <span className="nr-ziel" role="group" aria-label={t.zielnote}>
            {[1, 2, 3, 4].map((z) => (
              <button key={z} type="button" aria-pressed={z === ziel} onClick={() => setZiel(z)} aria-label={t.zielLabel(noteName(z, sprache))}>
                {z}
              </button>
            ))}
          </span>
        </div>
        <p className="nr-satz" data-test="nr-satz">
          {r.satz}
        </p>
        <p className="klein" style={{ margin: 0 }} data-test="nr-zusatz">
          {r.zusatz}
        </p>
        {r.noetig >= 1 && r.noetig <= 4 && (
          <label className="reihe klein leise" style={{ gap: 6 }}>
            {t.punkte}
            <input className="eingabe schmal" type="number" min={1} max={200} value={punkteMax} onChange={(e) => setPunkteMax(Math.max(1, Math.min(200, Number(e.target.value) || 48)))} style={{ width: "5.5em" }} />
          </label>
        )}
        {probeNote !== null && (
          <p className="klein" style={{ margin: 0 }} data-test="nr-probe">
            {t.probe1}<b>{noteName(probeNote, sprache)}</b>{t.probe2}
            <b>{komma(schnittMitSchularbeit(eintraege, probeNote, gewichte))}</b>
            {schnittMitSchularbeit(eintraege, probeNote, gewichte) < ziel + 0.5 ? t.reicht(zielName) : t.fehlt(zielName)}
          </p>
        )}
        <p className="ps-hinweis" style={{ margin: 0 }}>
          {t.schaetzung}
        </p>
      </div>
      <span className="leise klein" role="status">
        {stand === "speichert" ? t.speichert : stand === "gespeichert" ? t.gespeichert : stand === "fehler" ? t.fehler : ""}
      </span>
    </section>
  );
}
