"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { benutzernameAendernAktion } from "./konto-aktionen";

/**
 * Etappe 8 · Benutzernamen ändern (Konto → Profil): höchstens einmal in 30 Tagen, der alte Name bleibt 90 Tage für
 * dich reserviert. Punkt, Unterstrich und Bindestrich zählen gleich (lib/benutzername.ts). Mit freien Vorschlägen.
 */
export default function BenutzernameAendern({ aktuell, gesperrtBis, nurAnsehen }: { aktuell: string; gesperrtBis: string | null; nurAnsehen: boolean }) {
  const router = useRouter();
  const [offen, setOffen] = useState(false);
  const [name, setName] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string; vorschlaege?: string[] } | null>(null);
  const [laeuft, starten] = useTransition();

  function absenden(wert: string) {
    starten(async () => {
      const r = await benutzernameAendernAktion(wert);
      setMeldung(r);
      if (r.ok) {
        setOffen(false);
        setName("");
        router.refresh();
      }
    });
  }

  if (gesperrtBis) {
    return <p className="leise klein">Ändern geht einmal in 30 Tagen – wieder ab {gesperrtBis}.</p>;
  }
  if (!offen) {
    return (
      <div className="stapel" style={{ gap: 6 }}>
        {meldung?.ok && (
          <p className="meldung ok klein" role="status">
            {meldung.text}
          </p>
        )}
        <div>
          <button type="button" className="knopf geist klein" id="benutzername-aendern" disabled={nurAnsehen} onClick={() => setOffen(true)}>
            Benutzernamen ändern
          </button>
        </div>
      </div>
    );
  }
  return (
    <form
      className="stapel"
      style={{ gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        absenden(name);
      }}
    >
      <label className="leise klein" htmlFor="neuer-benutzername">
        Neuer Benutzername (statt @{aktuell})
      </label>
      <div className="reihe">
        <input
          className="eingabe mono"
          id="neuer-benutzername"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9._\-]{3,30}"
          required
          style={{ maxWidth: 260 }}
        />
        <button className="knopf klein" type="submit" disabled={laeuft || nurAnsehen}>
          {laeuft ? "Einen Moment …" : "Ändern"}
        </button>
        <button type="button" className="knopf geist klein" onClick={() => setOffen(false)}>
          Abbrechen
        </button>
      </div>
      {meldung && !meldung.ok && (
        <p className="meldung fehler klein" role="alert">
          {meldung.text}
        </p>
      )}
      {meldung?.vorschlaege && meldung.vorschlaege.length > 0 && (
        <div className="name-vorschlaege" data-test="name-vorschlaege">
          <span className="leise klein">Noch frei:</span>
          {meldung.vorschlaege.map((v) => (
            <button key={v} type="button" className="name-vorschlag mono" onClick={() => setName(v)}>
              {v}
            </button>
          ))}
        </div>
      )}
      <p className="leise klein">Ändern geht einmal in 30 Tagen. Dein alter Name bleibt 90 Tage für dich reserviert und führt so lange zu deinem Profil. Zum Anmelden gilt ab sofort der neue Name.</p>
    </form>
  );
}
