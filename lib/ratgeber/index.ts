import type { RatgeberArtikel } from "./typ";
import schularbeitVorbereiten from "./artikel/schularbeit-vorbereiten";
import zentralmaturaMathematik from "./artikel/zentralmatura-mathematik";
import maturaLernplan from "./artikel/matura-lernplan";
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
  lernkartenLernen,
  vokabelnLernen,
  pruefungsangst,
  ausMitschriftLernen,
  kiZumLernen,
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
