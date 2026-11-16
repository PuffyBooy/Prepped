"use client";
import { useActionState, useState, useTransition } from "react";
import { mailEinstellungenSpeichernAktion, testMailSenden, type Ergebnis } from "../aktionen";

type Ereignis = { name: string; text: string; hilfe: string; an: boolean };

/** Wer Benachrichtigungen bekommt und wofür, plus Test-Mail. */
export default function MailFormular({ eingerichtet, empfaenger, ereignisse }: { eingerichtet: boolean; empfaenger: string; ereignisse: Ereignis[] }) {
  const [testAn, setTestAn] = useState(empfaenger);
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(mailEinstellungenSpeichernAktion, null);
  const [test, setTest] = useState<Ergebnis | null>(null);
  const [testLaeuft, starten] = useTransition();
  return (
    <form className="stapel" action={aktion}>
      <h3>Benachrichtigungen an dich</h3>
      <div className="feld">
        <label htmlFor="empfaenger">Schicken an</label>
        <input className="eingabe" style={{ maxWidth: 360 }} id="empfaenger" name="empfaenger" type="email" defaultValue={empfaenger} placeholder="deine E-Mail-Adresse" />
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
      </div>
      <h3>Test-Mail</h3>
      <div className="reihe">
        <input className="eingabe" style={{ maxWidth: 300 }} type="email" value={testAn} onChange={(e) => setTestAn(e.target.value)} placeholder="an welche Adresse?" aria-label="Adresse für die Test-Mail" />
        <button
          type="button"
          className="knopf geist"
          disabled={!eingerichtet || testLaeuft || !testAn}
          title={eingerichtet ? "Schickt sofort eine Mail (mit Fehlermeldung, falls es nicht klappt)" : "Erst oben den Zugang eintragen und einschalten"}
          onClick={() => starten(async () => setTest(await testMailSenden(testAn)))}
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
