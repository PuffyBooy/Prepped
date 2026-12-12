"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useEffect, useRef } from "react";
import { wunschAbschicken, type WunschErgebnis } from "@/app/wuensche/aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

type Ziel = { wert: string; name: string; themen: { wert: string; name: string }[] };

/**
 * Wunsch-Box: „Was fehlt dir noch?“ Mit "ziele" kann man wählen, wofür der Wunsch ist;
 * mit "fest" ist das Fach/Thema schon vorgegeben (z. B. unten auf einer Thema-Seite).
 */
export default function WunschFormular({
  ziele,
  start = "",
  fest,
  kompakt = false,
  gruppe,
}: {
  ziele?: Ziel[];
  start?: string;
  fest?: { wert: string; name: string };
  kompakt?: boolean;
  /** Wunsch in dieser Gruppe/Klasse (nur deren Mitglieder sehen ihn) */
  gruppe?: number;
}) {
  const [ergebnis, aktion, laeuft] = useActionState<WunschErgebnis | null, FormData>(wunschAbschicken, null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const t = TEXTE[useSprache()].wunsch;
  const m = useMeldung();

  // Nach dem Abschicken das Feld leeren
  useEffect(() => {
    if (ergebnis?.ok && textRef.current) textRef.current.value = "";
  }, [ergebnis]);

  return (
    <form action={aktion} className="stapel wunsch-formular" style={{ gap: 12 }}>
      {gruppe ? <input type="hidden" name="gruppe" value={gruppe} /> : null}
      {fest ? (
        <input type="hidden" name="fuer" value={fest.wert} />
      ) : (
        <div className="feld">
          <label htmlFor="wunsch-fuer">{t.wofuer}</label>
          <Auswahl className="eingabe" id="wunsch-fuer" name="fuer" defaultValue={start}>
            <option value="">{t.allgemeinNeu}</option>
            {(ziele ?? []).map((f) => (
              <optgroup key={f.wert} label={f.name}>
                <option value={f.wert}>{t.fachAllgemein(f.name)}</option>
                {f.themen.map((t) => (
                  <option key={t.wert} value={t.wert}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Auswahl>
        </div>
      )}
      <div className="feld">
        <label htmlFor={fest ? `wunsch-text-${fest.wert}` : "wunsch-text"}>{t.was}</label>
        <textarea
          ref={textRef}
          className="eingabe"
          id={fest ? `wunsch-text-${fest.wert}` : "wunsch-text"}
          name="text"
          rows={kompakt ? 2 : 3}
          minLength={5}
          maxLength={500}
          required
          placeholder={t.beispiel}
        />
        <span className="hilfe">{t.hilfe}</span>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {laeuft ? t.wirdGeschickt : t.abschicken}
      </button>
    </form>
  );
}
