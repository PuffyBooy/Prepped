"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { bestaetigungNochmal, emailSpeichern } from "./aktionen";

type Props = { email: string | null; bestaetigt: boolean; pflicht?: boolean };

/** E-Mail-Adresse eintragen/ändern (im Konto und als Pflicht-Abfrage für ältere Accounts). */
export default function EmailFormular({ email, bestaetigt, pflicht = false }: Props) {
  const router = useRouter();
  const [ergebnis, aktion, laeuft] = useActionState(emailSpeichern, null);
  const [nochmal, setNochmal] = useState<{ ok: boolean; text: string } | null>(null);
  const [sendet, starten] = useTransition();
  useEffect(() => {
    if (ergebnis?.ok && pflicht) router.refresh();
  }, [ergebnis, pflicht, router]);
  return (
    <form className="panel" action={aktion}>
      <h2>{pflicht ? "Bitte trag deine E-Mail-Adresse ein" : "E-Mail-Adresse"}</h2>
      <p className="leise klein">
        {pflicht
          ? "Jeder Account braucht jetzt eine E-Mail-Adresse: für „Passwort vergessen“, Einladungen und Nachrichten zu deinen Abgaben. Sie wird nicht weitergegeben."
          : "Für „Passwort vergessen“ und Nachrichten von Prepped. Nur du und der Admin sehen sie."}
      </p>
      {email && (
        <p className="reihe" style={{ gap: 8 }}>
          <span className="mono">{email}</span>
          {bestaetigt ? <span className="abzeichen gruen">bestätigt</span> : <span className="abzeichen grau">noch nicht bestätigt</span>}
          {!bestaetigt && (
            <button type="button" className="knopf geist klein" disabled={sendet} onClick={() => starten(async () => setNochmal(await bestaetigungNochmal()))}>
              Bestätigungs-Mail nochmal schicken
            </button>
          )}
        </p>
      )}
      {nochmal && <p className={`meldung ${nochmal.ok ? "ok" : "fehler"} klein`}>{nochmal.text}</p>}
      <div className="reihe">
        <input
          className="eingabe"
          style={{ maxWidth: 340 }}
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder={email ? "neue Adresse" : "du@beispiel.at"}
          aria-label="E-Mail-Adresse"
        />
        <button className="knopf" type="submit" disabled={laeuft}>
          {email ? "Ändern" : "Speichern"}
        </button>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </p>
      )}
    </form>
  );
}
