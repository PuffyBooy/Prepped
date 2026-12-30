"use client";
import Auswahl from "@/components/Auswahl";
import { useEffect, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { ARTEN, ARTEN_LISTE, STANDARD_GEWICHTE, eintraegeLesen, rechnen, type NotenArt, type NotenEintrag } from "@/lib/notenrechner-rechnen";
import { NOTE_TEXT, noteAusPunkten, schluesselPruefen, schluesselTabelle, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";
import { TEXTE as APP } from "@/app/uebungen/notenrechner/texte";
import { noteName, noteText, zahl } from "@/app/uebungen/texte";
import { TEXTE } from "./texte";

/** localStorage: nur in diesem Browser, nie am Server (die Seite ist ohne Login) */
const SPEICHER = "prepped_notenrechner_oeffentlich";
type Stand = { max: number; punkte: number | null; schluessel: number[]; eintraege: NotenEintrag[]; ziel: number; halbe: boolean };
const START: Stand = { max: 48, punkte: null, schluessel: [...STANDARD_SCHLUESSEL], eintraege: [], ziel: 2, halbe: true };

function lesen(): Stand {
  try {
    const roh = JSON.parse(localStorage.getItem(SPEICHER) ?? "null") as Partial<Stand> | null;
    if (!roh) return START;
    const max = Number(roh.max);
    const punkte = roh.punkte === null || roh.punkte === undefined ? null : Number(roh.punkte);
    const ziel = Number(roh.ziel);
    return {
      max: Number.isFinite(max) && max >= 1 && max <= 1000 ? Math.round(max) : START.max,
      punkte: punkte !== null && Number.isFinite(punkte) && punkte >= 0 ? punkte : null,
      schluessel: schluesselPruefen(roh.schluessel) ?? START.schluessel,
      eintraege: eintraegeLesen(roh.eintraege),
      ziel: [1, 2, 3, 4].includes(ziel) ? ziel : START.ziel,
      halbe: typeof roh.halbe === "boolean" ? roh.halbe : START.halbe,
    };
  } catch {
    return START;
  }
}

/**
 * Öffentlicher Notenrechner (app/notenrechner/page.tsx): (1) Punkte → Note 1–5 mit einstellbarem Schlüssel,
 * (2) „Welche Note brauchst du noch?“ mit derselben Rechnung wie in der App (lib/notenrechner-rechnen.ts).
 */
export default function OeffentlicherRechner() {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const a = APP[sprache];
  const komma = (x: number, stellen?: number) => zahl(x, sprache, stellen);
  const artName = (x: NotenArt) => (a.arten ? a.arten[x].name : ARTEN[x].name);

  const [stand, setStand] = useState<Stand>(START);
  const [geladen, setGeladen] = useState(false);
  // Eingabefelder des Schlüssels als Text (auch halb getippte Werte), gültig wird erst ein fallender Schlüssel
  const [felder, setFelder] = useState<string[]>(START.schluessel.map(String));
  const [maxFeld, setMaxFeld] = useState(String(START.max));
  const [punkteFeld, setPunkteFeld] = useState("");
  const [art, setArt] = useState<NotenArt>("sa");
  const [note, setNote] = useState(2);

  useEffect(() => {
    const s = lesen();
    // erst nach dem Laden im Browser (localStorage gibt es am Server nicht)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStand(s);
    setFelder(s.schluessel.map(String));
    setMaxFeld(String(s.max));
    setPunkteFeld(s.punkte === null ? "" : String(s.punkte));
    setGeladen(true);
  }, []);

  useEffect(() => {
    if (!geladen) return;
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(stand));
    } catch {
      /* privater Modus: dann eben nicht merken */
    }
  }, [stand, geladen]);

  const neu = (x: Partial<Stand>) => setStand((s) => ({ ...s, ...x }));
  const schluesselFalsch = schluesselPruefen(felder.map((f) => Number(f))) === null;
  const vorlage = t.punkte.vorlagen.findIndex((v) => v.werte.every((w, i) => w === stand.schluessel[i]));

  // Punktestufe: halbe Punkte (Grenze auf den nächsten halben Punkt aufgerundet) oder ganze Punkte
  const schritt = stand.halbe ? 0.5 : 1;
  const zuViel = stand.punkte !== null && stand.punkte > stand.max;
  const note1 = stand.punkte !== null && !zuViel ? noteAusPunkten(stand.punkte, stand.max, stand.schluessel, schritt) : null;
  const tabelle = schluesselTabelle(stand.max, stand.schluessel, schritt);
  const pkt = (x: number) => komma(x, x % 1 ? 1 : 0);

  const roh = rechnen(stand.eintraege, stand.ziel, STANDARD_GEWICHTE, { punkteMax: stand.max, schluessel: stand.schluessel });
  const r = a.satz ? { ...roh, ...a.satz(roh, stand.ziel, { punkteMax: stand.max, schluessel: stand.schluessel }) } : roh;

  return (
    <div className="o-nr" data-test="oeffentlicher-notenrechner">
      <section className="o-nr-karte" aria-labelledby="nr-t1">
        <h2 id="nr-t1">{t.punkte.titel}</h2>
        <div className="o-nr-zeile">
          <div className="o-feld">
            <label htmlFor="nr-punkte">{t.punkte.erreicht}</label>
            <input
              id="nr-punkte"
              className="o-eingabe"
              type="number"
              inputMode="decimal"
              min={0}
              max={stand.max}
              step={schritt}
              value={punkteFeld}
              onChange={(e) => {
                setPunkteFeld(e.target.value);
                const p = e.target.value === "" ? null : Number(e.target.value);
                neu({ punkte: p !== null && Number.isFinite(p) && p >= 0 ? p : null });
              }}
            />
          </div>
          <div className="o-feld">
            <label htmlFor="nr-max">{t.punkte.max}</label>
            <input
              id="nr-max"
              className="o-eingabe"
              type="number"
              inputMode="numeric"
              min={1}
              max={1000}
              value={maxFeld}
              onChange={(e) => {
                setMaxFeld(e.target.value);
                const m = Math.round(Number(e.target.value));
                if (Number.isFinite(m) && m >= 1 && m <= 1000) neu({ max: m });
              }}
            />
          </div>
        </div>
        <label className="o-nr-halbe">
          <input type="checkbox" checked={stand.halbe} onChange={(e) => neu({ halbe: e.target.checked })} /> {t.punkte.halbe}
          <small className="o-nr-leise"> {t.punkte.halbeHinweis}</small>
        </label>

        <fieldset className="o-nr-schluessel">
          <legend>{t.punkte.schluessel}</legend>
          <div className="o-feld">
            <label htmlFor="nr-vorlage">{t.punkte.vorlage}</label>
            <Auswahl
              id="nr-vorlage"
              className="o-eingabe"
              value={vorlage < 0 ? "eigen" : String(vorlage)}
              onChange={(e) => {
                const v = t.punkte.vorlagen[Number(e.target.value)];
                if (!v) return;
                neu({ schluessel: [...v.werte] });
                setFelder(v.werte.map(String));
              }}
            >
              {t.punkte.vorlagen.map((v, i) => (
                <option key={v.name} value={i}>
                  {v.name}
                </option>
              ))}
              <option value="eigen" disabled={vorlage >= 0}>
                {t.punkte.eigener}
              </option>
            </Auswahl>
            <small className="o-nr-leise">{t.punkte.beispielHinweis}</small>
          </div>
          <div className="o-nr-grenzen">
            {[0, 1, 2, 3].map((i) => (
              <div className="o-feld" key={i}>
                <label htmlFor={`nr-ab-${i + 1}`}>{t.punkte.ab(`${i + 1} · ${noteText(i + 1, sprache)}`)}</label>
                <input
                  id={`nr-ab-${i + 1}`}
                  className="o-eingabe"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  value={felder[i]}
                  aria-invalid={schluesselFalsch || undefined}
                  aria-describedby={schluesselFalsch ? "nr-falsch" : undefined}
                  onChange={(e) => {
                    const f = felder.map((x, j) => (j === i ? e.target.value : x));
                    setFelder(f);
                    const s = schluesselPruefen(f.map((x) => Number(x)));
                    if (s) neu({ schluessel: s });
                  }}
                />
              </div>
            ))}
          </div>
          {schluesselFalsch && (
            <p className="o-nr-fehler" id="nr-falsch" role="alert">
              {t.punkte.falsch}
            </p>
          )}
        </fieldset>

        <div className="o-nr-aus" aria-live="polite" data-test="nr-note">
          <span className="o-nr-klein">{t.punkte.ergebnis}</span>
          {note1 !== null && stand.punkte !== null ? (
            <p>
              <b className="o-nr-zahl" data-note={note1}>
                {note1}
              </b>
              <span>{t.punkte.ergebnisSatz(komma(stand.punkte, stand.punkte % 1 ? 1 : 0), String(stand.max), note1, noteText(note1, sprache))}</span>
            </p>
          ) : zuViel && stand.punkte !== null ? (
            <p className="o-nr-fehler" role="alert">
              {t.punkte.zuViel(pkt(stand.punkte), String(stand.max))}
            </p>
          ) : (
            <p className="o-nr-leise">{t.punkte.keine}</p>
          )}
        </div>

        <table className="o-nr-tabelle">
          <caption>
            {t.punkte.tabelle} · {stand.max}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t.punkte.tabelleNote}</th>
              <th scope="col">{t.punkte.tabellePunkte}</th>
              <th scope="col">{t.punkte.tabelleProzent}</th>
            </tr>
          </thead>
          <tbody>
            {tabelle.map((z) => (
              <tr key={z.note} aria-current={z.note === note1 ? "true" : undefined}>
                <th scope="row">
                  {z.note} · {sprache === "de" ? NOTE_TEXT[z.note] : noteText(z.note, sprache)}
                </th>
                <td>{z.bis < z.von ? "–" : `${pkt(z.von)} ${t.punkte.bis} ${pkt(z.bis)}`}</td>
                <td>{z.note < 5 ? `${z.prozent} %` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="o-nr-karte" aria-labelledby="nr-t2">
        <h2 id="nr-t2">{t.schnitt.titel}</h2>
        <p className="o-nr-lead">{t.schnitt.lead}</p>
        {stand.eintraege.length === 0 ? (
          <p className="o-nr-leise">{a.leer}</p>
        ) : (
          <ul className="o-nr-chips" aria-label={a.bisherigeNoten}>
            {stand.eintraege.map((e, i) => (
              <li key={i} className={e.art === "sa" ? "o-nr-sa" : undefined} data-test="nr-eintrag">
                <span>{e.titel || artName(e.art)}</span>
                <b aria-label={a.note(e.note)}>{e.note}</b>
                <button type="button" aria-label={a.entfernen(e.titel || artName(e.art), e.note)} onClick={() => neu({ eintraege: stand.eintraege.filter((_, j) => j !== i) })}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="o-nr-zeile o-nr-neu"
          onSubmit={(e) => {
            e.preventDefault();
            const nr = stand.eintraege.filter((x) => x.art === art).length + 1;
            neu({ eintraege: [...stand.eintraege, { art, note, titel: a.neuerTitel(art, nr, a.arten ? a.arten[art].kurz : ARTEN[art].kurz) }].slice(0, 40) });
          }}
        >
          <div className="o-feld">
            <label htmlFor="nr-art">{a.art}</label>
            <Auswahl id="nr-art" className="o-eingabe" value={art} onChange={(e) => setArt(e.target.value as NotenArt)}>
              {ARTEN_LISTE.map((x) => (
                <option key={x} value={x}>
                  {artName(x)}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="o-feld">
            <label htmlFor="nr-note">{a.noteLabel}</label>
            <Auswahl id="nr-note" className="o-eingabe" value={note} onChange={(e) => setNote(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Auswahl>
          </div>
          <button type="submit" className="o-knopf o-klein">
            {a.dazu}
          </button>
        </form>
        <p className="o-nr-leise">{a.standard}</p>

        <div className="o-nr-aus o-nr-ziel-box" aria-live="polite">
          <div className="o-nr-ziel-kopf">
            <span className="o-nr-klein" id="nr-ziel-label">
              {a.ziel}
            </span>
            <span className="o-nr-ziel" role="group" aria-labelledby="nr-ziel-label">
              {[1, 2, 3, 4].map((z) => (
                <button key={z} type="button" aria-pressed={z === stand.ziel} onClick={() => neu({ ziel: z })} aria-label={a.zielLabel(noteName(z, sprache))}>
                  {z}
                </button>
              ))}
            </span>
          </div>
          {stand.eintraege.length > 0 && r.schnitt !== null && <p className="o-nr-klein">{a.schnitt(komma(r.schnitt))}</p>}
          <p className="o-nr-satz" data-test="nr-satz">
            {r.satz}
          </p>
          <p className="o-nr-zusatz" data-test="nr-zusatz">
            {r.zusatz}
          </p>
          <p className="o-nr-leise">{a.schaetzung}</p>
        </div>
      </section>

      <p className="o-nr-lokal">
        {t.lokal}{" "}
        <button
          type="button"
          className="o-nr-link"
          onClick={() => {
            setStand(START);
            setFelder(START.schluessel.map(String));
            setMaxFeld(String(START.max));
            setPunkteFeld("");
          }}
        >
          {t.zuruecksetzen}
        </button>
      </p>
    </div>
  );
}
