"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { Pfeil } from "@/components/oeffentlich/Symbole";
import { anfrageSenden, type AnfrageErgebnis } from "@/app/anfrage/aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";

const ROLLEN = ["Lehrkraft", "Schulleitung", "Administration/IT", "Bildungsdirektion / Träger", "Schülerin/Schüler", "Eltern", "Sonstiges"];

/**
 * Anfrage-Formular auf /fuer-schulen (vorher auf der Startseite). Landet im Admin unter Postfach → Anfragen, geht per Mail
 * an uns, die Person bekommt eine Bestätigung. Spam-Schutz: Honigtopf-Feld, Bot-Aufgabe (lib/botschutz.ts), Bremse pro IP.
 */
export default function AnfrageFormular() {
  // kein <form action>: das würde bei einer Fehlermeldung alles Eingetippte löschen
  const [ergebnis, setErgebnis] = useState<AnfrageErgebnis>(null);
  const botLoesung = useBotSchutz();
  const [laeuft, senden] = useTransition();

  if (ergebnis?.ok) {
    return (
      <div className="o-formular o-hellinsel o-an-form o-danke" role="status">
        <b>Angekommen.</b>
        <p>{ergebnis.text}</p>
      </div>
    );
  }

  return (
    <form
      className="o-formular o-hellinsel o-an-form"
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
      <div className="o-felder">
        <div className="o-feld">
          <label htmlFor="anfrage-name">Name</label>
          <input className="o-eingabe" id="anfrage-name" name="name" required maxLength={120} autoComplete="name" placeholder="Vor- und Nachname" />
        </div>
        <div className="o-feld">
          <label htmlFor="anfrage-rolle">Du bist</label>
          <Auswahl className="o-eingabe" id="anfrage-rolle" name="rolle" required defaultValue="Lehrkraft">
            {ROLLEN.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Auswahl>
        </div>
        <div className="o-feld">
          <label htmlFor="anfrage-schule">Schule</label>
          <input className="o-eingabe" id="anfrage-schule" name="schule" required maxLength={160} placeholder="BG/BRG Musterstadt" />
        </div>
        <div className="o-feld">
          <label htmlFor="anfrage-ort">
            Ort <small>optional</small>
          </label>
          <input className="o-eingabe" id="anfrage-ort" name="ort" maxLength={120} placeholder="Wien" />
        </div>
        <div className="o-feld o-breit">
          <label htmlFor="anfrage-email">E-Mail</label>
          <input className="o-eingabe" id="anfrage-email" name="email" type="email" required maxLength={200} autoComplete="email" placeholder="name@schule.at" />
        </div>
        <div className="o-feld o-breit">
          <label htmlFor="anfrage-nachricht">
            Nachricht <small>optional</small>
          </label>
          <textarea className="o-eingabe" id="anfrage-nachricht" name="nachricht" rows={3} maxLength={3000} placeholder="Welche Klassen und Fächer?" />
        </div>
      </div>
      {/* Für Menschen unsichtbar – nur Bots füllen das aus */}
      <div className="o-honig" aria-hidden="true">
        <label htmlFor="anfrage-webseite">Webseite</label>
        <input id="anfrage-webseite" name="webseite" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="o-haken-feld">
        <input type="checkbox" name="datenschutz" value="ja" required />
        <span>
          Meine Angaben werden zum Beantworten gespeichert, höchstens 12 Monate. <Link href="/datenschutz">Datenschutz</Link>
        </span>
      </label>
      {ergebnis && !ergebnis.ok && (
        <p className="o-meldung o-fehler" role="alert">
          {ergebnis.text}
        </p>
      )}
      <button className="o-knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Wird gesendet …" : "Anfrage senden "}
        {!laeuft && <Pfeil />}
      </button>
    </form>
  );
}
