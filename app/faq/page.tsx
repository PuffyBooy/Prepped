import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Ok } from "@/components/oeffentlich/Symbole";
import { faqGruppen } from "@/lib/faq";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import StrukturDaten from "../StrukturDaten";
import FaqListe from "./FaqListe";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Häufige Fragen · Prepped",
  beschreibung: "Antworten zu Prepped: gratis in der Startphase, Plus, KI-Tutor, Datenschutz, Fragen von Eltern und Schulen.",
  pfad: "/faq",
});

/** FAQ (Etappe 6): Fragen aus lib/faq.ts, dazu die FAQPage-Daten für Suchmaschinen. */
export default async function FaqSeite() {
  const gruppen = faqGruppen(await oeffentlicheLage());
  return (
    <OeffentlicherRahmen seite="faq" familie="f2" aktiv="faq">
      <StrukturDaten fragen={gruppen.flatMap((g) => g.fragen)} pfad="/faq" />
      <FaqListe gruppen={gruppen} />
    <section className="o-nacht o-nacht-band" id="frage" aria-labelledby="t-frage">
      <div className="o-innen o-kontaktband">
        <div>
          <span className="o-kicker">
            <Ok />
            Noch offen?
          </span>
          <h2 id="t-frage">
            {"Frage nicht dabei? "}
            <span className="o-hl">Schreib uns.</span>
          </h2>
          <p className="o-lead">Wir antworten persönlich. Gute Fragen landen danach hier im FAQ.</p>
        </div>
        <div className="o-fq-wege">
          <Link className="o-fq-weg o-hellinsel" href="/kontakt">
            <span className="o-fq-weg-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="M4 7l8 6 8-6" />
              </svg>
            </span>
            {" "}
            <span>
              <b>Nachricht schreiben</b>
              <small>Antwort von einem Menschen</small>
            </span>
            {" "}
            <svg className="o-fq-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <Link className="o-fq-weg" href="/hilfe">
            <span className="o-fq-weg-icon">?</span>
            {" "}
            <span>
              <b>Hilfe-Center</b>
              <small>Anleitungen zu allem in Prepped</small>
            </span>
            {" "}
            <svg className="o-fq-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <Link className="o-fq-weg" href="/fuer-schulen#anfrage">
            <span className="o-fq-weg-icon">
              <Ok />
            </span>
            {" "}
            <span>
              <b>Anfrage für Schulen</b>
              <small>Für Lehrkräfte, Direktion und Träger</small>
            </span>
            {" "}
            <svg className="o-fq-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
