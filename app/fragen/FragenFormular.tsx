"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useEffect, useRef } from "react";
import { lehrerFrageAbschicken, type FragenErgebnis } from "./aktionen";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Ziel = { wert: string; name: string; themen: { wert: string; name: string }[] };

/** Formular: Frage für den Lehrer aufschreiben (optional zu einem Fach oder Thema). */
export default function FragenFormular({ ziele, start = "", gruppe }: { ziele: Ziel[]; start?: string; /** Frage in dieser Gruppe/Klasse */ gruppe?: number }) {
  const [ergebnis, aktion, laeuft] = useActionState<FragenErgebnis | null, FormData>(lehrerFrageAbschicken, null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  useEffect(() => {
    if (ergebnis?.ok && textRef.current) {
      textRef.current.value = "";
      // Formel-Vorschau (liest das Feld bei jeder Eingabe mit) wieder leeren
      textRef.current.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, [ergebnis]);

  return (
    <form action={aktion} className="stapel" style={{ gap: 12 }}>
      {gruppe ? <input type="hidden" name="gruppe" value={gruppe} /> : null}
      <div className="feld">
        <label htmlFor="frage-fuer">{t.fachThema}</label>
        <Auswahl className="eingabe" id="frage-fuer" name="fuer" defaultValue={start}>
          <option value="">{t.allgemein}</option>
          {ziele.map((f) => (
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
      <div className="feld">
        <label htmlFor="frage-text">{t.wasNicht}</label>
        <textarea
          ref={textRef}
          className="eingabe"
          id="frage-text"
          name="text"
          rows={3}
          minLength={5}
          maxLength={1000}
          required
          placeholder={t.beispiel}
        />
        <FormelVorschau fuer="frage-text" />
        <span className="hilfe">{t.hilfe}</span>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {t.aufListe}
      </button>
    </form>
  );
}
