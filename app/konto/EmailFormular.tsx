"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { bestaetigungNochmal, emailSpeichern } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Props = { email: string | null; bestaetigt: boolean; pflicht?: boolean };

/** E-Mail-Adresse eintragen/ändern (im Konto und als Pflicht-Abfrage für ältere Accounts). */
export default function EmailFormular({ email, bestaetigt, pflicht = false }: Props) {
  const router = useRouter();
  const tt = TEXTE[useSprache()];
  const t = tt.email;
  const m = useMeldung();
  const [ergebnis, aktion, laeuft] = useActionState(emailSpeichern, null);
  const [nochmal, setNochmal] = useState<{ ok: boolean; text: string } | null>(null);
  const [sendet, starten] = useTransition();
  useEffect(() => {
    if (ergebnis?.ok && pflicht) router.refresh();
  }, [ergebnis, pflicht, router]);
  return (
    <form className="panel" action={aktion}>
      <h2>{pflicht ? t.titelPflicht : t.titel}</h2>
      <p className="leise klein">
        {pflicht ? t.textPflicht : t.text}
      </p>
      {email && (
        <p className="reihe" style={{ gap: 8 }}>
          <span className="mono">{email}</span>
          {bestaetigt ? <span className="abzeichen gruen">{t.bestaetigt}</span> : <span className="abzeichen grau">{t.nichtBestaetigt}</span>}
          {!bestaetigt && (
            <button type="button" className="knopf geist klein" disabled={sendet} onClick={() => starten(async () => setNochmal(await bestaetigungNochmal()))}>
              {t.nochmal}
            </button>
          )}
        </p>
      )}
      {nochmal && <p className={`meldung ${nochmal.ok ? "ok" : "fehler"} klein`}>{m(nochmal.text)}</p>}
      <div className="reihe">
        <input
          className="eingabe"
          style={{ maxWidth: 340 }}
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder={email ? t.neueAdresse : t.beispiel}
          aria-label={t.titel}
        />
        <button className="knopf" type="submit" disabled={laeuft}>
          {email ? tt.aendern : tt.speichern}
        </button>
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
    </form>
  );
}
