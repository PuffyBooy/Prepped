"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useEffect, useRef } from "react";
import { lehrerFrageAbschicken, type FragenErgebnis } from "./aktionen";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";

type Ziel = { wert: string; name: string; themen: { wert: string; name: string }[] };

/** Formular: Frage für den Lehrer aufschreiben (optional zu einem Fach oder Thema). */
export default function FragenFormular({ ziele, start = "", gruppe }: { ziele: Ziel[]; start?: string; /** Frage in dieser Gruppe/Klasse */ gruppe?: number }) {
  const [ergebnis, aktion, laeuft] = useActionState<FragenErgebnis | null, FormData>(lehrerFrageAbschicken, null);
  const textRef = useRef<HTMLTextAreaElement>(null);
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
        <label htmlFor="frage-fuer">Fach / Thema</label>
        <Auswahl className="eingabe" id="frage-fuer" name="fuer" defaultValue={start}>
          <option value="">Allgemein</option>
          {ziele.map((f) => (
            <optgroup key={f.wert} label={f.name}>
              <option value={f.wert}>{f.name} allgemein</option>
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
        <label htmlFor="frage-text">Was verstehst du nicht?</label>
        <textarea
          ref={textRef}
          className="eingabe"
          id="frage-text"
          name="text"
          rows={3}
          minLength={5}
          maxLength={1000}
          required
          placeholder="z. B. Warum ist Benzen so stabil, obwohl es Doppelbindungen hat?"
        />
        <FormelVorschau fuer="frage-text" />
        <span className="hilfe">Die Klasse sieht nicht, von wem die Frage ist. Du kannst sie später als „geklärt“ abhaken.</span>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {ergebnis.text}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Auf die Liste setzen
      </button>
    </form>
  );
}
