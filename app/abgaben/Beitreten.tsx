"use client";
import Link from "next/link";
import { useActionState } from "react";
import Ikon from "@/components/Ikon";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { beitretenAktion, type Ergebnis } from "./aktionen";
import { TEXTE } from "./texte";

/**
 * Klassen-Code oder Zugangscode einlösen (Abgaben: „Klasse beitreten“, Konto: „Code einlösen“).
 * gross: als Hauptsache der Seite (Abgaben ohne Klasse) – Icon, großes Code-Feld, lime Knopf.
 */
export default function Beitreten({
  titel,
  text,
  id,
  gross = false,
}: {
  titel?: string;
  text?: string;
  id?: string;
  gross?: boolean;
}) {
  const t = TEXTE[useSprache()].beitreten;
  const m = useMeldung();
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(beitretenAktion, null);
  return (
    <form className={gross ? "panel beitritt-held" : "panel"} action={aktion} id={id}>
      {gross && (
        <span className="ikon-kachel lime" aria-hidden>
          <Ikon name="klassen" />
        </span>
      )}
      <h2>{titel ?? t.titel}</h2>
      <p className={gross ? "leise" : "leise klein"}>{text ?? t.text}</p>
      <div className="reihe">
        <input
          className={gross ? "eingabe mono code-gross" : "eingabe mono"}
          name="code"
          placeholder="ABCD-EFGH"
          aria-label={t.code}
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={30}
          style={gross ? undefined : { maxWidth: 220, textTransform: "uppercase" }}
          required
        />
        <button className={gross ? "knopf lime" : "knopf"} type="submit" disabled={laeuft}>
          {gross ? t.beitreten : t.einloesen}
        </button>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
      {gross && (
        <p className="leise klein">
          {t.keinCode}
          <Link href="/faecher">{t.alleinLernen}</Link>.
        </p>
      )}
    </form>
  );
}
