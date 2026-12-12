"use client";
import { useActionState, useState, useTransition } from "react";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import { monatsberichtSpeichernAktion, monatsberichtVorschauAktion, type Ergebnis } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Monatsbericht an den Admin: Schalter + „Jetzt schicken“ (Bericht über den letzten Monat) */
export default function MonatsberichtFormular({ an, eingerichtet, empfaenger, letzter }: { an: boolean; eingerichtet: boolean; empfaenger: string; letzter: string | null }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(monatsberichtSpeichernAktion, null);
  const [jetzt, setJetzt] = useState<Ergebnis | null>(null);
  const [laeuftJetzt, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>{t.berichtTitel}</h3>
      <p className="leise klein">{t.berichtHilfe}</p>
      <label className="haken">
        <input type="checkbox" name="an" value="ja" defaultChecked={an} />
        <span>
          <b>{t.berichtSchicken}</b> <span className="leise klein">{t.berichtAn(empfaenger || t.adresseObenLeer)}</span>
        </span>
      </label>
      {erg && <p className={`meldung ${erg.ok ? "ok" : "fehler"} klein`}>{m(erg.text)}</p>}
      <div className="reihe">
        {laeuft && <span className="leise klein">{t.speichert}</span>}
        <button type="button" className="knopf geist" disabled={laeuftJetzt || !eingerichtet || !empfaenger} onClick={() => starten(async () => setJetzt(await monatsberichtVorschauAktion()))}>
          {laeuftJetzt ? t.wirdErstellt : t.berichtJetzt}
        </button>
        {letzter && <span className="leise klein">{t.zuletztFuer(letzter)}</span>}
      </div>
      {jetzt && <p className={`meldung ${jetzt.ok ? "ok" : "fehler"} klein`}>{m(jetzt.text)}</p>}
    </form>
  );
}
