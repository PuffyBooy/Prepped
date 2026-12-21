import type { Metadata } from "next";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { InfoAbschnitt, InfoBand, InfoHeld, InfoKartenMehr, InfoText } from "@/components/oeffentlich/info/Teile";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/kooperationen", sprache });
}

/**
 * Kooperationen (früher /fuer-firmen, leitet in next.config.ts weiter): drei Wege mit Kurzzeile und „Mehr dazu“, eine
 * Datenzusage, Anfrage über das Kontaktformular mit Thema „kooperation“ (app/kontakt) oder per Mail an KONTAKT_MAIL.
 * Keine Preise, keine Logos, keine Partner.
 */
export default async function KooperationenSeite() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return (
    <OeffentlicherRahmen seite="kooperationen" familie="f2">
      <InfoHeld sprache={sprache} pfad={t.pfad.seite} pfadLabel={t.pfad.label} titel={t.titel} mark={t.titelMark} unter={t.unter} />
      <InfoAbschnitt id="wege" kicker={t.wege.kicker} titel={t.wege.titel}>
        <InfoKartenMehr karten={t.wege.karten} sprache={sprache} mehrDazu={t.mehrDazu} />
      </InfoAbschnitt>
      <InfoAbschnitt id="daten" kicker={t.daten.kicker} titel={t.daten.titel}>
        <p className="o-info-kasten">
          <InfoText teile={t.daten.text} sprache={sprache} />
        </p>
      </InfoAbschnitt>
      <InfoBand
        sprache={sprache}
        titel={t.band.titel}
        text={t.band.text(KONTAKT_MAIL)}
        knopf={{ text: t.band.knopf, href: "/kontakt?thema=kooperation" }}
        zweiter={{ text: t.band.zweiter, href: `mailto:${KONTAKT_MAIL}?subject=${encodeURIComponent(sprache === "de" ? "Kooperation" : "Partnership")}` }}
      />
    </OeffentlicherRahmen>
  );
}
