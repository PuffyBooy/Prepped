import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Ok } from "@/components/oeffentlich/Symbole";
import { faqGruppen } from "@/lib/faq";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import StrukturDaten from "../StrukturDaten";
import FaqListe from "./FaqListe";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].meta;
  return oeffentlicheSeite({ titel: t.titel, beschreibung: t.beschreibung, pfad: "/faq", sprache });
}

/** FAQ (Etappe 6): Fragen aus lib/faq.ts, dazu die FAQPage-Daten für Suchmaschinen. Deutsch leitet auf /hilfe#fragen. */
export default async function FaqSeite() {
  const sprache = await spracheAktuell();
  // Deutsch: FAQ und Hilfe sind eine Seite (/hilfe#fragen). Englisch (/en/faq) bleibt, bis es eine englische Hilfe gibt.
  if (sprache === "de") permanentRedirect("/hilfe#fragen");
  const t = TEXTE[sprache].band;
  const gruppen = faqGruppen(await oeffentlicheLage(), sprache);
  return (
    <OeffentlicherRahmen seite="faq" familie="f2" aktiv="faq">
      <StrukturDaten fragen={gruppen.flatMap((g) => g.fragen)} pfad={link(sprache, "/faq")} sprache={sprache} />
      <FaqListe gruppen={gruppen} sprache={sprache} />
    <section className="o-nacht o-nacht-band" id="frage" aria-labelledby="t-frage">
      <div className="o-innen o-kontaktband">
        <div>
          <span className="o-kicker">
            <Ok />
            {t.kicker}
          </span>
          <h2 id="t-frage">
            {t.titel}
            <span className="o-hl">{t.titelHl}</span>
          </h2>
          <p className="o-lead">{t.lead}</p>
        </div>
        <div className="o-fq-wege">
          <Link className="o-fq-weg o-hellinsel" href={link(sprache, "/kontakt")}>
            <span className="o-fq-weg-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="M4 7l8 6 8-6" />
              </svg>
            </span>
            {" "}
            <span>
              <b>{t.nachricht}</b>
              <small>{t.nachrichtKlein}</small>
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
              <b>{t.hilfe}</b>
              <small>{t.hilfeKlein}</small>
            </span>
            {" "}
            <svg className="o-fq-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <Link className="o-fq-weg" href={link(sprache, "/fuer-schulen#anfrage")}>
            <span className="o-fq-weg-icon">
              <Ok />
            </span>
            {" "}
            <span>
              <b>{t.schulen}</b>
              <small>{t.schulenKlein}</small>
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
