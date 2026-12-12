"use client";
import { useState, useTransition } from "react";
import { schluesselWechselnAktion } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export default function SchluesselKnopf({ angefordert }: { angefordert: boolean }) {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  if (angefordert) return <p className="meldung klein">{t.angefordert}</p>;
  return (
    <form
      className="stapel"
      style={{ gap: 8 }}
      onSubmit={(ev) => {
        ev.preventDefault();
        const wort = String(new FormData(ev.currentTarget).get("bestaetigung") ?? "");
        starten(async () => setE(await schluesselWechselnAktion(wort)));
      }}
    >
      <div className="reihe" style={{ alignItems: "end" }}>
        <div className="feld" style={{ margin: 0 }}>
          <label htmlFor="schluessel-bestaetigung">{t.bestaetigen}</label>
          <input className="eingabe" id="schluessel-bestaetigung" name="bestaetigung" autoComplete="off" required style={{ width: 200 }} />
        </div>
        <button className="knopf geist" type="submit" disabled={laeuft}>
          {t.erzeugen}
        </button>
      </div>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
    </form>
  );
}
