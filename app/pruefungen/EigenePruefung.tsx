"use client";
/** Eigene Prüfung eintragen/ändern (Formular) und löschen – Server-Funktionen in ./aktionen.ts */
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import { eigenePruefungLoeschen, eigenePruefungSpeichern, type Ergebnis } from "./aktionen";

const ARTEN = ["Schularbeit", "Test", "Stundenwiederholung", "Mündliche Prüfung", "Sonstiges"];

export type FachZurWahl = { slug: string; name: string; themen: { slug: string; titel: string }[] };

export type EigeneWerte = { id: number; fach: string; art: string; titel: string; datum: string; notiz: string; themen: string[] };

export function EigenePruefungFormular({ faecher, start }: { faecher: FachZurWahl[]; start: EigeneWerte | null }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(eigenePruefungSpeichern, null);
  const [fach, setFach] = useState(start?.fach ?? (faecher.length === 1 ? faecher[0].slug : ""));
  const themen = faecher.find((f) => f.slug === fach)?.themen ?? [];
  const gewaehlt = new Set(start?.themen ?? []);
  return (
    <form action={aktion} className="panel stapel eigene-pruefung-form" data-test="eigene-pruefung-form">
      {start && <input type="hidden" name="id" value={start.id} />}
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="ep-fach">Fach</label>
          <Auswahl className="eingabe" id="ep-fach" name="fach" value={fach} onChange={(e) => setFach(e.target.value)}>
            <option value="">Fach wählen …</option>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="ep-art">Art</label>
          <Auswahl className="eingabe" id="ep-art" name="art" defaultValue={start?.art ?? "Schularbeit"}>
            {ARTEN.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="ep-titel">Titel</label>
          <input className="eingabe" id="ep-titel" name="titel" maxLength={80} required placeholder="z. B. 2. Schularbeit" defaultValue={start?.titel} />
        </div>
        <div className="feld">
          <label htmlFor="ep-datum">Datum</label>
          <input className="eingabe" id="ep-datum" name="datum" type="date" required defaultValue={start?.datum} />
        </div>
      </div>
      {fach && (
        <fieldset className="stapel" style={{ gap: 6, border: 0, padding: 0, margin: 0 }} data-test="eigene-pruefung-themen">
          <legend style={{ fontWeight: 700, marginBottom: 6 }}>
            Was kommt dran? <span className="leise klein">(optional – daraus wird deine Checkliste)</span>
          </legend>
          {themen.length === 0 ? (
            <span className="leise klein">Für dieses Fach gibt es noch keinen Stoff.</span>
          ) : (
            <div className="eigene-pruefung-themen">
              {themen.map((t) => (
                <label key={`${fach}/${t.slug}`} className="haken">
                  <input type="checkbox" name="themen" value={t.slug} defaultChecked={gewaehlt.has(t.slug)} />
                  <span>{t.titel}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
      )}
      <div className="feld">
        <label htmlFor="ep-notiz">Notiz (optional)</label>
        <textarea className="eingabe" id="ep-notiz" name="notiz" maxLength={500} rows={2} placeholder="z. B. Kapitel 3 und 4, Taschenrechner mit" defaultValue={start?.notiz} />
      </div>
      <p className="leise klein" style={{ margin: 0 }}>
        <Ikon name="schloss" groesse={14} /> Nur für dich – deine Lehrkraft und andere sehen sie nicht.
      </p>
      <div className="reihe" style={{ gap: 8 }}>
        <button className="knopf lime" type="submit" disabled={laeuft}>
          {laeuft ? "Einen Moment …" : start ? "Speichern" : "Eintragen"}
        </button>
        {start && <EigenePruefungLoeschen id={start.id} titel={start.titel} nachher="/pruefungen" />}
      </div>
      {ergebnis && !ergebnis.ok && (
        <p className="meldung fehler klein" role="alert">
          {ergebnis.text}
        </p>
      )}
    </form>
  );
}

/** Löschen mit Rückfrage; nachher = wohin danach (sonst bleibt man auf der Seite) */
export function EigenePruefungLoeschen({ id, titel, nachher }: { id: number; titel: string; nachher?: string }) {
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
          if (!window.confirm(`„${titel}“ löschen?`)) return;
          starten(async () => {
            const e = await eigenePruefungLoeschen(id);
            if (!e.ok) return setFehler(e.text);
            if (nachher) router.push(nachher);
            router.refresh();
          });
        }}
      >
        Löschen
      </button>
      {fehler && (
        <span className="meldung fehler klein" role="alert">
          {fehler}
        </span>
      )}
    </>
  );
}
