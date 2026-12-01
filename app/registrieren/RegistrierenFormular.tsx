"use client";
import { useActionState } from "react";
import { registrieren, type RegistrierenStatus } from "./aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";
import SchulWahl from "@/components/SchulWahl";

/**
 * Mit `einladung` (Token aus dem Einladungslink) entfällt das Feld für den Klassen-Code.
 * `codeNoetig`: offene Registrierung aus (Admin-Schalter) – dann muss ein Code angegeben werden.
 */
export default function RegistrierenFormular({ einladung, codeNoetig = true }: { einladung?: string; codeNoetig?: boolean } = {}) {
  const botLoesung = useBotSchutz();
  // vor dem Absenden die Bot-Schutz-Aufgabe lösen (meist schon fertig) und mitschicken – geprüft wird am Server
  const [status, aktion, laeuft] = useActionState<RegistrierenStatus, FormData>(async (vorher, daten) => {
    const b = await botLoesung().catch(() => null);
    if (b) {
      daten.set("bot_aufgabe", b.aufgabe);
      daten.set("bot_loesung", b.loesung);
    }
    return registrieren(vorher, daten);
  }, {});

  return (
    <form className="panel" action={aktion}>
      {einladung && <input type="hidden" name="einladung" value={einladung} />}
      {/* Honigtopf: für Menschen unsichtbar – Bots füllen es aus (lib/botschutz.ts) */}
      <input name="webseite" tabIndex={-1} autoComplete="off" aria-hidden="true" className="honigtopf" />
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
          <label htmlFor="klassenCode">Code{codeNoetig ? "" : " (optional)"}</label>
          <input className="eingabe mono" id="klassenCode" name="klassenCode" autoComplete="off" autoCapitalize="none" maxLength={60} required={codeNoetig} />
          <span className="hilfe">
            {codeNoetig
              ? "Von deiner Lehrkraft oder Schule – bringt dich gleich in die richtige Klasse."
              : "Optional – von deiner Lehrkraft oder Schule, bringt dich gleich in die richtige Klasse."}
          </span>
        </div>
      )}
      <div className="feld">
        <label htmlFor="schulSuche">Deine Schule (optional)</label>
        <SchulWahl id="schulSuche" name="schuleId" ohneSchule />
        <span className="hilfe">Name, Ort oder PLZ eintippen und auswählen – oder „Ohne Schule“. Mit deiner Schul-Mail-Adresse ist die Schule gleich bestätigt.</span>
      </div>
      <div className="feld">
        <label htmlFor="schulCode">Schul-Code (falls du einen hast)</label>
        <input className="eingabe mono" id="schulCode" name="schulCode" autoComplete="off" autoCapitalize="none" maxLength={40} />
        <span className="hilfe">Bestätigt, dass du an der gewählten Schule bist. Bekommst du von deiner Schule.</span>
      </div>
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
