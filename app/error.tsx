"use client";
import Link from "next/link";

/**
 * Wenn beim Anzeigen oder bei einer Aktion etwas schiefgeht. Die Kopfzeile (und beim „Als Nutzer ansehen“
 * die Leiste „Zurück zum Admin“) bleibt dabei stehen.
 */
export default function Fehler({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Details zum Fehler stehen nur im Server-Log (instrumentation.ts); hier nur die Nummer zum Nachschauen
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <section className="panel stapel">
        <h1 style={{ fontSize: 26 }}>Das hat nicht geklappt</h1>
        <p>Bitte versuch es gleich noch einmal. Wenn der Fehler bleibt, sag dem Admin Bescheid.</p>
        {error.digest && <p className="leise klein mono">Fehler-Nr. {error.digest}</p>}
        <p className="leise klein">Siehst du die Seite gerade „als andere Person“ an? Dann kann man nichts ändern – zuerst oben „Zurück zum Admin“.</p>
        <div className="reihe">
          <button type="button" className="knopf" onClick={() => reset()}>
            Nochmal versuchen
          </button>
          <Link href="/" className="knopf geist">
            Zur Startseite
          </Link>
        </div>
      </section>
    </main>
  );
}
