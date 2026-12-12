import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { spracheAktuell } from "@/lib/sprache-server";
import { headers } from "next/headers";
import Link from "next/link";
import { Fragment } from "react";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { artikel as artikelLesen } from "@/lib/ratgeber";
import {
  allePruefungen,
  datumKurz,
  datumMitTag,
  heuteWien,
  QUELLEN,
  STAND,
  TERMINE,
  tageBis,
  wochentag,
  type Pruefung,
  type Termin,
} from "@/lib/ratgeber/matura-termine";
import { basis, oeffentlicheSeite } from "@/lib/suchmaschinen";
import { datumLang, etikett, Fett } from "../text";
import Countdown, { type CountdownPunkt } from "./Countdown";
import KalenderKnopf, { type KalenderEintrag } from "./KalenderKnopf";

/**
 * Matura-Countdown 2027 (öffentlich, für Google und KI-Suche): alle amtlichen Termine der standardisierten Reife- und
 * Diplomprüfung 2027 aus lib/ratgeber/matura-termine.ts, ein Countdown bis zur nächsten Klausur und .ics-Dateien für den
 * Kalender. Eigener Ordner – überschreibt app/ratgeber/[slug] für genau diese Adresse; steht nicht in ARTIKEL.
 *
 * Strukturierte Daten: WebPage + BreadcrumbList + ItemList der Termine. Bewusst KEIN Event-Markup: Google nimmt Events
 * nur für öffentlich besuchbare Veranstaltungen, und Seiten mit vielen Events werden nicht unterstützt
 * (developers.google.com/search/docs/appearance/structured-data/event) – eine Prüfung an der eigenen Schule ist das nicht.
 */
export const metadata: Metadata = oeffentlicheSeite({
  titel: "Matura 2027: Termine und Countdown · Prepped",
  beschreibung:
    "Alle amtlichen Termine der Matura 2027 in Österreich: Haupttermin ab 5. Mai, Kompensation, Herbst- und Wintertermin. Mit Countdown und Kalender.",
  pfad: "/ratgeber/matura-countdown",
});

const PFAD = "/ratgeber/matura-countdown";
const H1 = "Matura 2027: alle Termine und Countdown";
/** Ratgeber-Artikel, die hier verlinkt werden (nur die, die es schon gibt) */
const WEITER = [
  "zentralmatura-mathematik",
  "matura-lernplan",
  "muendliche-matura",
  "kompensationspruefung",
];

const schulen = (p: Pruefung) =>
  p.schularten.length === 1
    ? `nur ${p.schularten[0]}`
    : p.schularten.join(" · ");
const kurzTermin = (t: Termin) => t.titel.replace(" 2027", "");

function eintrag(p: Pruefung, t: Termin): KalenderEintrag {
  const komp = p.fach.startsWith("Mündliche");
  return {
    datum: p.datum,
    titel: komp
      ? `Matura: Kompensationsprüfung (${kurzTermin(t)})`
      : `Matura ${p.fach} (${kurzTermin(t)})`,
    text: `${komp ? "Mündliche Kompensationsprüfung" : "Schriftliche Klausur"}, ${t.titel}, ${schulen(p)}. Uhrzeit und Raum sagt deine Schule. Quelle: matura.gv.at/pruefungstermine`,
  };
}

export default async function MaturaCountdownSeite() {
  // nur auf Deutsch (österreichische Matura-Termine); /en/guides/matura-countdown gibt es nicht
  if ((await spracheAktuell()) !== "de") notFound();
  const heute = heuteWien();
  const jahrgang = TERMINE.filter((t) => t.schuljahr === "2026/27");
  const reihe: CountdownPunkt[] = jahrgang
    .flatMap((t) =>
      allePruefungen(t).map((p) => ({
        datum: p.datum,
        fach: p.fach,
        termin: t.titel,
        datumText: datumMitTag(p.datum),
      })),
    )
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const haupt = TERMINE.find((t) => t.id === "haupt")!;
  const weiter = WEITER.map((s) => artikelLesen(s)).filter(
    (x) => x !== undefined,
  );

  return (
    <OeffentlicherRahmen seite="ratgeber" familie="f2" aktiv="ratgeber">
      <CountdownDaten />
      <article className="o-rg-artikel o-mc" aria-labelledby="titel">
        <header className="o-rg-kopf">
          <div className="o-innen o-rg-spalte">
            <nav className="o-pfad" aria-label="Pfad">
              <Link href="/">Prepped</Link>
              <span aria-hidden="true">›</span>
              <Link href="/ratgeber">Ratgeber</Link>
              <span aria-hidden="true">›</span>
              <span aria-current="page">Matura 2027</span>
            </nav>
            <span className="o-rg-etikett">Matura 2027</span>
            <h1 id="titel">{H1}</h1>
            <p className="o-rg-meta">
              <span>
                Stand: <time dateTime={STAND}>{datumLang(STAND)}</time>
              </span>
              <span className="o-rg-trenn" aria-hidden="true">
                ·
              </span>
              <span>Termine laut BMB (matura.gv.at)</span>
            </p>
            <Countdown reihe={reihe} serverHeute={heute} />
            <div className="o-rg-kurz" role="note" aria-label="Kurz gesagt">
              <span className="o-kicker">
                <Ok />
                Kurz gesagt
              </span>
              <p>
                <Fett text="Die schriftliche Matura 2027 beginnt am **Mittwoch, 5. Mai 2027** mit Deutsch. Mathematik ist am **10. Mai**, Englisch am **11. Mai**; die letzte Klausur ist Griechisch am 21. Mai. Die mündlichen Kompensationsprüfungen sind am **1. und 2. Juni 2027**, der Herbsttermin beginnt am **15. September 2027**." />
              </p>
            </div>
          </div>
        </header>

        <div className="o-innen o-rg-raster">
          <nav className="o-rg-inhalt" aria-labelledby="t-inhalt">
            <span className="o-klabel" id="t-inhalt">
              Inhalt
            </span>
            <ol>
              {TERMINE.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`}>{t.titel}</a>
                </li>
              ))}
              <li>
                <a href="#vorbereiten">Vorbereiten mit Prepped</a>
              </li>
            </ol>
          </nav>

          <div className="o-rg-text">
            <p className="o-mc-hinweis">
              Uhrzeiten nennt das Ministerium nicht – wann es losgeht, sagt dir
              deine Schule.{" "}
              <abbr title="allgemeinbildende höhere Schule">AHS</abbr>,{" "}
              <abbr title="berufsbildende höhere Schule (HAK, HTL, HLW, BAfEP …)">
                BHS
              </abbr>{" "}
              und <abbr title="Berufsreifeprüfung">BRP</abbr> schreiben am
              selben Tag.
            </p>

            {TERMINE.map((t) => (
              <Fragment key={t.id}>
                <section id={t.id} aria-labelledby={`h-${t.id}`}>
                  <h2 id={`h-${t.id}`}>{t.titel}</h2>
                  <p>
                    {t.text}{" "}
                    <span className="o-mc-leise">Schuljahr {t.schuljahr}.</span>
                  </p>
                  <div className="o-mc-tabelle">
                    <table>
                      <caption className="o-nur-sr">
                        {t.titel}: Klausuren und Kompensationsprüfungen
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Fach</th>
                          <th scope="col">Datum</th>
                          <th scope="col">Wochentag</th>
                          <th scope="col">Noch</th>
                          <th scope="col">
                            <span className="o-nur-sr">Kalender</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {allePruefungen(t).map((p) => {
                          const tage = tageBis(p.datum, heute);
                          const komp = p.fach.startsWith("Mündliche");
                          return (
                            <tr
                              key={p.fach + p.datum}
                              className={komp ? "o-mc-komp" : undefined}
                              data-datum={p.datum}
                            >
                              <th scope="row">
                                <span className="o-mc-fach">{p.fach}</span>
                                <span className="o-mc-schule">
                                  {p.zusatz ? `${p.zusatz} · ` : ""}
                                  {schulen(p)}
                                </span>
                              </th>
                              <td className="o-mc-datum">
                                <time dateTime={p.datum}>
                                  {datumKurz(p.datum)}
                                </time>
                              </td>
                              <td className="o-mc-tag">{wochentag(p.datum)}</td>
                              <td className="o-mc-noch">
                                {tage > 1
                                  ? `noch ${tage} Tage`
                                  : tage === 1
                                    ? "morgen"
                                    : tage === 0
                                      ? "heute"
                                      : "vorbei"}
                              </td>
                              <td className="o-mc-kal">
                                <KalenderKnopf
                                  klein
                                  eintraege={[eintrag(p, t)]}
                                  datei={`matura-${p.datum}`}
                                  text="In den Kalender"
                                  beschriftung={`${p.fach} am ${datumKurz(p.datum)} in den Kalender`}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <KalenderKnopf
                    eintraege={allePruefungen(t).map((p) => eintrag(p, t))}
                    datei={`matura-${t.id}termin-2027`}
                    text={`${t.titel} in den Kalender (.ics)`}
                  />
                </section>
                {t.id === "haupt" && <SoInPrepped />}
              </Fragment>
            ))}

            <aside
              id="vorbereiten"
              className="o-rg-prepped"
              aria-labelledby="t-prepped"
            >
              <h2 id="t-prepped">
                Bis zum{" "}
                {datumKurz(haupt.klausuren[0].datum).replace(" 2027", "")}{" "}
                vorbereitet
              </h2>
              <p>
                Foto vom Heft hochladen, Prepped macht daraus Lernseite,
                Lernkarten und Übungen. Dazu Checkliste und Probetest mit Note –
                für jede Klausur, die du einträgst.
              </p>
              <Link className="o-knopf o-klein" href="/registrieren">
                Kostenlos starten
                <Pfeil />
              </Link>
            </aside>

            <section className="o-rg-quellen" aria-labelledby="t-quellen">
              <h2 id="t-quellen">Quellen</h2>
              <ul>
                {QUELLEN.map((q) => (
                  <li key={q.url}>
                    <a href={q.url} target="_blank" rel="noopener">
                      {q.titel}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </article>

      {weiter.length > 0 && (
        <section className="o-rg-weiter" aria-labelledby="t-weiter">
          <div className="o-innen">
            <h2 id="t-weiter">Weiterlesen</h2>
            <ul className="o-rg-karten">
              {weiter.map((v) => (
                <li key={v.slug}>
                  <Link className="o-rg-karte" href={`/ratgeber/${v.slug}`}>
                    <span className="o-rg-etikett">{etikett(v)}</span>
                    <b>{v.h1}</b>
                    <span className="o-rg-mehr">
                      Lesen
                      <Pfeil />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </OeffentlicherRahmen>
  );
}

/** Kasten „So geht's in Prepped“ (wie in den Artikeln): Prüfung eintragen → Checkliste */
function SoInPrepped() {
  return (
    <aside className="o-rg-zeigen" aria-labelledby="z-pruefung">
      <figure className="o-rg-zeigen-bild">
        {/* eslint-disable-next-line @next/next/no-img-element -- fertiges WebP-Bild, kein Umrechnen nötig */}
        <img
          src="/bilder/ratgeber/pruefung.webp"
          width={1200}
          height={1305}
          alt="Formular „Prüfung eintragen“ in Prepped: Fach und Datum, darunter Themen zum Ankreuzen für die Checkliste"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="o-rg-zeigen-text">
        <span className="o-kicker">
          <Ok />
          So geht&apos;s in Prepped
        </span>
        <h3 id="z-pruefung">Matura eintragen, Checkliste kriegen</h3>
        <p>
          <Fett text="Trag jede Klausur mit Datum als **Prüfung** ein und hak an, was drankommt. Daraus wird deine **Checkliste**: Du arbeitest Punkt für Punkt ab und siehst am Balken, wie weit du bist." />
        </p>
      </div>
      <Link className="o-knopf o-klein o-rg-zeigen-knopf" href="/registrieren">
        Kostenlos ausprobieren
        <Pfeil />
      </Link>
    </aside>
  );
}

/** JSON-LD: WebPage + BreadcrumbList + ItemList der Termine (kein Event, siehe oben) */
async function CountdownDaten() {
  const nonce = (await headers())
    .get("content-security-policy")
    ?.match(/'nonce-([^']+)'/)?.[1];
  const url = basis();
  const seite = `${url}${PFAD}`;
  const pfad = (name: string, item: string, position: number) => ({
    "@type": "ListItem",
    position,
    name,
    item,
  });
  const termine = TERMINE.flatMap((t) =>
    allePruefungen(t).map((p) => ({ p, t })),
  );
  const daten = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${seite}#seite`,
        url: seite,
        name: H1,
        description:
          "Alle amtlichen Termine der Matura 2027 in Österreich mit Countdown.",
        inLanguage: "de-AT",
        dateModified: STAND,
        publisher: { "@id": `${url}/#organisation` },
        isPartOf: { "@id": `${url}/ratgeber#sammlung` },
        about: {
          "@type": "Thing",
          name: "Reife- und Diplomprüfung 2027 in Österreich",
        },
        citation: QUELLEN.map((q) => q.url),
        mainEntity: {
          "@type": "ItemList",
          name: "Termine der standardisierten Reife- und Diplomprüfung 2027",
          numberOfItems: termine.length,
          itemListElement: termine.map(({ p, t }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `${p.fach}, ${t.titel}: ${datumKurz(p.datum)} (${schulen(p)})`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${seite}#pfad`,
        itemListElement: [
          pfad("Prepped", `${url}/`, 1),
          pfad("Ratgeber", `${url}/ratgeber`, 2),
          pfad(H1, seite, 3),
        ],
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(daten).replace(/</g, "\\u003c"),
      }}
    />
  );
}
