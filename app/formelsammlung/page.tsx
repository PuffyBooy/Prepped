import type { Metadata } from "next";
import { FORMELSAMMLUNG, FORMELSAMMLUNG_KAPITEL, formelsammlungPdf } from "@/lib/formelsammlung";
import { nutzerPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Formelsammlung" };

/** Die offizielle Formelsammlung der Mathematik-Matura: PDF öffnen oder gleich zu einem Kapitel springen */
export default async function FormelsammlungSeite() {
  await nutzerPflicht();
  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">Mathematik</span>
        <h1>Formelsammlung</h1>
        <p className="lead">
          Die offizielle Formelsammlung der Mathematik-Matura – dieselbe, die du bei der Matura verwenden darfst. Ob sie auch bei Schularbeiten erlaubt ist,
          sagt dir deine Lehrkraft.
        </p>
      </header>

      <section className="panel stapel" style={{ gap: 10 }}>
        <div className="stapel" style={{ gap: 2 }}>
          <b>{FORMELSAMMLUNG.titel}</b>
          <span className="leise klein">{FORMELSAMMLUNG.untertitel}</span>
          <span className="leise klein">
            Stand {FORMELSAMMLUNG.stand} · {FORMELSAMMLUNG.seiten} Seiten · {FORMELSAMMLUNG.herausgeber}
          </span>
        </div>
        <div className="reihe">
          <a className="knopf" href={formelsammlungPdf()} target="_blank" rel="noopener">
            📐 PDF öffnen
          </a>
          <a className="knopf geist" href={`${formelsammlungPdf()}?download=1`}>
            Herunterladen
          </a>
        </div>
      </section>

      <section className="stapel" style={{ gap: 10 }} aria-label="Kapitel">
        <h2>Kapitel</h2>
        <ol className="formel-kapitel">
          {FORMELSAMMLUNG_KAPITEL.map((k) => (
            <li key={k.nr}>
              <a href={formelsammlungPdf(k.seite)} target="_blank" rel="noopener">
                <span className="mono leise">{k.nr}</span>
                <span>{k.titel}</span>
                <span className="leise klein">S. {k.seite}</span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <p className="leise klein">
        Die neueste Fassung gibt es immer auf{" "}
        <a href={FORMELSAMMLUNG.original} target="_blank" rel="noopener noreferrer">
          matura.gv.at
        </a>
        . Prepped baut Matura-Aufgaben in derselben Schreibweise.
      </p>
    </main>
  );
}
