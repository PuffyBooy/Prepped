"use client";
import { useActionState, useState, useTransition } from "react";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import { erinnerungenJetztAktion, erinnerungenSpeichernAktion, type Ergebnis } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Art = { art: string; name: string; hilfe: string; an: boolean };

/** Welche Erinnerungs-Mails Prepped automatisch verschickt (jede Person kann sie im Konto abbestellen). */
export default function ErinnerungenFormular({ arten, eingerichtet }: { arten: Art[]; eingerichtet: boolean }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(erinnerungenSpeichernAktion, null);
  const [jetzt, setJetzt] = useState<Ergebnis | null>(null);
  const [laeuftJetzt, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>{t.erinnerungenTitel}</h3>
      <p className="leise klein">{t.erinnerungenHilfe}</p>
      <fieldset className="haken-liste">
        {arten.map((a) => (
          <label key={a.art} className="haken">
            <input type="checkbox" name={a.art} value="ja" defaultChecked={a.an} />
            <span>
              <b>{a.name}</b> <span className="leise klein">– {a.hilfe}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {erg && <p className={`meldung ${erg.ok ? "ok" : "fehler"} klein`}>{m(erg.text)}</p>}
      <div className="reihe">
        {laeuft && <span className="leise klein">{t.speichert}</span>}
        <button type="button" className="knopf geist" disabled={laeuftJetzt || !eingerichtet} onClick={() => starten(async () => setJetzt(await erinnerungenJetztAktion()))}>
          {t.faelligeJetzt}
        </button>
      </div>
      {jetzt && <p className={`meldung ${jetzt.ok ? "ok" : "fehler"} klein`}>{m(jetzt.text)}</p>}
    </form>
  );
}
