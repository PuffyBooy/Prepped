import type { Metadata } from "next";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Antwort } from "@/components/oeffentlich/Fragen";
import { InfoAbschnitt, InfoBand, InfoFragen, InfoHeld, InfoKarten, InfoSchritte } from "@/components/oeffentlich/info/Teile";
import { ELTERN_LINK_TAGE } from "@/lib/eltern";
import { faqGruppen, startFragen, type Frage } from "@/lib/faq";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { schalterAn } from "@/lib/schalter";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import StrukturDaten from "../StrukturDaten";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/fuer-eltern", sprache });
}

/**
 * Für Eltern: was Prepped ist, keine fertigen Hausübungen, Zustimmung unter 14 (nur wenn der Schalter „eltern_zustimmung“
 * für alle gilt; die vier Schritte aufklappbar), Daten (dieselbe Antwort wie in lib/faq.ts), Kosten (Bezahlen-Text nur, wenn
 * „bezahlen“ für alle an ist).
 */
export default async function FuerElternSeite() {
  const [lage, sprache, bezahlen] = await Promise.all([oeffentlicheLage(), spracheAktuell(), schalterAn("bezahlen", null)]);
  const t = TEXTE[sprache];
  const fakten = { tage: ELTERN_LINK_TAGE, bis: lage.sp?.bis ?? null, gruender: lage.sp?.gruenderMonate ?? 0 };
  // Daten-Antwort aus lib/faq.ts (Gruppe „Datenschutz & Schulen“, erste Frage) – eine Quelle mit /faq und der Datenschutzerklärung
  const daten = faqGruppen(lage, sprache).find((g) => g.id === "datenschutz-schulen")?.fragen[0];
  const gratis = startFragen(lage, sprache)[0];
  const fragen: Frage[] = [
    { f: t.fragen.hausuebung.f, a: [t.fragen.hausuebung.a] },
    gratis,
    { f: t.fragen.schule.f, a: [t.fragen.schule.a] },
    { f: t.fragen.loeschen.f, a: [t.fragen.loeschen.a] },
  ].filter((q): q is Frage => !!q);

  return (
    <OeffentlicherRahmen seite="fuer-eltern" familie="f2">
      <StrukturDaten fragen={fragen} pfad={link(sprache, "/fuer-eltern")} sprache={sprache} />
      <InfoHeld sprache={sprache} pfad={t.pfad.seite} pfadLabel={t.pfad.label} titel={t.titel} mark={t.titelMark} unter={t.unter} />
      <InfoAbschnitt id="was" kicker={t.was.kicker} titel={t.was.titel} lead={t.was.lead}>
        <InfoKarten karten={t.was.karten} sprache={sprache} />
      </InfoAbschnitt>
      {lage.unter14 && (
        <InfoAbschnitt id="unter-14" kicker={t.unter14.kicker} titel={t.unter14.titel} lead={t.unter14.lead}>
          <p className="o-info-kasten">{t.unter14.ohne}</p>
          <details className="o-eltern-mehr">
            <summary>{t.unter14.wie}</summary>
            <InfoSchritte schritte={t.unter14.schritte(fakten)} />
          </details>
        </InfoAbschnitt>
      )}
      {daten && (
        <InfoAbschnitt id="daten" kicker={t.daten.kicker} titel={t.daten.titel}>
          <p className="o-lead">{t.daten.kurz}</p>
          <details className="o-eltern-mehr">
            <summary>{t.daten.mehr}</summary>
            <p className="o-info-kasten">
              <Antwort a={daten.a} />
            </p>
          </details>
        </InfoAbschnitt>
      )}
      <InfoAbschnitt id="kosten" kicker={t.kosten.kicker} titel={t.kosten.titel}>
        <InfoKarten karten={t.kosten.karten(fakten, bezahlen)} sprache={sprache} />
      </InfoAbschnitt>
      <InfoFragen id="fragen" kicker={t.fragen.kicker} titel={t.fragen.titel} fragen={fragen} />
      <InfoBand
        sprache={sprache}
        titel={t.band.titel}
        text={t.band.text}
        knopf={{ text: t.band.knopf, href: "/kontakt?thema=eltern" }}
        zweiter={lage.demo ? { text: t.band.zweiter, href: "/demo" } : undefined}
      />
    </OeffentlicherRahmen>
  );
}
