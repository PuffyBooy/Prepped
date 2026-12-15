import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Pfeil } from "@/components/oeffentlich/Symbole";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { nutzerLesen } from "@/lib/session";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import Rechner from "./Rechner";
import { TEXTE } from "./texte";
import "@/components/oeffentlich/css/notenrechner.css";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/notenrechner", sprache });
}

/**
 * Öffentlicher Notenrechner (ohne Login, für Google): Punkte → Note 1–5 mit dem Schlüssel der Lehrkraft und
 * „Welche Note brauchst du noch?“. Gerechnet wird im Browser (./Rechner.tsx), gespeichert höchstens im localStorage.
 * Der Hinweis „kein gesetzlicher Schlüssel“ steht immer oben (lib/ratgeber/artikel/notenschluessel-schularbeit.ts).
 * Eingeloggt führt der Knopf unten zum Notenrechner in der App (/uebungen/notenrechner), der pro Fach speichert.
 */
export default async function NotenrechnerOeffentlich() {
  const [sprache, ich] = await Promise.all([spracheAktuell(), nutzerLesen()]);
  const t = TEXTE[sprache];
  return (
    <OeffentlicherRahmen seite="notenrechner" familie="f2" aktiv="ratgeber">
      <section className="o-seitenheld o-mitte o-nr-held" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label={t.pfadLabel}>
            <Link href={link(sprache, "/")}>Prepped</Link>
            <span aria-hidden="true">›</span>
            <Link href={link(sprache, "/ratgeber")}>{t.ratgeber}</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{t.brot}</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {t.etikett}
          </span>
          <h1 id="titel">
            {t.h1}
            <span className="o-mark">
              {t.h1Mark}
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">{t.unter}</p>
        </div>
      </section>

      <section className="o-abschnitt o-nr-abschnitt" aria-label={t.brot}>
        <div className="o-innen o-nr-innen">
          <div className="o-nr-gesetz" role="note">
            <b>{t.gesetz.titel}</b>
            <p>{t.gesetz.text}</p>
            {sprache === "de" && (
              <Link href="/ratgeber/notenschluessel-schularbeit">
                {t.gesetz.artikel}
                <Pfeil />
              </Link>
            )}
          </div>
          <Rechner />
          <div className="o-rg-prepped o-rg-prepped-breit o-nr-speichern">
            <div>
              <h2>{t.speichern.titel}</h2>
              <p>{t.speichern.text}</p>
            </div>
            <Link className="o-knopf o-klein" href={ich ? "/uebungen/notenrechner" : "/registrieren"} data-test="nr-speichern">
              {ich ? t.speichern.eingeloggt : t.speichern.knopf}
              <Pfeil />
            </Link>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
