"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { kontaktSenden, type KontaktErgebnis } from "./aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";
import { link, type Sprache } from "@/lib/sprache";
import { THEMEN, type KontaktFormularTexte, type Thema } from "./texte";

/**
 * Kontaktformular (/kontakt, /en/contact). Kein <form action>, damit bei einer Fehlermeldung das Eingetippte bleibt.
 * Texte aus ./texte.ts; die Server-Aktion antwortet in der Sprache der Seite.
 */
export default function KontaktFormular({ t, sprache, thema = "allgemein" }: { t: KontaktFormularTexte; sprache: Sprache; thema?: Thema }) {
  const [ergebnis, setErgebnis] = useState<KontaktErgebnis>(null);
  const botLoesung = useBotSchutz();
  const [laeuft, senden] = useTransition();

  if (ergebnis?.ok) {
    return (
      <div className="o-formular o-kt-form o-danke" role="status">
        <b>{t.angekommen}</b>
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
          setErgebnis(await kontaktSenden(null, daten, sprache));
        });
      }}
    >
      <div className="o-felder">
        <div className="o-feld o-breit">
          <label htmlFor="kt-thema">{t.thema}</label>
          <Auswahl className="o-eingabe" id="kt-thema" name="thema" defaultValue={thema}>
            {THEMEN.map((k) => (
              <option key={k} value={k}>
                {t.themen[k]}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="o-feld">
          <label htmlFor="kt-name">{t.name}</label>
          <input className="o-eingabe" id="kt-name" name="name" autoComplete="name" required maxLength={120} />
        </div>
        <div className="o-feld">
          <label htmlFor="kt-mail">{t.email}</label>
          <input className="o-eingabe" id="kt-mail" name="email" type="email" autoComplete="email" required maxLength={200} />
        </div>
        <div className="o-feld o-breit">
          <label htmlFor="kt-text">{t.nachricht}</label>
          <textarea className="o-eingabe" id="kt-text" name="nachricht" rows={6} required maxLength={2000} />
        </div>
      </div>
      {/* Für Menschen unsichtbar – nur Bots füllen das aus */}
      <div className="o-honig" aria-hidden="true">
        <label htmlFor="kt-webseite">{t.webseite}</label>
        <input id="kt-webseite" name="webseite" tabIndex={-1} autoComplete="off" />
      </div>
      {ergebnis && !ergebnis.ok && (
        <p className="o-meldung o-fehler" role="alert">
          {ergebnis.text}
        </p>
      )}
      <button className="o-knopf" type="submit" disabled={laeuft}>
        {laeuft ? t.wirdGesendet : t.senden}
      </button>
      <p className="o-kt-ds">
        {t.datenschutz}
        <Link href={link(sprache, "/datenschutz")}>{t.datenschutzLink}</Link>.
      </p>
    </form>
  );
}
