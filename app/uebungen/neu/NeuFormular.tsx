"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import { abhakMoment } from "@/components/wow/feier";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setNeuAktion } from "../aktionen";

type Fach = { slug: string; name: string; themen: { id: string; titel: string }[] };
type Pruefung = { id: number | null; titel: string; fach: string; fachName: string; datum: string; themen: string[] };

const MINT = ["mathematik", "physik", "chemie"];
const SPRACHEN = ["latein", "englisch", "franzoesisch", "spanisch", "italienisch", "griechisch"];

/** Passende Übungsarten je Fach vorschlagen (man kann alles umstellen) */
function vorschlag(fach: string): string[] {
  const basis = ["quiz", "richtigfalsch", "lueckentext", "zuordnen"];
  if (MINT.includes(fach)) return ["quiz", "rechnen", "fehlersuche", "richtigfalsch"];
  if (SPRACHEN.includes(fach)) return ["vokabeln", "lueckentext", "zuordnen", "quiz"];
  return basis;
}

export default function NeuFormular({
  faecher,
  pruefungen,
  arten,
  schwierigkeiten,
  anzahlen,
  start,
}: {
  faecher: Fach[];
  pruefungen: Pruefung[];
  arten: { typ: string; name: string }[];
  schwierigkeiten: { wert: string; name: string }[];
  anzahlen: number[];
  start: { fach: string | null; thema: string | null; pruefung: number | null };
}) {
  const router = useRouter();
  const startPruefung = pruefungen.find((p) => p.id !== null && p.id === start.pruefung) ?? null;
  const startFach = startPruefung?.fach ?? (faecher.some((f) => f.slug === start.fach) ? start.fach! : faecher[0].slug);
  const [pruefung, setPruefung] = useState<Pruefung | null>(startPruefung);
  const [fach, setFach] = useState(startFach);
  const [themen, setThemen] = useState<string[]>(startPruefung?.themen ?? (start.thema ? [`${startFach}/${start.thema}`] : []));
  const [gewaehlt, setGewaehlt] = useState<string[]>(vorschlag(startFach));
  const [schwierigkeit, setSchwierigkeit] = useState("gemischt");
  const [anzahl, setAnzahl] = useState(anzahlen[0]);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const fachThemen = faecher.find((f) => f.slug === fach)?.themen ?? [];

  const fachWaehlen = (f: string) => {
    setFach(f);
    setThemen([]);
    setGewaehlt(vorschlag(f));
    setPruefung(null);
  };

  return (
    <form
      className="app-kachel stapel app-formular"
      onSubmit={(e) => {
        e.preventDefault();
        setMeldung(null);
        starten(async () => {
          const r = await setNeuAktion(fach, themen, gewaehlt, schwierigkeit, anzahl, pruefung?.id ?? null);
          if (r.ok && r.id) router.push(`/uebungen/${r.id}`);
          else setMeldung(r.text);
        });
      }}
    >
      {pruefungen.length > 0 && (
        <div className="feld">
          <label htmlFor="u-pruefung">Für eine Prüfung üben (optional)</label>
          <Auswahl
            className="eingabe"
            id="u-pruefung"
            value={pruefung?.id ?? ""}
            onChange={(e) => {
              const p = pruefungen.find((x) => String(x.id) === e.target.value) ?? null;
              setPruefung(p);
              if (p) {
                setFach(p.fach);
                setThemen(p.themen);
                setGewaehlt(vorschlag(p.fach));
                setSchwierigkeit("schwer");
              }
            }}
          >
            <option value="">– keine bestimmte –</option>
            {pruefungen
              .filter((p) => p.id !== null)
              .map((p) => (
                <option key={p.id} value={p.id!}>
                  {p.fachName}: {p.titel} ({p.datum.split("-").reverse().join(".")})
                </option>
              ))}
          </Auswahl>
        </div>
      )}

      <div className="feld">
        <label htmlFor="u-fach">Fach</label>
        <Auswahl className="eingabe" id="u-fach" value={fach} onChange={(e) => fachWaehlen(e.target.value)}>
          {faecher.map((f) => (
            <option key={f.slug} value={f.slug}>
              {f.name}
            </option>
          ))}
        </Auswahl>
      </div>

      <fieldset className="themen-auswahl">
        <legend>Themen</legend>
        {fachThemen.length === 0 && <p className="leise klein">In diesem Fach gibt es noch keine Themen.</p>}
        {fachThemen.map((t) => (
          <label key={t.id} className="haken">
            <input type="checkbox" name="themen" value={t.id} checked={themen.includes(t.id)} onChange={(e) => {
                if (e.target.checked) abhakMoment(e.currentTarget.closest("label"));
                setThemen((x) => (e.target.checked ? [...x, t.id] : x.filter((y) => y !== t.id)));
              }}
            />
            <span>{t.titel}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="themen-auswahl">
        <legend>Übungsarten</legend>
        {arten.map((a) => (
          <label key={a.typ} className="haken">
            <input type="checkbox" name="arten" value={a.typ} checked={gewaehlt.includes(a.typ)} onChange={(e) => {
                if (e.target.checked) abhakMoment(e.currentTarget.closest("label"));
                setGewaehlt((x) => (e.target.checked ? [...x, a.typ] : x.filter((y) => y !== a.typ)));
              }}
            />
            <span>{a.name}</span>
          </label>
        ))}
      </fieldset>

      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="u-schwer">
            Schwierigkeit
            <Info>„Leicht“: Begriffe und einfache Aufgaben. „Mittel“: typische Übungsaufgaben. „Schwer“: auf dem Niveau der Schularbeit, mit mehreren Schritten. „Gemischt“: von leicht nach schwer – gut zum Wiederholen.</Info>
          </label>
          <Auswahl className="eingabe" id="u-schwer" value={schwierigkeit} onChange={(e) => setSchwierigkeit(e.target.value)}>
            {schwierigkeiten.map((s) => (
              <option key={s.wert} value={s.wert}>
                {s.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="u-anzahl">Wie viele Aufgaben?</label>
          <Auswahl className="eingabe" id="u-anzahl" value={anzahl} onChange={(e) => setAnzahl(Number(e.target.value))}>
            {anzahlen.map((n) => (
              <option key={n} value={n}>
                etwa {n}
              </option>
            ))}
          </Auswahl>
        </div>
      </div>

      {meldung && (
        <p className="meldung fehler klein" role="status">
          {meldung}
        </p>
      )}
      <button className="knopf lime gross" type="submit" disabled={laeuft || !themen.length || !gewaehlt.length} style={{ justifySelf: "start" }}>
        {laeuft ? "Wird gestartet …" : "Übungsset bauen"}
      </button>
      <p className="leise klein" style={{ margin: 0 }}>
        Die KI braucht meist 20–60 Sekunden. KI-Übungen können Fehler enthalten – wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
      </p>
    </form>
  );
}
