"use client";
import { useActionState } from "react";
import { klasseAnlegenAktion, type Ergebnis } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./sprachtexte";

/** Formular: neue Klasse. Danach geht es gleich zur Klassenseite. */
export default function KlasseAnlegen() {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(klasseAnlegenAktion, null);
  const t = TEXTE[useSprache()].klasseAnlegen;
  const m = useMeldung();
  return (
    <form className="panel" action={aktion}>
      <h2>{t.titel}</h2>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="name">{t.name}</label>
          <input className="eingabe" id="name" name="name" placeholder={t.namePlatzhalter} maxLength={40} required />
          <span className="hilfe">{t.schonDa}</span>
        </div>
        <div className="feld">
          <label htmlFor="schuljahr">{t.schuljahrOptional}</label>
          <input className="eingabe" id="schuljahr" name="schuljahr" placeholder={t.jahrPlatzhalter} maxLength={20} />
        </div>
      </div>
      {ergebnis && !ergebnis.ok && (
        <p className="meldung fehler" role="alert">
          {m(ergebnis.text)}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.anlegen}
        </button>
      </div>
    </form>
  );
}
