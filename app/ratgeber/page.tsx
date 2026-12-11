import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Pfeil } from "@/components/oeffentlich/Symbole";
import { ARTIKEL } from "@/lib/ratgeber";
import { datumKurz, heuteWien, naechstesZiel } from "@/lib/ratgeber/matura-termine";
import type { RatgeberArtikel } from "@/lib/ratgeber/typ";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import RatgeberDaten from "./RatgeberDaten";
import { etikett, Fett } from "./text";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Ratgeber: Schularbeit, Matura und Lernen · Prepped",
  beschreibung: "Anleitungen für Schularbeit, Test und Matura in Österreich: Lernplan, Lernkarten, Vokabeln, Prüfungsangst und Tipps für Mathe, Englisch, Deutsch & Co.",
  pfad: "/ratgeber",
});

/** Ratgeber-Übersicht (öffentlich): alle Artikel aus lib/ratgeber, getrennt nach Lern-Tipps und Fächern. */
export default function RatgeberUebersicht() {
  // hervorgehobene Karte oben: Matura-Countdown (app/ratgeber/matura-countdown) mit Tagen bis zur nächsten Prüfung
  const ziel = naechstesZiel(heuteWien());
  const gruppen: { id: string; titel: string; text: string; artikel: RatgeberArtikel[] }[] = [
    { id: "lern-tipps", titel: "Lern-Tipps", text: "Wie du dich auf Schularbeit, Test und Matura vorbereitest.", artikel: ARTIKEL.filter((a) => a.art === "ratgeber") },
    { id: "nach-fach", titel: "Nach Fach", text: "Was in den einzelnen Fächern zählt und wie du es übst.", artikel: ARTIKEL.filter((a) => a.art === "fach") },
  ];
  return (
    <OeffentlicherRahmen seite="ratgeber" familie="f2" aktiv="ratgeber">
      <RatgeberDaten />
      <section className="o-seitenheld o-mitte o-rg-held" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label="Pfad">
            <Link href="/">Prepped</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Ratgeber</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {ARTIKEL.length} Artikel
          </span>
          <h1 id="titel">
            {"Lernen, aber "}
            <span className="o-mark">
              richtig.
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">Ratgeber für Schularbeit, Test und Matura in Österreich: konkrete Schritte statt allgemeiner Tipps.</p>
          <nav className="o-chips o-rg-sprung" aria-label="Gruppen">
            {gruppen.map((g) => (
              <a key={g.id} className="o-chip-f" href={`#${g.id}`}>
                {g.titel} <small>{g.artikel.length}</small>
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="o-rg-hervor-bereich" aria-label="Matura 2027">
        <div className="o-innen">
          <Link className="o-rg-hervor" href="/ratgeber/matura-countdown">
            <span className="o-rg-hervor-zahl" aria-hidden={!ziel}>
              {ziel ? (
                <>
                  <b>{ziel.tage}</b>
                  <small>{ziel.tage === 1 ? "Tag" : "Tage"}</small>
                </>
              ) : (
                <b>✓</b>
              )}
            </span>
            <span className="o-rg-hervor-text">
              <span className="o-rg-etikett">Matura 2027</span>
              <b>Matura 2027: alle Termine und Countdown</b>
              <span className="o-rg-auszug">
                {ziel
                  ? `${ziel.erste ? "Bis zur ersten Klausur" : "Bis zur nächsten Prüfung"}: ${ziel.pruefung.fach} am ${datumKurz(ziel.pruefung.datum)}. Dazu alle amtlichen Termine und Kalender-Download.`
                  : "Matura 2027 vorbei. Alle Termine zum Nachlesen."}
              </span>
            </span>
            <span className="o-rg-mehr">
              Zum Countdown
              <Pfeil />
            </span>
          </Link>
        </div>
      </section>

      {gruppen.map((g) => (
        <section key={g.id} id={g.id} className="o-rg-gruppe" aria-labelledby={`t-${g.id}`}>
          <div className="o-innen">
            <div className="o-rg-gruppe-kopf">
              <h2 id={`t-${g.id}`}>{g.titel}</h2>
              <p>{g.text}</p>
            </div>
            <ul className="o-rg-karten">
              {g.artikel.map((a) => (
                <li key={a.slug}>
                  <Link className="o-rg-karte" href={`/ratgeber/${a.slug}`}>
                    <span className="o-rg-etikett">{etikett(a)}</span>
                    <b>{a.h1}</b>
                    <span className="o-rg-auszug">
                      <Fett text={a.kurz} />
                    </span>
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
      ))}

      <section className="o-rg-schluss" aria-labelledby="t-schluss">
        <div className="o-innen">
          <div className="o-rg-prepped o-rg-prepped-breit">
            <div>
              <h2 id="t-schluss">Aus deinem Stoff lernen</h2>
              <p>Foto vom Heft hochladen, Prepped macht daraus Lernseite, Lernkarten und Übungen. Dazu Checkliste und Probetest mit Note.</p>
            </div>
            <Link className="o-knopf o-klein" href="/registrieren">
              Kostenlos starten
              <Pfeil />
            </Link>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
