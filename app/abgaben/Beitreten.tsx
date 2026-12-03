"use client";
import Link from "next/link";
import { useActionState } from "react";
import Ikon from "@/components/Ikon";
import { beitretenAktion, type Ergebnis } from "./aktionen";

/**
 * Klassen-Code oder Zugangscode einlösen (Abgaben: „Klasse beitreten“, Konto: „Code einlösen“).
 * gross: als Hauptsache der Seite (Abgaben ohne Klasse) – Icon, großes Code-Feld, lime Knopf.
 */
export default function Beitreten({
  titel = "Klasse beitreten",
  text = "Den Code bekommst du von deiner Lehrkraft.",
  id,
  gross = false,
}: {
  titel?: string;
  text?: string;
  id?: string;
  gross?: boolean;
}) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(beitretenAktion, null);
  return (
    <form className={gross ? "panel beitritt-held" : "panel"} action={aktion} id={id}>
      {gross && (
        <span className="ikon-kachel lime" aria-hidden>
          <Ikon name="klassen" />
        </span>
      )}
      <h2>{titel}</h2>
      <p className={gross ? "leise" : "leise klein"}>{text}</p>
      <div className="reihe">
        <input
          className={gross ? "eingabe mono code-gross" : "eingabe mono"}
          name="code"
          placeholder="ABCD-EFGH"
          aria-label="Code"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={30}
          style={gross ? undefined : { maxWidth: 220, textTransform: "uppercase" }}
          required
        />
        <button className={gross ? "knopf lime" : "knopf"} type="submit" disabled={laeuft}>
          {gross ? "Beitreten" : "Einlösen"}
        </button>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {ergebnis.text}
        </p>
      )}
      {gross && (
        <p className="leise klein">
          Kein Code? Frag deine Lehrkraft – du kannst bis dahin <Link href="/faecher">schon allein lernen</Link>.
        </p>
      )}
    </form>
  );
}
