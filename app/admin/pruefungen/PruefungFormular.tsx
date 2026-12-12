"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { artName } from "@/app/pruefungen/texte";
import { pruefungSpeichern, type Ergebnis } from "../aktionen";
import { TEXTE } from "./texte";

type Fach = { slug: string; name: string; themen: { slug: string; titel: string; datum: string }[] };
type Vorlage = { id: number; fach: string; art: string; titel: string; datum: string; notiz: string; themen: string[]; klassen: number[] };
type Klasse = { id: number; name: string };

/** Formular: Prüfung anlegen oder bearbeiten. Nach der Fach-Auswahl erscheinen dessen Themen zum Anhaken. */
export default function PruefungFormular({ faecher, arten, klassen, vorlage }: { faecher: Fach[]; arten: string[]; klassen: Klasse[]; vorlage: Vorlage | null }) {
  const sprache = useSprache();
  const tx = TEXTE[sprache];
  const m = useMeldung();
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(pruefungSpeichern, null);
  const [fach, setFach] = useState(vorlage?.fach ?? faecher[0]?.slug ?? "");
  const themen = faecher.find((f) => f.slug === fach)?.themen ?? [];

  return (
    <form className="panel" action={aktion}>
      <h2>{vorlage ? tx.bearbeitenTitel : tx.neu}</h2>
      {vorlage && <input type="hidden" name="id" value={vorlage.id} />}

      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="fach">{tx.fach}</label>
          <Auswahl className="eingabe" id="fach" name="fach" value={fach} onChange={(e) => setFach(e.target.value)} required>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="art">{tx.art}</label>
          <Auswahl className="eingabe" id="art" name="art" defaultValue={vorlage?.art ?? "Schularbeit"} required>
            {arten.map((a) => (
              <option key={a} value={sprache === "de" ? undefined : a}>
                {artName(a, sprache)}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="titel">{tx.titel}</label>
          <input className="eingabe" id="titel" name="titel" defaultValue={vorlage?.titel ?? ""} placeholder={tx.titelPlatzhalter} maxLength={80} required />
        </div>
        <div className="feld">
          <label htmlFor="datum">{tx.datum}</label>
          <input className="eingabe" id="datum" name="datum" type="date" defaultValue={vorlage?.datum ?? ""} required />
        </div>
      </div>

      <fieldset className="themen-auswahl">
        <legend>{tx.themenLegende}</legend>
        {themen.length === 0 && <p className="leise klein">{tx.keineThemen}</p>}
        {themen.map((t) => (
          <label key={`${fach}/${t.slug}`} className="haken">
            <input type="checkbox" name="themen" value={t.slug} defaultChecked={vorlage?.fach === fach && vorlage.themen.includes(t.slug)} />
            <span>{t.titel}</span>
          </label>
        ))}
      </fieldset>

      {klassen.length > 0 && (
        <fieldset className="themen-auswahl">
          <legend>{tx.klassenLegende}</legend>
          <p className="leise klein" style={{ margin: "0 0 6px" }}>
            {tx.klassenHinweis}
          </p>
          {klassen.map((k) => (
            <label key={k.id} className="haken">
              <input type="checkbox" name="klassen" value={k.id} defaultChecked={vorlage?.klassen.includes(k.id) ?? false} />
              <span>{k.name}</span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="feld">
        <label htmlFor="notiz">{tx.notiz}</label>
        <input className="eingabe" id="notiz" name="notiz" defaultValue={vorlage?.notiz ?? ""} placeholder={tx.notizPlatzhalter} maxLength={500} />
      </div>

      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft || faecher.length === 0}>
          {vorlage ? tx.speichern : tx.anlegen}
        </button>
        {vorlage && (
          <Link href="/admin/pruefungen" className="knopf geist">
            {tx.abbrechen}
          </Link>
        )}
      </div>
    </form>
  );
}
