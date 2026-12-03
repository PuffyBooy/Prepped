"use client";
import { useEffect, useRef, useState } from "react";
import Auswahl from "@/components/Auswahl";
import { ARTEN, ARTEN_LISTE, GEWICHT_STUFEN, rechnen, schnittMitSchularbeit, type Gewichte, type NotenArt, type NotenEintrag } from "@/lib/notenrechner-rechnen";
import { komma, NOTE_NAME } from "@/lib/notenschluessel";
import { notenSpeichernAktion } from "./aktionen";

type Start = { eintraege: NotenEintrag[]; gewichte: Gewichte; ziel: number; schluessel: number[] };

/**
 * Notenrechner für ein Fach: Chips je Note (Schularbeiten schwarz, der Rest weiß), Ziel 1–4, der Satz rechnet beim Tippen mit.
 * Gespeichert wird kurz nach jeder Änderung (lib/notenrechner.ts).
 */
export default function Rechner({ fach, fachName, start, probeNote }: { fach: string; fachName: string; start: Start; probeNote: number | null }) {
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

  const r = rechnen(eintraege, ziel, gewichte, { punkteMax, schluessel: start.schluessel });
  const zielName = NOTE_NAME[ziel];

  return (
    <section className="stapel" data-test="notenrechner" data-speichern={stand}>
      <div className="app-kachel">
        <div className="app-kachel-kopf">
          <h2>Bisher in {fachName}</h2>
          <span className="leise klein">{r.schnitt === null ? "noch keine Noten" : `Schnitt ${komma(r.schnitt)}`}</span>
        </div>
        {eintraege.length === 0 ? (
          <p className="leise klein" style={{ margin: 0 }}>
            Noch keine Noten. Trag unten ein, was du bisher hast – Schularbeiten, Tests, Mitarbeit, Hausübungen.
          </p>
        ) : (
          <ul className="nr-chips" aria-label="Bisherige Noten" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {eintraege.map((e, i) => (
              <li key={i} className={`nr-chip${e.art === "sa" ? " sa" : ""}`} data-test="nr-eintrag">
                <span>{e.titel || ARTEN[e.art].name}</span>
                <b aria-label={`Note ${e.note}`}>{e.note}</b>
                <button type="button" aria-label={`${e.titel || ARTEN[e.art].name} (${e.note}) entfernen`} onClick={() => setEintraege((x) => x.filter((_, j) => j !== i))}>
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
            setEintraege((x) => [...x, { art, note, titel: art === "sa" ? `${zahl}. SA` : art === "mitarbeit" ? "Mitarbeit" : `${ARTEN[art].kurz} ${zahl}` }].slice(0, 40));
          }}
        >
          <div className="feld">
            <label htmlFor="nr-art">Art</label>
            <Auswahl id="nr-art" className="eingabe schmal" value={art} onChange={(e) => setArt(e.target.value as NotenArt)}>
              {ARTEN_LISTE.map((a) => (
                <option key={a} value={a}>
                  {ARTEN[a].name}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="feld">
            <label htmlFor="nr-note">Note</label>
            <Auswahl id="nr-note" className="eingabe schmal" value={note} onChange={(e) => setNote(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Auswahl>
          </div>
          <button type="submit" className="knopf klein">
            + Note dazu
          </button>
        </form>
        <details>
          <summary className="klein">Gewichtung</summary>
          <div className="reihe" style={{ gap: 12, marginTop: 8 }}>
            {ARTEN_LISTE.map((a) => (
              <label key={a} className="reihe klein" style={{ gap: 6 }}>
                {ARTEN[a].name}
                <Auswahl className="eingabe schmal" value={gewichte[a]} onChange={(e) => setGewichte((g) => ({ ...g, [a]: Number(e.target.value) }))} aria-label={`Gewicht ${ARTEN[a].name}`}>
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
            Standard: Schularbeiten zählen doppelt, alles andere einfach. ×0 = zählt nicht.
          </p>
        </details>
      </div>

      <div className="sticker gerade nr-aus" aria-live="polite">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 10 }}>
          <span className="kicker">Ziel im Zeugnis</span>
          <span className="nr-ziel" role="group" aria-label="Zielnote">
            {[1, 2, 3, 4].map((z) => (
              <button key={z} type="button" aria-pressed={z === ziel} onClick={() => setZiel(z)} aria-label={`Ziel: ${NOTE_NAME[z]}`}>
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
            Punkte auf der Schularbeit
            <input className="eingabe schmal" type="number" min={1} max={200} value={punkteMax} onChange={(e) => setPunkteMax(Math.max(1, Math.min(200, Number(e.target.value) || 48)))} style={{ width: "5.5em" }} />
          </label>
        )}
        {probeNote !== null && (
          <p className="klein" style={{ margin: 0 }} data-test="nr-probe">
            Deine Probeschularbeit war ein <b>{NOTE_NAME[probeNote]}</b>. Schaffst du das bei der echten Schularbeit, kommst du auf einen Schnitt von{" "}
            <b>{komma(schnittMitSchularbeit(eintraege, probeNote, gewichte))}</b>
            {schnittMitSchularbeit(eintraege, probeNote, gewichte) < ziel + 0.5 ? ` – das reicht für den ${zielName}.` : ` – für den ${zielName} fehlt noch etwas.`}
          </p>
        )}
        <p className="ps-hinweis" style={{ margin: 0 }}>
          Nur eine Schätzung. In Österreich legt die Lehrkraft die Note gesamthaft fest (LBVO): Alle Leistungen des Jahres zählen, spätere oft stärker. Einen fixen Durchschnitt gibt es nicht.
        </p>
      </div>
      <span className="leise klein" role="status">
        {stand === "speichert" ? "Wird gespeichert …" : stand === "gespeichert" ? "Gespeichert." : stand === "fehler" ? "Konnte nicht speichern." : ""}
      </span>
    </section>
  );
}
