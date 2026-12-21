import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken } from "@/components/oeffentlich/Symbole";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import { SOCIAL } from "@/lib/social";
import KontaktFormular from "./KontaktFormular";
import { themaAus, TEXTE } from "./texte";

type Props = { searchParams: Promise<{ thema?: string | string[] }> };

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/kontakt", sprache });
}

/**
 * Kontakt (Etappe 6): Nachricht landet im Admin unter Postfach → Feedback. Zweisprachig: Texte aus ./texte.ts.
 * ?thema=eltern|schule|kooperation|presse|fehler wählt das Thema im Formular vor (Links von /fuer-eltern, /kooperationen …).
 */
export default async function KontaktSeite({ searchParams }: Props) {
  const [sprache, sp] = await Promise.all([spracheAktuell(), searchParams]);
  const thema = themaAus(sp.thema);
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
          <KontaktFormular key={thema} t={t.formular} sprache={sprache} thema={thema} />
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
              {t.instagram}
              <a href={SOCIAL[0].href} rel="noopener" target="_blank">
                @preppedat
              </a>
              . {t.instagramZeit}
            </p>
            <p className="o-kt-weiter">
              {t.beantwortet}
              <Link href="/hilfe#fragen">{t.hilfe}</Link>
            </p>
            <p className="o-kt-weiter">
              {t.mehr}:{" "}
              <Link href={link(sprache, "/fuer-eltern")}>{t.mehrLinks.eltern}</Link>
              {" · "}
              <Link href={link(sprache, "/kooperationen")}>{t.mehrLinks.kooperation}</Link>
              {" · "}
              <Link href={link(sprache, "/ueber-uns")}>{t.mehrLinks.ueberUns}</Link>
            </p>
          </aside>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
