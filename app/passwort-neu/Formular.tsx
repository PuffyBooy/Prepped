"use client";
import { useActionState } from "react";
import { passwortNeuSetzen, type Status } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export default function Formular({ token }: { token: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [status, aktion, laeuft] = useActionState<Status, FormData>(passwortNeuSetzen, null);
  return (
    <form className="panel" action={aktion}>
      <input type="hidden" name="token" value={token} />
      <div className="feld">
        <label htmlFor="passwort">{t.neuesPasswort}</label>
        <input className="eingabe" id="passwort" name="passwort" type="password" autoComplete="new-password" minLength={8} required />
        <span className="hilfe">{t.hilfe}</span>
      </div>
      <div className="feld">
        <label htmlFor="passwort2">{t.nochmal}</label>
        <input className="eingabe" id="passwort2" name="passwort2" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      {status?.fehler && (
        <p className="meldung fehler" role="alert">
          {m(status.fehler)}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft}>
        {laeuft ? t.moment : t.speichern}
      </button>
    </form>
  );
}
