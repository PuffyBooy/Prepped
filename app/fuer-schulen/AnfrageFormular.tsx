"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { Pfeil } from "@/components/oeffentlich/Symbole";
import { anfrageSenden, type AnfrageErgebnis } from "@/app/anfrage/aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";
import { link, type Sprache } from "@/lib/sprache";
import type { AnfrageFormularTexte } from "./texte";

/** Werte wie lib/anfragen.ts ROLLEN (so gespeichert, auch auf Englisch); die Anzeige kommt aus ./texte.ts */
const ROLLEN = ["Lehrkraft", "Schulleitung", "Administration/IT", "Bildungsdirektion / Träger", "Schülerin/Schüler", "Eltern", "Sonstiges"] as const;

/**
 * Anfrage-Formular auf /fuer-schulen (vorher auf der Startseite). Landet im Admin unter Postfach → Anfragen, geht per Mail
 * an uns, die Person bekommt eine Bestätigung. Spam-Schutz: Honigtopf-Feld, Bot-Aufgabe (lib/botschutz.ts), Bremse pro IP.
 * Texte aus ./texte.ts; die (deutschen) Meldungen der Server-Aktion übersetzt t.meldungen.
 */
export default function AnfrageFormular({ t, sprache }: { t: AnfrageFormularTexte; sprache: Sprache }) {
  // kein <form action>: das würde bei einer Fehlermeldung alles Eingetippte löschen
  const [ergebnis, setErgebnis] = useState<AnfrageErgebnis>(null);
  const botLoesung = useBotSchutz();
  const [laeuft, senden] = useTransition();
  const meldung = (text: string) => t.meldungen[text] ?? text;

  if (ergebnis?.ok) {
    return (
      <div className="o-formular o-hellinsel o-an-form o-danke" role="status">
        <b>{t.angekommen}</b>
        <p>{meldung(ergebnis.text)}</p>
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
          <label htmlFor="anfrage-name">{t.name}</label>
          <input className="o-eingabe" id="anfrage-name" name="name" required maxLength={120} autoComplete="name" placeholder={t.namePlatzhalter} />
        </div>
        <div className="o-feld">
          <label htmlFor="anfrage-rolle">{t.rolle}</label>
          <Auswahl className="o-eingabe" id="anfrage-rolle" name="rolle" required defaultValue="Lehrkraft">
            {ROLLEN.map((r) =>
              t.rollen[r] === r ? (
                <option key={r}>{r}</option>
              ) : (
                <option key={r} value={r}>
                  {t.rollen[r]}
                </option>
              ),
            )}
          </Auswahl>
        </div>
        <div className="o-feld">
          <label htmlFor="anfrage-schule">{t.schule}</label>
          <input className="o-eingabe" id="anfrage-schule" name="schule" required maxLength={160} placeholder={t.schulePlatzhalter} />
        </div>
        <div className="o-feld">
          <label htmlFor="anfrage-ort">
            {t.ort} <small>{t.optional}</small>
          </label>
          <input className="o-eingabe" id="anfrage-ort" name="ort" maxLength={120} placeholder={t.ortPlatzhalter} />
        </div>
        <div className="o-feld o-breit">
          <label htmlFor="anfrage-email">{t.email}</label>
          <input className="o-eingabe" id="anfrage-email" name="email" type="email" required maxLength={200} autoComplete="email" placeholder={t.emailPlatzhalter} />
        </div>
        <div className="o-feld o-breit">
          <label htmlFor="anfrage-nachricht">
            {t.nachricht} <small>{t.optional}</small>
          </label>
          <textarea className="o-eingabe" id="anfrage-nachricht" name="nachricht" rows={3} maxLength={3000} placeholder={t.nachrichtPlatzhalter} />
        </div>
      </div>
      {/* Für Menschen unsichtbar – nur Bots füllen das aus */}
      <div className="o-honig" aria-hidden="true">
        <label htmlFor="anfrage-webseite">{t.webseite}</label>
        <input id="anfrage-webseite" name="webseite" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="o-haken-feld">
        <input type="checkbox" name="datenschutz" value="ja" required />
        <span>
          {t.datenschutz} <Link href={link(sprache, "/datenschutz")}>{t.datenschutzLink}</Link>
        </span>
      </label>
      {ergebnis && !ergebnis.ok && (
        <p className="o-meldung o-fehler" role="alert">
          {meldung(ergebnis.text)}
        </p>
      )}
      <button className="o-knopf" type="submit" disabled={laeuft}>
        {laeuft ? t.wirdGesendet : t.senden}
        {!laeuft && <Pfeil />}
      </button>
    </form>
  );
}
