"use client";
import { useActionState } from "react";
import { passwortVergessen, type Status } from "./aktionen";

export default function Formular() {
  const [status, aktion, laeuft] = useActionState<Status, FormData>(passwortVergessen, null);
  if (status?.ok) return <p className="meldung ok">{status.text}</p>;
  return (
    <form className="panel" action={aktion}>
      <div className="feld">
        <label htmlFor="wer">Benutzername oder E-Mail-Adresse</label>
        <input className="eingabe" id="wer" name="wer" autoComplete="username" autoCapitalize="none" required />
      </div>
      {status && !status.ok && (
        <p className="meldung fehler" role="alert">
          {status.text}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : "Link schicken"}
      </button>
    </form>
  );
}
