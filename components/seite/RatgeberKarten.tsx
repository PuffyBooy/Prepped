import type { SeitenInfo } from "@/lib/stile/seite";
import { passendeArtikel } from "@/lib/ratgeber/passend";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { lesezeit, ohneFett } from "@/app/ratgeber/text";
import RatgeberKartenListe, { type RatgeberKarte } from "./RatgeberKartenListe";

/** Ein Satz für die Karte: der erste – ist er sehr kurz (z. B. eine Frage), auch der zweite; lang wird gekürzt */
function ersterSatz(text: string): string {
  const saetze = ohneFett(text).match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [text];
  let satz = saetze[0].trim();
  if (satz.length < 60 && saetze[1]) satz = `${satz} ${saetze[1].trim()}`;
  return satz.length > 120 ? `${satz.slice(0, 117).replace(/\s+\S*$/, "")} …` : satz;
}

/**
 * Schalter ratgeber_karten: unten auf der Lernseite „Tipps zum Lernen“ – 2–3 kleine Karten aus dem Ratgeber, ausgewählt
 * nach nächster Prüfung, Fach und Art der Seite (lib/ratgeber/passend.ts), in der Sprache der Person.
 */
export default async function RatgeberKarten({ info }: { info: SeitenInfo }) {
  const sprache = await spracheAktuell();
  const artikel = passendeArtikel({ fach: info.fach, pruefung: info.pruefung, bereich: info.bereich, sprache });
  if (artikel.length < 2) return null;
  const karten: RatgeberKarte[] = artikel.map((a) => ({
    slug: a.slug,
    titel: a.titel,
    satz: ersterSatz(a.beschreibung),
    minuten: lesezeit(a),
    href: link(sprache, `/ratgeber/${a.slug}`),
  }));
  return <RatgeberKartenListe karten={karten} />;
}
