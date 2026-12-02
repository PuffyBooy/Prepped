"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { kontaktSenden, type KontaktErgebnis } from "./aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";

/** Kontaktformular (/kontakt). Kein <form action>, damit bei einer Fehlermeldung das Eingetippte bleibt. */
export default function KontaktFormular() {
  const [ergebnis, setErgebnis] = useState<KontaktErgebnis>(null);
  const botLoesung = useBotSchutz();
  const [laeuft, senden] = useTransition();

  if (ergebnis?.ok) {
    return (
      <div className="o-formular o-kt-form o-danke" role="status">
        <b>Angekommen.</b>
        <p>{ergebnis.text}</p>
      </div>
    );
  }

  return (
    <form
      className="o-formular o-kt-form"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        senden(async () => {
          const b = await botLoesung().catch(() => null);
          if (b) {
            daten.set("bot_aufgabe", b.aufgabe);
            daten.set("bot_loesung", b.loesung);
          }
          setErgebnis(await kontaktSenden(null, daten));
        });
      }}
    >
      <div className="o-felder">
        <div className="o-feld">
          <label htmlFor="kt-name">Name</label>
          <input className="o-eingabe" id="kt-name" name="name" autoComplete="name" required maxLength={120} />
        </div>
        <div className="o-feld">
          <label htmlFor="kt-mail">E-Mail</label>
          <input className="o-eingabe" id="kt-mail" name="email" type="email" autoComplete="email" required maxLength={200} />
        </div>
        <div className="o-feld o-breit">
          <label htmlFor="kt-text">Nachricht</label>
          <textarea className="o-eingabe" id="kt-text" name="nachricht" rows={6} required maxLength={2000} />
        </div>
      </div>
      {/* Für Menschen unsichtbar – nur Bots füllen das aus */}
      <div className="o-honig" aria-hidden="true">
        <label htmlFor="kt-webseite">Webseite</label>
        <input id="kt-webseite" name="webseite" tabIndex={-1} autoComplete="off" />
      </div>
      {ergebnis && !ergebnis.ok && (
        <p className="o-meldung o-fehler" role="alert">
          {ergebnis.text}
        </p>
      )}
      <button className="o-knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Wird gesendet …" : "Nachricht senden"}
      </button>
      <p className="o-kt-ds">
        {"Wir nutzen deine Angaben nur, um dir zu antworten, und löschen sie spätestens nach 12 Monaten. Mehr in der "}
        <Link href="/datenschutz">Datenschutzerklärung</Link>.
      </p>
    </form>
  );
}
