"use client";
/** Eigene Prüfung eintragen/ändern (Formular) und löschen – Server-Funktionen in ./aktionen.ts */
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { funktionGenutzt } from "@/lib/browser/nutzung";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import { eigenePruefungLoeschen, eigenePruefungSpeichern, type Ergebnis } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { artName, TEXTE } from "./texte";

const ARTEN = ["Schularbeit", "Test", "Stundenwiederholung", "Mündliche Prüfung", "Sonstiges"];

export type FachZurWahl = { slug: string; name: string; themen: { slug: string; titel: string }[] };

export type EigeneWerte = { id: number; fach: string; art: string; titel: string; datum: string; notiz: string; themen: string[] };

export function EigenePruefungFormular({ faecher, start }: { faecher: FachZurWahl[]; start: EigeneWerte | null }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  // Nutzungsmessung: abgeschickt und ohne Fehler zurück = angelegt (der Server leitet dann zur neuen Prüfung weiter)
  const abgeschickt = useRef(false);
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(async (vorher, daten) => {
    abgeschickt.current = !start;
    const r = await eigenePruefungSpeichern(vorher, daten);
    if (r && !r.ok) abgeschickt.current = false;
    return r;
  }, null);
  useEffect(
    () => () => {
      if (abgeschickt.current) funktionGenutzt("pruefungen");
    },
    [],
  );
  const [fach, setFach] = useState(start?.fach ?? (faecher.length === 1 ? faecher[0].slug : ""));
  const themen = faecher.find((f) => f.slug === fach)?.themen ?? [];
  const gewaehlt = new Set(start?.themen ?? []);
  return (
    <form action={aktion} className="panel stapel eigene-pruefung-form" data-test="eigene-pruefung-form">
      {start && <input type="hidden" name="id" value={start.id} />}
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="ep-fach">{t.fach}</label>
          <Auswahl className="eingabe" id="ep-fach" name="fach" value={fach} onChange={(e) => setFach(e.target.value)}>
            <option value="">{t.fachWaehlen}</option>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="ep-art">{t.art}</label>
          <Auswahl className="eingabe" id="ep-art" name="art" defaultValue={start?.art ?? "Schularbeit"}>
            {ARTEN.map((a) => (
              <option key={a} value={a}>
                {artName(a, sprache)}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="ep-titel">{t.titelFeld}</label>
          <input className="eingabe" id="ep-titel" name="titel" maxLength={80} required placeholder={t.titelPlatzhalter} defaultValue={start?.titel} />
        </div>
        <div className="feld">
          <label htmlFor="ep-datum">{t.datum}</label>
          <input className="eingabe" id="ep-datum" name="datum" type="date" required defaultValue={start?.datum} />
        </div>
      </div>
      {fach && (
        <fieldset className="stapel" style={{ gap: 6, border: 0, padding: 0, margin: 0 }} data-test="eigene-pruefung-themen">
          <legend style={{ fontWeight: 700, marginBottom: 6 }}>
            {t.wasKommt} <span className="leise klein">{t.wasKommtHinweis}</span>
          </legend>
          {themen.length === 0 ? (
            <span className="leise klein">{t.keinStoff}</span>
          ) : (
            <div className="eigene-pruefung-themen">
              {themen.map((th) => (
                <label key={`${fach}/${th.slug}`} className="haken">
                  <input type="checkbox" name="themen" value={th.slug} defaultChecked={gewaehlt.has(th.slug)} />
                  <span>{th.titel}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
      )}
      <div className="feld">
        <label htmlFor="ep-notiz">{t.notiz}</label>
        <textarea className="eingabe" id="ep-notiz" name="notiz" maxLength={500} rows={2} placeholder={t.notizPlatzhalter} defaultValue={start?.notiz} />
      </div>
      <p className="leise klein" style={{ margin: 0 }}>
        <Ikon name="schloss" groesse={14} />{t.nurFuerDichText}
      </p>
      <div className="reihe" style={{ gap: 8 }}>
        <button className="knopf lime" type="submit" disabled={laeuft}>
          {laeuft ? t.moment : start ? t.speichern : t.eintragenKnopf}
        </button>
        {start && <EigenePruefungLoeschen id={start.id} titel={start.titel} nachher="/pruefungen" />}
      </div>
      {ergebnis && !ergebnis.ok && (
        <p className="meldung fehler klein" role="alert">
          {m(ergebnis.text)}
        </p>
      )}
    </form>
  );
}

/** Löschen mit Rückfrage; nachher = wohin danach (sonst bleibt man auf der Seite) */
export function EigenePruefungLoeschen({ id, titel, nachher }: { id: number; titel: string; nachher?: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState("");
  return (
    <>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        data-test="eigene-pruefung-loeschen"
        onClick={() => {
          if (!window.confirm(t.loeschenFrage(titel))) return;
          starten(async () => {
            const e = await eigenePruefungLoeschen(id);
            if (!e.ok) return setFehler(e.text);
            if (nachher) router.push(nachher);
            router.refresh();
          });
        }}
      >
        {t.loeschen}
      </button>
      {fehler && (
        <span className="meldung fehler klein" role="alert">
          {m(fehler)}
        </span>
      )}
    </>
  );
}
