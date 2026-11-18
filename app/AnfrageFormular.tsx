"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { anfrageSenden, type AnfrageErgebnis } from "./anfrage/aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";

const ROLLEN = ["Lehrkraft", "Schulleitung", "Administration/IT", "Schülerin/Schüler", "Eltern", "Sonstiges"];

/** Anfrage-Formular auf der Startseite. Geht sofort per Mail an uns, die Person bekommt eine Bestätigung. */
export default function AnfrageFormular() {
  // kein <form action>: das würde bei einer Fehlermeldung alles Eingetippte löschen
  const [ergebnis, setErgebnis] = useState<AnfrageErgebnis>(null);
  const botLoesung = useBotSchutz();
  const [laeuft, senden] = useTransition();

  if (ergebnis?.ok) {
    return (
      <div className="lp-formular lp-danke" role="status">
        <svg className="lp-danke-haken" viewBox="0 0 52 52" aria-hidden>
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l7 7 15-16" />
        </svg>
        <b>Angekommen.</b>
        <p>{ergebnis.text}</p>
      </div>
    );
  }

  return (
    <form
      className="lp-formular"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        senden(async () => {
          const b = await botLoesung().catch(() => null);
          if (b) {
            daten.set("bot_aufgabe", b.aufgabe);
            daten.set("bot_loesung", b.loesung);
          }
          setErgebnis(await anfrageSenden(null, daten));
        });
      }}
    >
      <div className="lp-felder">
        <div className="feld">
          <label htmlFor="anfrage-schule">Schule *</label>
          <input className="eingabe" id="anfrage-schule" name="schule" required maxLength={160} placeholder="BG/BRG Musterstadt" />
        </div>
        <div className="feld">
          <label htmlFor="anfrage-ort">Ort</label>
          <input className="eingabe" id="anfrage-ort" name="ort" maxLength={120} placeholder="Wien" />
        </div>
        <div className="feld">
          <label htmlFor="anfrage-name">Name *</label>
          <input className="eingabe" id="anfrage-name" name="name" required maxLength={120} autoComplete="name" />
        </div>
        <div className="feld">
          <label htmlFor="anfrage-rolle">Du bist *</label>
          <Auswahl className="eingabe" id="anfrage-rolle" name="rolle" required defaultValue="Lehrkraft">
            {ROLLEN.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Auswahl>
        </div>
        <div className="feld lp-breit">
          <label htmlFor="anfrage-email">E-Mail *</label>
          <input className="eingabe" id="anfrage-email" name="email" type="email" required maxLength={200} autoComplete="email" />
        </div>
        <div className="feld lp-breit">
          <label htmlFor="anfrage-nachricht">Nachricht</label>
          <textarea className="eingabe" id="anfrage-nachricht" name="nachricht" rows={3} maxLength={3000} placeholder="Welche Klassen und Fächer?" />
        </div>
      </div>
      {/* Für Menschen unsichtbar – nur Bots füllen das aus */}
      <div className="lp-honig" aria-hidden="true">
        <label htmlFor="anfrage-webseite">Webseite</label>
        <input id="anfrage-webseite" name="webseite" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="haken klein">
        <input type="checkbox" name="datenschutz" value="ja" required />
        <span>
          Meine Angaben werden zum Beantworten gespeichert, höchstens 12 Monate. <Link href="/datenschutz">Datenschutz</Link>
        </span>
      </label>
      {ergebnis && !ergebnis.ok && (
        <p className="meldung fehler" role="alert">
          {ergebnis.text}
        </p>
      )}
      <button className="knopf lp-knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Wird gesendet …" : "Anfrage senden →"}
      </button>
    </form>
  );
}
