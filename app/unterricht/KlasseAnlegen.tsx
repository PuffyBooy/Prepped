"use client";
import { useActionState } from "react";
import { klasseAnlegenAktion, type Ergebnis } from "./aktionen";

/** Formular: neue Klasse. Danach geht es gleich zur Klassenseite. */
export default function KlasseAnlegen() {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(klasseAnlegenAktion, null);
  return (
    <form className="panel" action={aktion}>
      <h2>Neue Klasse</h2>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="name">Name</label>
          <input className="eingabe" id="name" name="name" placeholder="z. B. 7b" maxLength={40} required />
          <span className="hilfe">Gibt es die Klasse schon, kommst du einfach dazu.</span>
        </div>
        <div className="feld">
          <label htmlFor="schuljahr">Schuljahr (optional)</label>
          <input className="eingabe" id="schuljahr" name="schuljahr" placeholder="z. B. 2026/27" maxLength={20} />
        </div>
      </div>
      {ergebnis && !ergebnis.ok && (
        <p className="meldung fehler" role="alert">
          {ergebnis.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Klasse anlegen
        </button>
      </div>
    </form>
  );
}
