"use client";
import Link from "next/link";
import { useActionState } from "react";
import { anfrageSenden } from "./anfrage/aktionen";

const ROLLEN = ["Lehrkraft", "Schulleitung", "Administration/IT", "Schülerin/Schüler", "Eltern", "Sonstiges"];

/** Formular „Als Schule anfragen“ auf der öffentlichen Startseite. */
export default function AnfrageFormular() {
  const [ergebnis, aktion, laeuft] = useActionState(anfrageSenden, null);

  if (ergebnis?.ok) {
    return (
      <div className="lp-formular lp-danke" role="status">
        <b>Angekommen.</b>
        <p>{ergebnis.text}</p>
      </div>
    );
  }

  return (
    <form className="lp-formular" action={aktion}>
      <div className="lp-felder">
        <div className="feld">
          <label htmlFor="anfrage-schule">Schule *</label>
          <input className="eingabe" id="anfrage-schule" name="schule" required maxLength={160} placeholder="z. B. BG/BRG Musterstadt" />
        </div>
        <div className="feld">
          <label htmlFor="anfrage-ort">Ort</label>
          <input className="eingabe" id="anfrage-ort" name="ort" maxLength={120} placeholder="z. B. Wien" />
        </div>
        <div className="feld">
          <label htmlFor="anfrage-name">Dein Name *</label>
          <input className="eingabe" id="anfrage-name" name="name" required maxLength={120} autoComplete="name" />
        </div>
        <div className="feld">
          <label htmlFor="anfrage-rolle">Du bist *</label>
          <select className="eingabe" id="anfrage-rolle" name="rolle" required defaultValue="Lehrkraft">
            {ROLLEN.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="feld lp-breit">
          <label htmlFor="anfrage-email">E-Mail *</label>
          <input className="eingabe" id="anfrage-email" name="email" type="email" required maxLength={200} autoComplete="email" />
        </div>
        <div className="feld lp-breit">
          <label htmlFor="anfrage-nachricht">Nachricht</label>
          <textarea
            className="eingabe"
            id="anfrage-nachricht"
            name="nachricht"
            rows={4}
            maxLength={3000}
            placeholder="Welche Klassen und Fächer? Wann steht die nächste Schularbeit an?"
          />
        </div>
      </div>
      {/* Für Menschen unsichtbar – nur Bots füllen das aus */}
      <div className="lp-honig" aria-hidden="true">
        <label htmlFor="anfrage-webseite">Webseite</label>
        <input id="anfrage-webseite" name="webseite" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="haken klein">
        <input type="checkbox" name="datenschutz" value="ja" required />
        <span>
          Meine Angaben werden gespeichert, um die Anfrage zu beantworten, und nach spätestens 12 Monaten gelöscht. Mehr in der{" "}
          <Link href="/datenschutz">Datenschutzerklärung</Link>.
        </span>
      </label>
      {ergebnis && !ergebnis.ok && (
        <p className="meldung fehler" role="alert">
          {ergebnis.text}
        </p>
      )}
      <button className="knopf lp-knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Wird gesendet …" : "Anfrage senden"}
      </button>
    </form>
  );
}
