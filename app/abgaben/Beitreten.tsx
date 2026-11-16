"use client";
import { useActionState } from "react";
import { beitretenAktion, type Ergebnis } from "./aktionen";

/** Klassen-Code oder Zugangscode einlösen (Abgaben: „Klasse beitreten“, Konto: „Code einlösen“). */
export default function Beitreten({ titel = "Klasse beitreten", text = "Den Code bekommst du von deiner Lehrkraft.", id }: { titel?: string; text?: string; id?: string }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(beitretenAktion, null);
  return (
    <form className="panel" action={aktion} id={id}>
      <h2>{titel}</h2>
      <p className="leise klein">{text}</p>
      <div className="reihe">
        <input
          className="eingabe mono"
          name="code"
          placeholder="ABCD-EFGH"
          aria-label="Code"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={30}
          style={{ maxWidth: 220, textTransform: "uppercase" }}
          required
        />
        <button className="knopf" type="submit" disabled={laeuft}>
          Einlösen
        </button>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {ergebnis.text}
        </p>
      )}
    </form>
  );
}
