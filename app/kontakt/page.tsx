import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken } from "@/components/oeffentlich/Symbole";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import KontaktFormular from "./KontaktFormular";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Kontakt · Prepped",
  beschreibung: "Schreib uns: Fragen, Ideen oder Probleme mit Prepped. Wir antworten per E-Mail.",
  pfad: "/kontakt",
});

/** Kontakt (Etappe 6): Nachricht landet im Admin unter Postfach → Feedback. */
export default function KontaktSeite() {
  return (
    <OeffentlicherRahmen seite="kontakt" familie="f2">
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label="Pfad">
            <Link href="/">prepped</Link>
            <span>/</span>
            <span>Kontakt</span>
          </nav>
          <h1 id="titel">
            {"Schreib "}
            <span className="o-mark">
              uns.
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">Wir antworten per E-Mail.</p>
        </div>
      </section>
      <section className="o-abschnitt o-kt-abschnitt" aria-label="Kontaktformular">
        <div className="o-innen o-kt-raster">
          <KontaktFormular />
          <aside className="o-kt-seite">
            <div className="o-kt-hinweis">
              <b>Schulen</b>
              <p>
                {"Anfragen für den Schul-Plan bitte über "}
                <Link href="/fuer-schulen#anfrage">Für Schulen</Link>.
              </p>
            </div>
            <p className="o-kt-weiter" id="kontakt-mail">
              {"Oder schreib direkt an "}
              <a href={`mailto:${KONTAKT_MAIL}`}>{KONTAKT_MAIL}</a>
            </p>
            <p className="o-kt-weiter">
              {"Vielleicht schon beantwortet: "}
              <Link href="/faq">FAQ</Link>
              {" · "}
              <Link href="/hilfe">Hilfe</Link>
            </p>
          </aside>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
