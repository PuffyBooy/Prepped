"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

type Anbieter = "google" | "apple";

const GOOGLE = (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const APPLE = (
  <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">
    <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
  </svg>
);

// Knopf-Texte: components/kleine-texte.ts (sozial.google, sozial.apple)

/**
 * Etappe 9 · Knöpfe „Mit Google weiter“ / „Mit Apple weiter“ (Anmelden, Registrieren, Einladung). Welche es gibt,
 * entscheidet der Server (lib/sozial-login.ts sozialSichtbar) – ohne Anbieter wird nichts gezeigt.
 * Neue Konten landen danach auf „Fast fertig“ (app/fast-fertig), Fehler auf /login?sozial=<code>.
 */
export default function SozialKnoepfe({ anbieter, weiter, oder: oderVorgabe }: { anbieter: Anbieter[]; weiter?: string | null; oder?: string | null }) {
  const t = TEXTE[useSprache()].sozial;
  const oder = oderVorgabe === undefined ? t.oder : oderVorgabe;
  const [laedt, setLaedt] = useState<Anbieter | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  if (!anbieter.length) return null;

  async function los(a: Anbieter) {
    setFehler(null);
    setLaedt(a);
    const { error } = await authClient.signIn
      .social({ provider: a, callbackURL: weiter || "/", newUserCallbackURL: "/", errorCallbackURL: "/login" })
      .catch(() => ({ error: { message: "" } }));
    if (error) {
      setLaedt(null);
      setFehler(t.fehler);
    }
  }

  return (
    <div className="stapel" style={{ gap: 10 }} data-test="sozial-knoepfe">
      <div className="auth-knoepfe">
        {anbieter.map((a) => (
          <button key={a} type="button" className="auth-knopf zweit" id={`mit-${a}`} onClick={() => void los(a)} disabled={laedt !== null}>
            {a === "google" ? GOOGLE : APPLE} {laedt === a ? t.moment : t[a]}
          </button>
        ))}
      </div>
      {fehler && (
        <p className="meldung fehler klein" role="alert">
          {fehler}
        </p>
      )}
      {oder && <div className="auth-oder">{oder}</div>}
    </div>
  );
}
