"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { bestaetigungStandAktion, mitCodeBestaetigenAktion, mitPasskeyBestaetigenAktion, passkeyAufgabeAktion } from "@/app/admin/bestaetigen-aktionen";
import { useSprache } from "@/components/SprachKontext";

/**
 * Pflicht-2FA für große Admin-Aktionen (lib/grosse-aktion.ts), Teil im Browser.
 *
 *   const bestaetigt = useGrosseAktion();
 *   const erg = await bestaetigt(() => nutzerLoeschen(id));   // undefined = abgebrochen
 *
 * Ist die Sitzung schon frisch bestätigt (10 Minuten), läuft die Aktion sofort. Sonst öffnet sich ein Dialog:
 * Code aus der Authenticator-App (oder Ersatzcode) bzw. Passkey. Ohne Zwei-Faktor: Hinweis mit Link zum Einrichten.
 * Der Provider steckt in app/admin/layout.tsx – außerhalb läuft die Aktion ohne Dialog (der Server prüft trotzdem).
 */

type Ausfuehren = <T>(aktion: () => Promise<T>) => Promise<T | undefined>;

const Kontext = createContext<Ausfuehren | null>(null);

export function useGrosseAktion(): Ausfuehren {
  const k = useContext(Kontext);
  return k ?? (async (aktion) => aktion());
}

const TEXTE = {
  de: {
    titel: "Kurz bestätigen",
    warum: "Das ist eine große Aktion. Bestätige sie mit deinem Zwei-Faktor – danach geht 10 Minuten lang alles ohne neue Frage.",
    code: "Code aus deiner Authenticator-App",
    codeHilfe: "6 Ziffern. Kein Handy da? Ein Ersatzcode geht auch.",
    bestaetigen: "Bestätigen",
    passkey: "Mit Passkey bestätigen",
    oder: "oder",
    abbrechen: "Abbrechen",
    pruefe: "Prüfe …",
    fehltTitel: "Zuerst Zwei-Faktor einrichten",
    fehlt: "Große Aktionen im Admin (z. B. Personen löschen, Rollen ändern, Schalter umstellen, Exporte) gehen nur mit Zwei-Faktor. Richte eine Authenticator-App oder einen Passkey ein – das dauert 2 Minuten.",
    einrichten: "Jetzt einrichten",
    passkeyFehler: "Der Passkey hat nicht geklappt. Versuch es nochmal oder nimm den Code.",
    fehler: "Das hat nicht geklappt. Bitte nochmal.",
  },
  en: {
    titel: "Quick confirmation",
    warum: "This is a big action. Confirm it with your two-factor – after that everything works for 10 minutes without asking again.",
    code: "Code from your authenticator app",
    codeHilfe: "6 digits. No phone? A backup code works too.",
    bestaetigen: "Confirm",
    passkey: "Confirm with passkey",
    oder: "or",
    abbrechen: "Cancel",
    pruefe: "Checking …",
    fehltTitel: "Set up two-factor first",
    fehlt: "Big admin actions (e.g. deleting people, changing roles, switching features, exports) need two-factor. Set up an authenticator app or a passkey – it takes 2 minutes.",
    einrichten: "Set it up now",
    passkeyFehler: "The passkey didn't work. Try again or use the code.",
    fehler: "That didn't work. Please try again.",
  },
} as const;

type Offen = { art: "code"; totp: boolean; passkeys: number } | { art: "fehlt" };

/**
 * pflicht/bis kommen vom Server (app/admin/layout.tsx). Gilt die Pflicht nicht (Notfall-Aus, Testmodus ohne Faktor) oder
 * ist die Sitzung noch bestätigt, läuft die Aktion ohne zusätzliche Server-Anfrage – genau wie früher (sonst kann z. B.
 * die Antwort einer Zeile, die nach dem Speichern in eine andere Tabelle wandert, verloren gehen).
 */
export function GrosseAktionRahmen({ children, pflicht, bis: bisStart }: { children: React.ReactNode; pflicht: boolean; bis: string | null }) {
  const t = TEXTE[useSprache() === "en" ? "en" : "de"];
  const [offen, setOffen] = useState<Offen | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const fertig = useRef<((ok: boolean) => void) | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  // bis wann die Bestätigung dieser Sitzung gilt (ms) – 10 Sekunden Puffer
  const bis = useRef<number>(bisStart ? new Date(bisStart).getTime() : 0);
  useEffect(() => {
    if (bisStart) bis.current = Math.max(bis.current, new Date(bisStart).getTime());
  }, [bisStart]);

  useEffect(() => {
    const d = dialog.current;
    if (offen && d && !d.open) d.showModal();
  }, [offen]);

  const schliessen = useCallback((ok: boolean) => {
    dialog.current?.close();
    setOffen(null);
    setFehler(null);
    setLaeuft(false);
    const f = fertig.current;
    fertig.current = null;
    f?.(ok);
  }, []);

  const ausfuehren: Ausfuehren = useCallback(async (aktion) => {
    if (!pflicht || bis.current - 10_000 > Date.now()) return aktion();
    const stand = await bestaetigungStandAktion().catch(() => null);
    if (stand?.bis) bis.current = new Date(stand.bis).getTime();
    if (!stand || !stand.pflicht || stand.frisch) return aktion();
    const ok = await new Promise<boolean>((los) => {
      fertig.current = los;
      setOffen(stand.totp || stand.passkeys > 0 ? { art: "code", totp: stand.totp, passkeys: stand.passkeys } : { art: "fehlt" });
    });
    return ok ? aktion() : undefined;
  }, [pflicht]);

  async function mitCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "");
    setFehler(null);
    setLaeuft(true);
    const erg = await mitCodeBestaetigenAktion(code).catch(() => null);
    setLaeuft(false);
    if (erg?.ok) {
      bis.current = new Date(erg.bis).getTime();
      return schliessen(true);
    }
    setFehler(erg && !erg.ok ? erg.text : t.fehler);
  }

  async function mitPasskey() {
    setFehler(null);
    setLaeuft(true);
    try {
      const optionen = await passkeyAufgabeAktion();
      if (!optionen) throw new Error("keine");
      const antwort = await startAuthentication({ optionsJSON: optionen });
      const erg = await mitPasskeyBestaetigenAktion(antwort);
      setLaeuft(false);
      if (erg.ok) {
        bis.current = new Date(erg.bis).getTime();
        return schliessen(true);
      }
      setFehler(erg.text);
    } catch {
      setLaeuft(false);
      setFehler(t.passkeyFehler);
    }
  }

  return (
    <Kontext.Provider value={ausfuehren}>
      {children}
      {offen && (
        <dialog ref={dialog} className="admin-dialog" aria-labelledby="grosse-aktion-titel" onCancel={() => schliessen(false)} data-grosse-aktion>
          {offen.art === "fehlt" ? (
            <div className="stapel" style={{ gap: 14, padding: "24px 26px" }}>
              <h2 id="grosse-aktion-titel">🔐 {t.fehltTitel}</h2>
              <p>{t.fehlt}</p>
              <div className="reihe" style={{ gap: 10, flexWrap: "wrap" }}>
                <Link href="/konto/sicherheit" className="knopf" onClick={() => schliessen(false)}>
                  {t.einrichten}
                </Link>
                <button type="button" className="knopf geist" onClick={() => schliessen(false)}>
                  {t.abbrechen}
                </button>
              </div>
            </div>
          ) : (
            <form className="stapel" style={{ gap: 14 }} onSubmit={mitCode}>
              <h2 id="grosse-aktion-titel">🔐 {t.titel}</h2>
              <p className="leise">{t.warum}</p>
              {offen.passkeys > 0 && (
                <button type="button" className="knopf" onClick={mitPasskey} disabled={laeuft}>
                  {t.passkey}
                </button>
              )}
              {offen.passkeys > 0 && offen.totp && <p className="leise klein" style={{ textAlign: "center", margin: 0 }}>{t.oder}</p>}
              {offen.totp && (
                <div className="feld">
                  <label htmlFor="grosse-aktion-code">{t.code}</label>
                  <input
                    id="grosse-aktion-code"
                    name="code"
                    className="eingabe"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={20}
                    required
                    autoFocus={offen.passkeys === 0}
                  />
                  <span className="hilfe">{t.codeHilfe}</span>
                </div>
              )}
              {fehler && (
                <p className="meldung fehler" role="alert">
                  {fehler}
                </p>
              )}
              <div className="reihe" style={{ gap: 10, flexWrap: "wrap" }}>
                {offen.totp && (
                  <button type="submit" className="knopf" disabled={laeuft}>
                    {laeuft ? t.pruefe : t.bestaetigen}
                  </button>
                )}
                <button type="button" className="knopf geist" onClick={() => schliessen(false)}>
                  {t.abbrechen}
                </button>
              </div>
            </form>
          )}
        </dialog>
      )}
    </Kontext.Provider>
  );
}

/**
 * Download-Link für große Exporte (Protokoll als CSV, Datenbank-Sicherung): fragt vorher über useGrosseAktion() nach
 * dem Zwei-Faktor-Code und startet den Download erst danach. Die Route prüft am Server noch einmal (grosseAktionErlaubt).
 */
export function GrosserDownload({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const bestaetigt = useGrosseAktion();
  return (
    <a
      href={href}
      className={className}
      download
      data-grosser-download
      onClick={async (e) => {
        e.preventDefault();
        const ok = await bestaetigt(async () => true);
        if (ok) window.location.assign(href);
      }}
    >
      {children}
    </a>
  );
}
