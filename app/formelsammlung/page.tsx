import type { Metadata } from "next";
import { FORMELSAMMLUNG, FORMELSAMMLUNG_KAPITEL, formelsammlungPdf } from "@/lib/formelsammlung";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { FunktionGenutzt } from "@/components/NutzungPunkt";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Die offizielle Formelsammlung der Mathematik-Matura: PDF öffnen oder gleich zu einem Kapitel springen */
export default async function FormelsammlungSeite() {
  await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <FunktionGenutzt funktion="formelsammlung" />
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">{t.mathematik}</span>
        <h1>{t.titel}</h1>
        <p className="lead">{t.lead}</p>
      </header>

      <section className="panel stapel" style={{ gap: 10 }}>
        <div className="stapel" style={{ gap: 2 }}>
          <b>{FORMELSAMMLUNG.titel}</b>
          <span className="leise klein">{FORMELSAMMLUNG.untertitel}</span>
          <span className="leise klein">
            {t.stand(FORMELSAMMLUNG.stand, FORMELSAMMLUNG.seiten)}
            {FORMELSAMMLUNG.herausgeber}
          </span>
        </div>
        <div className="reihe">
          <a className="knopf" href={formelsammlungPdf()} target="_blank" rel="noopener">
            {t.pdfOeffnen}
          </a>
          <a className="knopf geist" href={`${formelsammlungPdf()}?download=1`}>
            {t.herunterladen}
          </a>
        </div>
      </section>

      <section className="stapel" style={{ gap: 10 }} aria-label={t.kapitel}>
        <h2>{t.kapitel}</h2>
        <ol className="formel-kapitel">
          {FORMELSAMMLUNG_KAPITEL.map((k) => (
            <li key={k.nr}>
              <a href={formelsammlungPdf(k.seite)} target="_blank" rel="noopener">
                <span className="mono leise">{k.nr}</span>
                <span>{k.titel}</span>
                <span className="leise klein">{t.seite(k.seite)}</span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <p className="leise klein">
        {t.neueste}{" "}
        <a href={FORMELSAMMLUNG.original} target="_blank" rel="noopener noreferrer">
          matura.gv.at
        </a>
        {t.schreibweise}
      </p>
      <p className="leise klein" id="formel-quelle">
        {t.quelle}{" "}
        <a href={FORMELSAMMLUNG.lizenzUrl} target="_blank" rel="noopener noreferrer">
          CC BY 4.0
        </a>
        {t.quelleNach}
      </p>
    </main>
  );
}
