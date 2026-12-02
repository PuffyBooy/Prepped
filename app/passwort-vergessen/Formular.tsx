"use client";
import { useActionState } from "react";
import { passwortVergessen, type Status } from "./aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";

export default function Formular() {
  const botLoesung = useBotSchutz();
  const [status, aktion, laeuft] = useActionState<Status, FormData>(async (vorher, daten) => {
    const b = await botLoesung().catch(() => null);
    if (b) {
      daten.set("bot_aufgabe", b.aufgabe);
      daten.set("bot_loesung", b.loesung);
    }
    return passwortVergessen(vorher, daten);
  }, null);
  if (status?.ok) return <p className="meldung ok">{status.text}</p>;
  return (
    <form className="auth-formular" action={aktion}>
      {/* Honigtopf: für Menschen unsichtbar – Bots füllen es aus (lib/botschutz.ts) */}
      <input name="webseite" tabIndex={-1} autoComplete="off" aria-hidden="true" className="honigtopf" />
      <div className="feld">
        <label htmlFor="wer">Benutzername oder E-Mail-Adresse</label>
        <input className="eingabe" id="wer" name="wer" autoComplete="username" autoCapitalize="none" required />
      </div>
      {status && !status.ok && (
        <p className="meldung fehler" role="alert">
          {status.text}
        </p>
      )}
      <button className="auth-knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : "Link schicken"}
      </button>
    </form>
  );
}
