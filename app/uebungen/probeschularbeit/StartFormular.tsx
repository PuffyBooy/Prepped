"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { schluesselPruefen, schluesselTabelle } from "@/lib/notenschluessel";
import { probeNeuAktion } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { noteText } from "../texte";
import { TEXTE } from "./texte";

type Fach = { slug: string; name: string; themen: { id: string; titel: string }[] };
type Pruefung = { id: string; text: string; fach: string; themen: string[]; schluessel: number[] | null };

/** Start: Prüfung (optional) oder Fach + Themen, Dauer, Notenschlüssel (Beispiel / von der Lehrkraft / eigener) */
export default function StartFormular({
  faecher,
  pruefungen,
  eigeneSchluessel,
  standard,
  dauern,
  start,
}: {
  faecher: Fach[];
  pruefungen: Pruefung[];
  eigeneSchluessel: Record<string, number[]>;
  standard: number[];
  dauern: { minuten: number; name: string; aufgaben: number }[];
  start: { fach: string | null; pruefung: string | null };
}) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const router = useRouter();
  const startPruefung = pruefungen.find((p) => p.id === start.pruefung) ?? null;
  const startFach = startPruefung?.fach ?? (faecher.some((f) => f.slug === start.fach) ? start.fach! : faecher[0].slug);
  const schluesselFuer = (fach: string, p: Pruefung | null) => p?.schluessel ?? eigeneSchluessel[fach] ?? standard;
  const [pruefung, setPruefung] = useState<Pruefung | null>(startPruefung);
  const [fach, setFach] = useState(startFach);
  const [themen, setThemen] = useState<string[]>(startPruefung?.themen ?? []);
  const [minuten, setMinuten] = useState(dauern.find((d) => d.minuten === 50)?.minuten ?? dauern[0].minuten);
  const [grenzen, setGrenzen] = useState<string[]>(schluesselFuer(startFach, startPruefung).map(String));
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const fachThemen = faecher.find((f) => f.slug === fach)?.themen ?? [];
  const schluessel = schluesselPruefen(grenzen.map(Number));
  const herkunftArt = pruefung?.schluessel ? "lehrkraft" : eigeneSchluessel[fach] ? "eigen" : "beispiel";
  const herkunft = t.herkunft[herkunftArt];
  const dauer = dauern.find((d) => d.minuten === minuten) ?? dauern[0];
  // grobe Vorschau in Punkten (die echte Summe steht nach dem Bauen fest)
  const vorschauMax = dauer.aufgaben * 4;

  return (
    <form
      className="app-kachel stapel app-formular"
      data-test="probe-start"
      onSubmit={(e) => {
        e.preventDefault();
        setMeldung(null);
        if (!schluessel) {
          setMeldung(t.falscherSchluessel);
          return;
        }
        starten(async () => {
          const r = await probeNeuAktion(fach, themen, minuten, pruefung?.id ?? null, schluessel);
          if (r.ok && r.id) router.push(`/uebungen/probeschularbeit/${r.id}`);
          else setMeldung(r.text);
        });
      }}
    >
      {pruefungen.length > 0 && (
        <div className="feld">
          <label htmlFor="ps-pruefung">{t.pruefung}</label>
          <Auswahl
            className="eingabe"
            id="ps-pruefung"
            value={pruefung?.id ?? ""}
            onChange={(e) => {
              const p = pruefungen.find((x) => x.id === e.target.value) ?? null;
              setPruefung(p);
              if (p) {
                setFach(p.fach);
                setThemen(p.themen);
                setMinuten(dauern.find((d) => d.minuten === 50)?.minuten ?? minuten);
              }
              setGrenzen(schluesselFuer(p?.fach ?? fach, p).map(String));
            }}
          >
            <option value="">{t.keine}</option>
            {pruefungen.map((p) => (
              <option key={p.id} value={p.id}>
                {p.text}
              </option>
            ))}
          </Auswahl>
        </div>
      )}

      <div className="feld">
        <label htmlFor="ps-fach">{t.fach}</label>
        <Auswahl
          className="eingabe"
          id="ps-fach"
          value={fach}
          disabled={Boolean(pruefung)}
          onChange={(e) => {
            setFach(e.target.value);
            setThemen([]);
            setGrenzen(schluesselFuer(e.target.value, null).map(String));
          }}
        >
          {faecher.map((f) => (
            <option key={f.slug} value={f.slug}>
              {f.name}
            </option>
          ))}
        </Auswahl>
      </div>

      <fieldset className="themen-auswahl">
        <legend>{t.themen}</legend>
        {fachThemen.length === 0 && <p className="leise klein">{t.keineThemen}</p>}
        {fachThemen
          .filter((th) => !pruefung || pruefung.themen.includes(th.id))
          .map((th) => (
            <label key={th.id} className="haken">
              <input type="checkbox" name="themen" value={th.id} checked={themen.includes(th.id)} onChange={(e) => setThemen((x) => (e.target.checked ? [...x, th.id] : x.filter((y) => y !== th.id)))} />
              <span>{th.titel}</span>
            </label>
          ))}
      </fieldset>

      <fieldset className="stapel" style={{ border: 0, padding: 0, margin: 0, gap: 8 }}>
        <legend className="klein" style={{ fontWeight: 700, marginBottom: 6 }}>
          {t.dauer}
        </legend>
        <div className="ps-wahl">
          {dauern.map((d) => (
            <button key={d.minuten} type="button" className="ps-option" aria-pressed={d.minuten === minuten} onClick={() => setMinuten(d.minuten)} data-minuten={d.minuten}>
              <b>{d.name}</b>
              <small>{t.dauerText(d.minuten, d.aufgaben)}</small>
            </button>
          ))}
        </div>
      </fieldset>

      <details className="stapel" open={herkunftArt !== "beispiel"}>
        <summary>
          <b>{t.schluessel}</b> <span className="leise klein">{t.schluesselAb(herkunft, grenzen.join(" / "))}</span>
        </summary>
        <table className="ps-schluessel" data-test="schluessel">
          <thead>
            <tr>
              <th>{t.note}</th>
              <th></th>
              <th>{t.abProzent}</th>
              <th>{t.zB(vorschauMax)}</th>
            </tr>
          </thead>
          <tbody>
            {(schluessel ? schluesselTabelle(vorschauMax, schluessel) : [1, 2, 3, 4, 5].map((note) => ({ note, text: noteText(note, sprache), von: 0, bis: 0, prozent: 0 }))).map((z) => (
              <tr key={z.note} className={z.note === 2 ? "ziel" : undefined}>
                <td>{z.note}</td>
                <td>{noteText(z.note, sprache)}</td>
                <td>
                  {z.note < 5 ? (
                    <input
                      className="eingabe schmal"
                      type="number"
                      min={1}
                      max={100}
                      value={grenzen[z.note - 1]}
                      aria-label={t.noteAb(z.note)}
                      name={`grenze-${z.note}`}
                      onChange={(e) => setGrenzen((g) => g.map((x, i) => (i === z.note - 1 ? e.target.value : x)))}
                    />
                  ) : (
                    <span className="leise">{t.darunter}</span>
                  )}
                </td>
                <td className="leise klein">{schluessel ? (z.note < 5 ? `${z.von}–${z.bis}` : t.unter(z.bis + 1)) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="ps-hinweis" style={{ margin: 0 }}>
          {t.schluesselHinweis(standard[3])}
          {pruefung?.schluessel ? t.vonLehrkraft : ""}
        </p>
        <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => setGrenzen(standard.map(String))}>
          {t.beispielSchluessel}
        </button>
      </details>

      {meldung && (
        <p className="meldung fehler klein" role="status">
          {m(meldung)}
        </p>
      )}
      <button className="knopf lime gross" type="submit" disabled={laeuft || !themen.length} style={{ justifySelf: "start" }}>
        {laeuft ? t.startet : t.erstellen}
      </button>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.startHinweis}
      </p>
    </form>
  );
}
