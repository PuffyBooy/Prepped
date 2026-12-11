import type { RatgeberArtikel } from "./typ";
import schularbeitVorbereiten from "./artikel/schularbeit-vorbereiten";
import zentralmaturaMathematik from "./artikel/zentralmatura-mathematik";
import maturaLernplan from "./artikel/matura-lernplan";
import matura2027Aenderungen from "./artikel/matura-2027-aenderungen";
import muendlicheMatura from "./artikel/muendliche-matura";
import kompensationspruefung from "./artikel/kompensationspruefung";
import deutschMaturaTextsorten from "./artikel/deutsch-matura-textsorten";
import maturaEnglischWriting from "./artikel/matura-englisch-writing";
import notenschluesselSchularbeit from "./artikel/notenschluessel-schularbeit";
import nachpruefungLernen from "./artikel/nachpruefung-lernen";
import nachhilfeKosten from "./artikel/nachhilfe-kosten";
import lernkartenLernen from "./artikel/lernkarten-lernen";
import vokabelnLernen from "./artikel/vokabeln-lernen";
import pruefungsangst from "./artikel/pruefungsangst";
import ausMitschriftLernen from "./artikel/aus-mitschrift-lernen";
import kiZumLernen from "./artikel/ki-zum-lernen";
import mathematik from "./artikel/mathematik";
import englisch from "./artikel/englisch";
import deutsch from "./artikel/deutsch";
import latein from "./artikel/latein";
import franzoesisch from "./artikel/franzoesisch";
import biologie from "./artikel/biologie";

export const ARTIKEL: RatgeberArtikel[] = [
  schularbeitVorbereiten,
  zentralmaturaMathematik,
  maturaLernplan,
  matura2027Aenderungen,
  muendlicheMatura,
  kompensationspruefung,
  deutschMaturaTextsorten,
  maturaEnglischWriting,
  lernkartenLernen,
  vokabelnLernen,
  pruefungsangst,
  ausMitschriftLernen,
  kiZumLernen,
  notenschluesselSchularbeit,
  nachpruefungLernen,
  nachhilfeKosten,
  mathematik,
  englisch,
  deutsch,
  latein,
  franzoesisch,
  biologie,
];

export function artikel(slug: string): RatgeberArtikel | undefined {
  return ARTIKEL.find((a) => a.slug === slug);
}
