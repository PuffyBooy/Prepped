"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { codeBestaetigen, neuenCodeSchicken, type BestaetigenStatus, type NeuerCodeStatus } from "./aktionen";
import CodeEingabe from "@/components/CodeEingabe";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { nutzungEreignis, REGISTRIERUNG_NEU } from "@/lib/browser/nutzung";
import { TEXTE } from "../texte";

/** Code aus der Mail eingeben, „Neuen Code schicken“ (mit Wartezeit) und „Später bestätigen“. */
export default function BestaetigenFormular({ email, weiter, minuten, rolle }: { email: string; weiter: string; minuten: number; rolle: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, aktion, laeuft] = useActionState<BestaetigenStatus & { nr?: number }, FormData>(
    // nr zählt die Versuche: nach jedem Fehler ein frisches (leeres) Code-Feld
    async (vorher, daten) => ({ ...(await codeBestaetigen(vorher, daten)), nr: (vorher.nr ?? 0) + 1 }),
    {},
  );
  const [neu, setNeu] = useState<NeuerCodeStatus>({});
  const [schickt, starte] = useTransition();
  // Sekunden bis „Neuen Code schicken“ wieder geht
  const [rest, setRest] = useState(0);

  // Nutzungsmessung: gerade registriert (RegistrierenFormular merkt es sich) → einmal „registrierung_fertig“
  useEffect(() => {
    let neu: { einladung?: boolean } | null = null;
    try {
      neu = JSON.parse(sessionStorage.getItem(REGISTRIERUNG_NEU) ?? "null") as { einladung?: boolean } | null;
      sessionStorage.removeItem(REGISTRIERUNG_NEU);
    } catch {
      return;
    }
    if (neu) nutzungEreignis("registrierung_fertig", { einladung: Boolean(neu.einladung), rolle, weg: "email" });
  }, [rolle]);

  useEffect(() => {
    if (rest <= 0) return;
    const t = setTimeout(() => setRest((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  function schicken() {
    starte(async () => {
      const r = await neuenCodeSchicken();
      setNeu(r);
      if (r.warte) setRest(r.warte);
    });
  }

  return (
    <form ref={formRef} className="auth-formular" action={aktion}>
      <input type="hidden" name="weiter" value={weiter} />
      <div className="auth-post">
        <div className="brief">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="M4 7l8 6 8-6" />
          </svg>
        </div>
        <p>
          {t.gesendetAn} <b style={{ overflowWrap: "anywhere" }}>{email}</b>
          <br />
          <span className="leise">{t.keineMail}</span>
        </p>
      </div>
      {/* nach einem falschen Code ein neues Feld (leer, Kästchen rot) */}
      <CodeEingabe key={status.nr ?? 0} falsch={Boolean(status.falsch)} onVoll={() => formRef.current?.requestSubmit()} />
      <div className="auth-zeile">
        <span>
          {t.gueltigFuer} <b>{t.minuten(minuten)}</b>
        </span>
        {rest > 0 ? (
          <span>
            {t.neuSendenIn} <b>0:{String(rest).padStart(2, "0")}</b>
          </span>
        ) : (
          <button type="button" className="link" id="neuer-code" onClick={schicken} disabled={schickt}>
            {schickt ? t.wirdGeschickt : t.neuerCode}
          </button>
        )}
      </div>
      {status.fehler && (
        <p className="meldung fehler" role="alert">
          {m(status.fehler)}
        </p>
      )}
      {(neu.ok || neu.fehler) && (
        <p className={`meldung ${neu.ok ? "ok" : "fehler"}`} role="status">
          {m(neu.ok ?? neu.fehler)}
        </p>
      )}
      <button className="auth-knopf" type="submit" disabled={laeuft}>
        {laeuft ? (
          t.moment
        ) : (
          <>
            {t.bestaetigen} <span className="pfeil">→</span>
          </>
        )}
      </button>
      <div className="auth-links">
        <Link href={weiter} id="spaeter">
          {t.spaeter}
        </Link>
      </div>
    </form>
  );
}
