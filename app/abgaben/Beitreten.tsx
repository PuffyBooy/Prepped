"use client";
import { useActionState } from "react";
import { beitretenAktion, type Ergebnis } from "./aktionen";

export default function Beitreten() {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(beitretenAktion, null);
  return (
    <form className="panel" action={aktion}>
      <h2>Klasse beitreten</h2>
      <p className="leise klein">Den Code bekommst du von deiner Lehrkraft.</p>
      <div className="reihe">
        <input
          className="eingabe mono"
          name="code"
          placeholder="ABCD-EFGH"
          aria-label="Klassen-Code"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={20}
          style={{ maxWidth: 220, textTransform: "uppercase" }}
          required
        />
        <button className="knopf" type="submit" disabled={laeuft}>
          Beitreten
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
