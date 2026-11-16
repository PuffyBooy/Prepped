"use client";
import { useActionState } from "react";
import { registrieren, type RegistrierenStatus } from "./aktionen";

/** Mit `einladung` (Token aus dem Einladungslink) entfällt das Feld für den Klassen-Code. */
export default function RegistrierenFormular({ einladung }: { einladung?: string } = {}) {
  const [status, aktion, laeuft] = useActionState<RegistrierenStatus, FormData>(registrieren, {});

  return (
    <form className="panel" action={aktion}>
      {einladung && <input type="hidden" name="einladung" value={einladung} />}
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="vorname">Vorname</label>
          <input className="eingabe" id="vorname" name="vorname" autoComplete="given-name" defaultValue={status.vorname} required maxLength={60} />
        </div>
        <div className="feld">
          <label htmlFor="nachname">Nachname</label>
          <input className="eingabe" id="nachname" name="nachname" autoComplete="family-name" defaultValue={status.nachname} required maxLength={60} />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="benutzername">Benutzername</label>
        <input
          className="eingabe"
          id="benutzername"
          name="benutzername"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={status.benutzername}
          required
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9._\-]{3,30}"
        />
        <span className="hilfe">Zum Anmelden. 3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich.</span>
      </div>
      <div className="feld">
        <label htmlFor="email">E-Mail-Adresse</label>
        <input className="eingabe" id="email" name="email" type="email" autoComplete="email" defaultValue={status.email} required maxLength={200} />
        <span className="hilfe">Für die Bestätigung, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wird nicht weitergegeben.</span>
      </div>
      <div className="feld">
        <label htmlFor="passwort">Passwort</label>
        <input className="eingabe" id="passwort" name="passwort" type="password" autoComplete="new-password" required minLength={8} />
        <span className="hilfe">Mindestens 8 Zeichen.</span>
      </div>
      <div className="feld">
        <label htmlFor="passwort2">Passwort wiederholen</label>
        <input className="eingabe" id="passwort2" name="passwort2" type="password" autoComplete="new-password" required minLength={8} />
      </div>
      {!einladung && (
        <div className="feld">
          <label htmlFor="klassenCode">Code</label>
          <input className="eingabe mono" id="klassenCode" name="klassenCode" autoComplete="off" autoCapitalize="none" required />
          <span className="hilfe">Von deiner Lehrkraft oder Schule – bringt dich gleich in die richtige Klasse.</span>
        </div>
      )}
      <div className="hinweis stapel" style={{ gap: 8 }}>
        <b>Hinweis zur Statistik</b>
        <span>
          Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest
          und wie viele Fragen du dem KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Das sieht nur der Admin.
          Deine Gespräche mit dem KI-Tutor siehst nur du; du kannst sie jederzeit löschen, nach einer Weile werden sie
          automatisch gelöscht. Alles Weitere steht in der{" "}
          <a href="/datenschutz" target="_blank" rel="noopener">
            Datenschutzerklärung
          </a>
          .
        </span>
        <label className="reihe" style={{ gap: 8, fontWeight: 700 }}>
          <input type="checkbox" name="hinweisGelesen" value="ja" required /> Verstanden
        </label>
      </div>
      {status.fehler && (
        <p className="meldung fehler" role="alert">
          {status.fehler}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : "Account anlegen"}
      </button>
    </form>
  );
}
