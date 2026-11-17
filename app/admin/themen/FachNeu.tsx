"use client";
import Link from "next/link";
import { useActionState } from "react";
import { fachNeuAktion, type Ergebnis } from "../aktionen";

/** Neues Fach anlegen – allgemein, ohne gleich ein Thema dazu */
export default function FachNeu() {
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(fachNeuAktion, null);
  return (
    <form action={aktion} className="panel stapel" style={{ gap: 10 }}>
      <h2>Neues Fach</h2>
      <div className="reihe">
        <label htmlFor="fach-name" className="sr-only">
          Name des Fachs
        </label>
        <input id="fach-name" name="name" className="eingabe" style={{ maxWidth: 320 }} placeholder="z. B. Geschichte" maxLength={40} required />
        <button className="knopf" type="submit" disabled={laeuft}>
          Fach anlegen
        </button>
      </div>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {e.text}{" "}
          {e.link && (
            <Link href={e.link} className="knopf klein">
              Stoff dazu hochladen →
            </Link>
          )}
        </p>
      )}
    </form>
  );
}
