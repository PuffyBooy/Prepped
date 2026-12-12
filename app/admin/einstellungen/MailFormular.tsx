"use client";
import { useActionState, useState, useTransition } from "react";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import { mailEinstellungenSpeichernAktion, testMailSenden, type Ergebnis } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Ereignis = { name: string; text: string; hilfe: string; an: boolean };

/** Wer Benachrichtigungen bekommt und wofür, plus Test-Mail. */
export default function MailFormular({ eingerichtet, empfaenger, ereignisse }: { eingerichtet: boolean; empfaenger: string; ereignisse: Ereignis[] }) {
  const [testAn, setTestAn] = useState(empfaenger);
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(mailEinstellungenSpeichernAktion, null);
  const [test, setTest] = useState<Ergebnis | null>(null);
  const [testLaeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>{t.benachrichtigungen}</h3>
      <div className="feld">
        <label htmlFor="empfaenger">{t.schickenAn}</label>
        <input className="eingabe" style={{ maxWidth: 360 }} id="empfaenger" name="empfaenger" type="email" defaultValue={empfaenger} placeholder={t.deineAdresse} />
      </div>
      <fieldset className="haken-liste">
        <legend className="klein leise">{t.eineMailWenn}</legend>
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
          {m(ergebnis.text)}
        </p>
      )}
      {laeuft && <p className="leise klein">{t.speichert}</p>}
      <h3>{t.testMail}</h3>
      <div className="reihe">
        <input className="eingabe" style={{ maxWidth: 300 }} type="email" value={testAn} onChange={(e) => setTestAn(e.target.value)} placeholder={t.testAnPlatz} aria-label={t.testAnAria} />
        <button
          type="button"
          className="knopf geist"
          disabled={!eingerichtet || testLaeuft || !testAn}
          title={eingerichtet ? t.testTitelBereit : t.testTitelFehlt}
          onClick={() => starten(async () => setTest(await testMailSenden(testAn)))}
        >
          {testLaeuft ? t.sende : t.testSchicken}
        </button>
      </div>
      {test && (
        <p className={`meldung ${test.ok ? "ok" : "fehler"} klein`} role="status">
          {m(test.text)}
        </p>
      )}
    </form>
  );
}
