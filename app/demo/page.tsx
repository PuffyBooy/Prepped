import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import Link from "next/link";
import DemoStart from "./DemoStart";
import "../landing.css";
import Logo from "@/components/Logo";
import { DEMO_STUNDEN } from "@/lib/demo";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Prepped ausprobieren",
  beschreibung: "Prepped mit einem Klick ausprobieren – als Schüler:in oder Lehrkraft, mit fertiger Beispielklasse. Ohne Anmeldung.",
  pfad: "/demo",
});

/** Demo zum Ausprobieren: eigene Beispielklasse, als Schüler:in oder Lehrkraft. */
export default async function DemoSeite() {
  const ich = await nutzerLesen();
  return (
    <div className="lp dm-start">
      {!ich && (
        <header className="lp-kopf">
          <div className="lp-innen lp-kopf-innen">
            <Link href="/" className="logo" aria-label="Prepped Startseite">
              <Logo groesse={30} />
            </Link>
            <nav className="lp-nav" aria-label="Demo">
              <span className="leise">Demo</span>
            </nav>
            <Link href="/login" className="knopf geist klein">
              Anmelden
            </Link>
          </div>
        </header>
      )}
      <main className="lp-innen dm-start-innen">
        <div className="dm-start-kopf">
          <span className="tag lp-auf lp-v1">Demo</span>
          <h1 className="lp-titel dm-start-titel">
            <span className="lp-auf lp-v2">Probier es aus.</span>
          </h1>
          <p className="lp-unter lp-auf lp-v3">
            Eine fertige Beispielklasse, nur für dich. Klick dich durch – nach {DEMO_STUNDEN} Stunden ist alles wieder weg.
          </p>
        </div>

        {ich && !ich.demo ? (
          <p className="meldung fehler">
            Du bist als <b>{ich.benutzername}</b> angemeldet. Die Demo startet in einem eigenen Konto – du wirst dafür abgemeldet.
          </p>
        ) : null}

        <DemoStart laeuft={Boolean(ich?.demo)} />

        <p className="dm-start-fuss leise">
          Lieber erst zuschauen? <Link href="/demo/rundgang">▶ Zeig mir, wie es geht</Link>
        </p>
        <p className="leise klein dm-start-fuss">
          In der Demo gehen keine Mails raus, der KI-Tutor antwortet nicht und Hochladen ist aus. Alles andere funktioniert wie echt.
        </p>
      </main>
    </div>
  );
}
