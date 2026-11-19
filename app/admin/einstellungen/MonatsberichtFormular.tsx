"use client";
import { useActionState, useState, useTransition } from "react";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import { monatsberichtSpeichernAktion, monatsberichtVorschauAktion, type Ergebnis } from "../aktionen";

/** Monatsbericht an den Admin: Schalter + „Jetzt schicken“ (Bericht über den letzten Monat) */
export default function MonatsberichtFormular({ an, eingerichtet, empfaenger, letzter }: { an: boolean; eingerichtet: boolean; empfaenger: string; letzter: string | null }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(monatsberichtSpeichernAktion, null);
  const [jetzt, setJetzt] = useState<Ergebnis | null>(null);
  const [laeuftJetzt, starten] = useTransition();
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>Monatsbericht</h3>
      <p className="leise klein">
        Am Monatsersten bekommst du eine Mail mit dem letzten Monat: aktive Personen, neue Accounts und Kurse, KI-Kosten nach Zweck, Fehler im Protokoll
        und ob die Backups laufen. Nur Zahlen, keine Namen.
      </p>
      <label className="haken">
        <input type="checkbox" name="an" value="ja" defaultChecked={an} />
        <span>
          <b>Monatsbericht schicken</b> <span className="leise klein">– an {empfaenger || "die Adresse oben (noch leer)"}</span>
        </span>
      </label>
      {erg && <p className={`meldung ${erg.ok ? "ok" : "fehler"} klein`}>{erg.text}</p>}
      <div className="reihe">
        {laeuft && <span className="leise klein">Speichert …</span>}
        <button type="button" className="knopf geist" disabled={laeuftJetzt || !eingerichtet || !empfaenger} onClick={() => starten(async () => setJetzt(await monatsberichtVorschauAktion()))}>
          {laeuftJetzt ? "Wird erstellt …" : "Letzten Monat jetzt schicken"}
        </button>
        {letzter && <span className="leise klein">Zuletzt für {letzter}</span>}
      </div>
      {jetzt && <p className={`meldung ${jetzt.ok ? "ok" : "fehler"} klein`}>{jetzt.text}</p>}
    </form>
  );
}
