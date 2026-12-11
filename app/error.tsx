"use client";
import Link from "next/link";
import { useEffect } from "react";
import { fehlerSenden } from "@/components/FehlerMelder";
import { useSprache } from "@/components/SprachKontext";
import { HEUTE_TEXTE } from "./heute-texte";

/**
 * Wenn beim Anzeigen oder bei einer Aktion etwas schiefgeht. Die Kopfzeile (und beim „Als Nutzer ansehen“
 * die Leiste „Zurück zum Admin“) bleibt dabei stehen.
 */
export default function Fehler({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = HEUTE_TEXTE[useSprache()].fehler;
  // Fehler im Browser (ohne digest) an den Fehler-Sammler; Server-Fehler meldet der Server selbst
  useEffect(() => {
    if (!error.digest) fehlerSenden(error);
  }, [error]);
  // Details zum Fehler stehen nur im Server-Log (instrumentation.ts); hier nur die Nummer zum Nachschauen
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <section className="panel stapel">
        <h1 style={{ fontSize: 26 }}>{t.titel}</h1>
        <p>{t.text}</p>
        {error.digest && <p className="leise klein mono">{t.nr} {error.digest}</p>}
        <p className="leise klein">{t.ansicht}</p>
        <div className="reihe">
          <button type="button" className="knopf" onClick={() => reset()}>
            {t.nochmal}
          </button>
          <Link href="/" className="knopf geist">
            {t.startseite}
          </Link>
        </div>
      </section>
    </main>
  );
}
