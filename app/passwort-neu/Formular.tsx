"use client";
import { useActionState } from "react";
import { passwortNeuSetzen, type Status } from "./aktionen";

export default function Formular({ token }: { token: string }) {
  const [status, aktion, laeuft] = useActionState<Status, FormData>(passwortNeuSetzen, null);
  return (
    <form className="panel" action={aktion}>
      <input type="hidden" name="token" value={token} />
      <div className="feld">
        <label htmlFor="passwort">Neues Passwort</label>
        <input className="eingabe" id="passwort" name="passwort" type="password" autoComplete="new-password" minLength={8} required />
        <span className="hilfe">Mindestens 8 Zeichen, besser 12 oder mehr.</span>
      </div>
      <div className="feld">
        <label htmlFor="passwort2">Nochmal</label>
        <input className="eingabe" id="passwort2" name="passwort2" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      {status?.fehler && (
        <p className="meldung fehler" role="alert">
          {status.fehler}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : "Passwort speichern"}
      </button>
    </form>
  );
}
