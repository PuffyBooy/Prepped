import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken } from "@/components/oeffentlich/Symbole";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import KontaktFormular from "./KontaktFormular";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/kontakt", sprache });
}

/** Kontakt (Etappe 6): Nachricht landet im Admin unter Postfach → Feedback. Zweisprachig: Texte aus ./texte.ts. */
export default async function KontaktSeite() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return (
    <OeffentlicherRahmen seite="kontakt" familie="f2">
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label={t.pfad.label}>
            <Link href={link(sprache, "/")}>prepped</Link>
            <span>/</span>
            <span>{t.pfad.seite}</span>
          </nav>
          <h1 id="titel">
            {t.titel}
            <span className="o-mark">
              {t.titelMark}
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">{t.unter}</p>
        </div>
      </section>
      <section className="o-abschnitt o-kt-abschnitt" aria-label={t.formularLabel}>
        <div className="o-innen o-kt-raster">
          <KontaktFormular t={t.formular} sprache={sprache} />
          <aside className="o-kt-seite">
            <div className="o-kt-hinweis">
              <b>{t.schulen}</b>
              <p>
                {t.schulenVor}
                <Link href={link(sprache, "/fuer-schulen#anfrage")}>{t.schulenLink}</Link>.
              </p>
            </div>
            <p className="o-kt-weiter" id="kontakt-mail">
              {t.mailVor}
              <a href={`mailto:${KONTAKT_MAIL}`}>{KONTAKT_MAIL}</a>
            </p>
            <p className="o-kt-weiter">
              {t.beantwortet}
              <Link href={link(sprache, "/faq")}>{t.faq}</Link>
              {" · "}
              <Link href="/hilfe">{t.hilfe}</Link>
            </p>
          </aside>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
