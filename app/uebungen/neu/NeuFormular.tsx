"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import { abhakMoment } from "@/components/wow/feier";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setNeuAktion } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { datumZahlen, TEXTE } from "../texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

/** informatik: Fach-Typ „informatik“ (lib/fach-typ-speicher.ts) */
type Fach = { slug: string; name: string; informatik?: boolean; themen: { id: string; titel: string }[] };
type Pruefung = { id: number | null; titel: string; fach: string; fachName: string; datum: string; themen: string[] };

const MINT = ["mathematik", "physik", "chemie"];
const SPRACHEN = ["latein", "englisch", "franzoesisch", "spanisch", "italienisch", "griechisch"];

/** Passende Übungsarten je Fach vorschlagen (man kann alles umstellen) */
function vorschlag(fach: string, informatik = false): string[] {
  const basis = ["quiz", "richtigfalsch", "lueckentext", "zuordnen"];
  if (MINT.includes(fach)) return ["quiz", "rechnen", "fehlersuche", "richtigfalsch"];
  // Informatik: Fehler im Code finden, Schritte eines Ablaufs ordnen, Code-Lücken füllen
  if (informatik) return ["quiz", "fehlersuche", "reihenfolge", "lueckentext"];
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
  /** schwierigkeit: z. B. „leicht“ aus „Leichtere Aufgabe“ (Fokus-Sitzung, components/ueben/FokusSitzung.tsx) */
  start: { fach: string | null; thema: string | null; pruefung: number | null; schwierigkeit?: string | null };
}) {
  const sprache = useSprache();
  const t = TEXTE[sprache].formular;
  const m = useMeldung();
  const router = useRouter();
  const istInformatik = (slug: string) => Boolean(faecher.find((f) => f.slug === slug)?.informatik);
  const startPruefung = pruefungen.find((p) => p.id !== null && p.id === start.pruefung) ?? null;
  const startFach = startPruefung?.fach ?? (faecher.some((f) => f.slug === start.fach) ? start.fach! : faecher[0].slug);
  const [pruefung, setPruefung] = useState<Pruefung | null>(startPruefung);
  const [fach, setFach] = useState(startFach);
  const [themen, setThemen] = useState<string[]>(startPruefung?.themen ?? (start.thema ? [`${startFach}/${start.thema}`] : []));
  const [gewaehlt, setGewaehlt] = useState<string[]>(vorschlag(startFach, istInformatik(startFach)));
  const [schwierigkeit, setSchwierigkeit] = useState(start.schwierigkeit ?? "gemischt");
  const [anzahl, setAnzahl] = useState(anzahlen[0]);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const fachThemen = faecher.find((f) => f.slug === fach)?.themen ?? [];

  const fachWaehlen = (f: string) => {
    setFach(f);
    setThemen([]);
    setGewaehlt(vorschlag(f, istInformatik(f)));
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
          <label htmlFor="u-pruefung">{t.pruefung}</label>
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
            <option value="">{t.keine}</option>
            {pruefungen
              .filter((p) => p.id !== null)
              .map((p) => (
                <option key={p.id} value={p.id!}>
                  {p.fachName}: {p.titel} ({datumZahlen(p.datum, sprache)})
                </option>
              ))}
          </Auswahl>
        </div>
      )}

      <div className="feld">
        <label htmlFor="u-fach">{t.fach}</label>
        <Auswahl className="eingabe" id="u-fach" value={fach} onChange={(e) => fachWaehlen(e.target.value)}>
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
        {fachThemen.map((th) => (
          <label key={th.id} className="haken">
            <input type="checkbox" name="themen" value={th.id} checked={themen.includes(th.id)} onChange={(e) => {
                if (e.target.checked) abhakMoment(e.currentTarget.closest("label"));
                setThemen((x) => (e.target.checked ? [...x, th.id] : x.filter((y) => y !== th.id)));
              }}
            />
            <span>{th.titel}</span>
          </label>
        ))}
      </fieldset>

      <details className="bau-mehr">
        <summary className="klein">{t.mehrOptionen}</summary>
        <fieldset className="themen-auswahl">
          <legend>{t.arten}</legend>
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
              {t.schwierigkeit}
              <Info>{t.schwierigkeitInfo}</Info>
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
            <label htmlFor="u-anzahl">{t.anzahl}</label>
            <Auswahl className="eingabe" id="u-anzahl" value={anzahl} onChange={(e) => setAnzahl(Number(e.target.value))}>
              {anzahlen.map((n) => (
                <option key={n} value={n}>
                  {t.etwa(n)}
                </option>
              ))}
            </Auswahl>
          </div>
        </div>
      </details>

      {meldung && (
        <p className="meldung fehler klein" role="status">
          {m(meldung)}
          <KiZustimmenLink text={meldung} />
        </p>
      )}
      <button className="knopf lime gross" type="submit" disabled={laeuft || !themen.length || !gewaehlt.length} style={{ justifySelf: "start" }}>
        {laeuft ? t.startet : t.bauen}
      </button>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.hinweis}
      </p>
    </form>
  );
}
