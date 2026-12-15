import type { Metadata } from "next";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { InfoAbschnitt, InfoBand, InfoHeld, InfoKarten, InfoSchritte, InfoText } from "@/components/oeffentlich/info/Teile";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/fuer-firmen", sprache });
}

/**
 * Zusammenarbeit & Sponsoring: Wege (Beispiele), klare Grenzen (keine Werbung, keine Daten), Ablauf, Anfrage über das
 * Kontaktformular mit Thema „firmen“ (app/kontakt) oder per Mail an KONTAKT_MAIL. Keine Preise, keine Logos, keine Partner.
 */
export default async function FuerFirmenSeite() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return (
    <OeffentlicherRahmen seite="fuer-firmen" familie="f2">
      <InfoHeld sprache={sprache} pfad={t.pfad.seite} pfadLabel={t.pfad.label} titel={t.titel} mark={t.titelMark} unter={t.unter} />
      <InfoAbschnitt id="wege" kicker={t.wege.kicker} titel={t.wege.titel} lead={t.wege.lead}>
        <InfoKarten karten={t.wege.karten} sprache={sprache} />
      </InfoAbschnitt>
      <InfoAbschnitt id="grenzen" kicker={t.regeln.kicker} titel={t.regeln.titel}>
        <p className="o-info-kasten">
          <InfoText teile={t.regeln.text} sprache={sprache} />
        </p>
      </InfoAbschnitt>
      <InfoAbschnitt id="ablauf" kicker={t.ablauf.kicker} titel={t.ablauf.titel}>
        <InfoSchritte schritte={t.ablauf.schritte} />
      </InfoAbschnitt>
      <InfoBand
        sprache={sprache}
        titel={t.band.titel}
        text={t.band.text(KONTAKT_MAIL)}
        knopf={{ text: t.band.knopf, href: "/kontakt?thema=firmen" }}
        zweiter={{ text: t.band.zweiter, href: `mailto:${KONTAKT_MAIL}?subject=${encodeURIComponent(sprache === "de" ? "Zusammenarbeit" : "Partnership")}` }}
      />
    </OeffentlicherRahmen>
  );
}
