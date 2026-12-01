"use client";
import { useActionState } from "react";
import type { BremseEinstellung } from "@/lib/kostenbremse";
import { bremseSpeichern, type BremseErgebnis } from "./aktionen";

/** Einstellungen der KI-Kostenbremse (Admin → Nutzung) */
export default function BremseFormular({ w }: { w: BremseEinstellung }) {
  const [e, aktion, laeuft] = useActionState<BremseErgebnis | null, FormData>(bremseSpeichern, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="bremse-formular">
      <label className="haken">
        <input type="checkbox" name="an" id="kb-an" defaultChecked={w.an} /> Kostenbremse an
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="kb-budget">Budget gesamt pro Monat (US-Dollar)</label>
          <input className="eingabe mono" id="kb-budget" name="budgetDollar" type="number" min={0} max={100000} step="0.01" defaultValue={w.budgetDollar} />
          <span className="hilfe">Für ganz Prepped. 0 = kein Gesamtbudget (Budgets einzelner Schulen gelten weiter).</span>
        </div>
        <div className="feld">
          <label htmlFor="kb-warn">Warnung ab (%)</label>
          <input className="eingabe mono" id="kb-warn" name="warnProzent" type="number" min={1} max={99} defaultValue={w.warnProzent} />
          <span className="hilfe">Dann kommt einmal im Monat eine Mail (Ereignis „Server-Alarm“).</span>
        </div>
        <div className="feld">
          <label htmlFor="kb-fragen">Tutor-Fragen pro Tag bei Drosselung</label>
          <input className="eingabe mono" id="kb-fragen" name="drosselFragen" type="number" min={0} max={1000} defaultValue={w.drosselFragen} />
          <span className="hilfe">Gilt ab 100 % bis zum Monatsende. Der Admin ist ausgenommen.</span>
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="uploadsPausieren" id="kb-uploads" defaultChecked={w.uploadsPausieren} /> Bei 100 % auch neue Hochlade-Stapel und das Abschreiben
        von Mitschriften pausieren
      </label>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {e.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
      </div>
    </form>
  );
}
