import Link from "next/link";
import { demoZurRegistrierung } from "@/app/demo/aktionen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/**
 * Demo-Konto auf /hochladen (und /hochladen/meins): Hochladen ist in der Demo aus (lib/selbst-bauen.ts selbstBauenAn).
 * Statt einer 404-Seite erklärt diese Seite kurz, wie es im eigenen Konto geht, mit „Kostenlos starten“ (beendet die
 * Demo und öffnet die Registrierung – angemeldet leitet /registrieren sonst nach Heute um).
 */
export default async function DemoHochladen() {
  const t = TEXTE[await spracheAktuell()].demo;
  return (
    <main className="seite" data-test="demo-hochladen">
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">{t.kicker}</span>
        <h1>{t.titel}</h1>
        <p className="lead">{t.lead}</p>
      </header>
      <section className="panel stapel" style={{ gap: 10 }}>
        <ol className="stapel" style={{ gap: 8, margin: 0, paddingLeft: 20 }}>
          {t.schritte.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="leise klein">{t.hinweis}</p>
        <div className="reihe" style={{ gap: 12, justifyContent: "flex-start", flexWrap: "wrap" }}>
          <form action={demoZurRegistrierung}>
            <button className="knopf lime" type="submit" data-test="demo-hochladen-starten">
              {t.starten}
            </button>
          </form>
          <Link href="/" className="knopf geist">
            {t.zurueck}
          </Link>
        </div>
        <p className="leise klein">{t.startenKlein}</p>
      </section>
    </main>
  );
}
