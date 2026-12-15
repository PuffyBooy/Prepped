import type { Metadata } from "next";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { InfoAbschnitt, InfoBand, InfoHeld, InfoKarten, InfoText, type InfoTeil } from "@/components/oeffentlich/info/Teile";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { betreiberLesen } from "@/lib/rechtliches";
import type { Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/ueber-uns", sprache });
}

function Absaetze({ absaetze, sprache }: { absaetze: InfoTeil[][]; sprache: Sprache }) {
  return (
    <div className="o-info-text">
      {absaetze.map((teile, i) => (
        <p key={i}>
          <InfoText teile={teile} sprache={sprache} />
        </p>
      ))}
    </div>
  );
}

/**
 * Über uns: wer Prepped baut (Name aus dem Impressum, nur wenn eingetragen), warum, unsere Regeln, Mitmachen.
 * Keine Zahlen, keine Stimmen, keine Partner: nur, was belegt ist.
 */
export default async function UeberUnsSeite() {
  const [lage, sprache, betreiber] = await Promise.all([oeffentlicheLage(), spracheAktuell(), betreiberLesen()]);
  const t = TEXTE[sprache];
  // nur der Name einer Privatperson (Verein/Unternehmen/Schule hätten einen anderen Satz)
  const name = betreiber.name?.trim() || null;

  return (
    <OeffentlicherRahmen seite="ueber-uns" familie="f2">
      <InfoHeld sprache={sprache} pfad={t.pfad.seite} pfadLabel={t.pfad.label} titel={t.titel} mark={t.titelMark} unter={t.unter} />
      <InfoAbschnitt id="wer" kicker={t.wer.kicker} titel={t.wer.titel}>
        <div className="o-info-zwei">
          <Absaetze absaetze={t.wer.text(name)} sprache={sprache} />
          <div>
            <h3 className="o-info-zwischen">{t.warum.titel}</h3>
            <Absaetze absaetze={t.warum.text} sprache={sprache} />
          </div>
        </div>
      </InfoAbschnitt>
      <InfoAbschnitt id="wichtig" kicker={t.wichtig.kicker} titel={t.wichtig.titel}>
        <InfoKarten karten={t.wichtig.karten(lage.unter14)} sprache={sprache} />
      </InfoAbschnitt>
      <InfoAbschnitt id="mitmachen" kicker={t.mitmachen.kicker} titel={t.mitmachen.titel}>
        <InfoKarten karten={t.mitmachen.karten} sprache={sprache} />
      </InfoAbschnitt>
      <InfoBand
        sprache={sprache}
        titel={t.band.titel}
        text={lage.demo ? t.band.text : t.band.textOhneDemo}
        knopf={{ text: t.band.knopf, href: "/registrieren" }}
        zweiter={lage.demo ? { text: t.band.zweiter, href: "/demo" } : { text: t.band.kontakt, href: "/kontakt" }}
      />
    </OeffentlicherRahmen>
  );
}
