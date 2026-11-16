"use client";
import { useActionState, useState, useTransition } from "react";
import { mailEinstellungenSpeichernAktion, testMailSenden, type Ergebnis } from "../aktionen";

type Ereignis = { name: string; text: string; hilfe: string; an: boolean };

/** Wer Benachrichtigungen bekommt und wofür, plus Test-Mail. */
export default function MailFormular({ eingerichtet, empfaenger, ereignisse }: { eingerichtet: boolean; empfaenger: string; ereignisse: Ereignis[] }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(mailEinstellungenSpeichernAktion, null);
  const [test, setTest] = useState<Ergebnis | null>(null);
  const [testLaeuft, starten] = useTransition();
  return (
    <form className="stapel" action={aktion}>
      <h3>Benachrichtigungen an dich</h3>
      <div className="feld">
        <label htmlFor="empfaenger">Schicken an</label>
        <input className="eingabe" style={{ maxWidth: 360 }} id="empfaenger" name="empfaenger" type="email" defaultValue={empfaenger} placeholder="admin@prepped.at" />
      </div>
      <fieldset className="haken-liste">
        <legend className="klein leise">Eine Mail, wenn …</legend>
        {ereignisse.map((e) => (
          <label key={e.name} className="haken">
            <input type="checkbox" name={e.name} value="ja" defaultChecked={e.an} />
            <span>
              <b>{e.text}</b> <span className="leise klein">– {e.hilfe}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
        <button
          type="button"
          className="knopf geist"
          disabled={!eingerichtet || testLaeuft}
          title={eingerichtet ? "Schickt eine Mail an die Adresse oben (vorher speichern)" : "Erst die SMTP-Angaben in der .env eintragen"}
          onClick={() => starten(async () => setTest(await testMailSenden()))}
        >
          {testLaeuft ? "Sende …" : "Test-Mail schicken"}
        </button>
      </div>
      {test && (
        <p className={`meldung ${test.ok ? "ok" : "fehler"} klein`} role="status">
          {test.text}
        </p>
      )}
    </form>
  );
}
