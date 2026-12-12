"use client";
import { useActionState } from "react";
import type { BremseEinstellung } from "@/lib/kostenbremse";
import { bremseSpeichern, type BremseErgebnis } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Einstellungen der KI-Kostenbremse (Admin → Nutzung) */
export default function BremseFormular({ w }: { w: BremseEinstellung }) {
  const [e, aktion, laeuft] = useActionState<BremseErgebnis | null, FormData>(bremseSpeichern, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="bremse-formular">
      <label className="haken">
        <input type="checkbox" name="an" id="kb-an" defaultChecked={w.an} /> {t.bremseAn}
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="kb-budget">{t.budgetGesamt}</label>
          <input className="eingabe mono" id="kb-budget" name="budgetDollar" type="number" min={0} max={100000} step="0.01" defaultValue={w.budgetDollar} />
          <span className="hilfe">{t.budgetGesamtHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="kb-warn">{t.warnAb}</label>
          <input className="eingabe mono" id="kb-warn" name="warnProzent" type="number" min={1} max={99} defaultValue={w.warnProzent} />
          <span className="hilfe">{t.warnAbHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="kb-fragen">{t.drossel}</label>
          <input className="eingabe mono" id="kb-fragen" name="drosselFragen" type="number" min={0} max={1000} defaultValue={w.drosselFragen} />
          <span className="hilfe">{t.drosselHilfe}</span>
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="uploadsPausieren" id="kb-uploads" defaultChecked={w.uploadsPausieren} /> {t.uploads}
      </label>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
      </div>
    </form>
  );
}
