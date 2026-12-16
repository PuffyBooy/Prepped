import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Pfeil } from "@/components/oeffentlich/Symbole";
import { artikelListe } from "@/lib/ratgeber";
import { datumKurz, heuteWien, naechstesZiel } from "@/lib/ratgeber/matura-termine";
import { RATGEBER_THEMEN, type RatgeberArtikel } from "@/lib/ratgeber/typ";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import RatgeberDaten from "./RatgeberDaten";
import { etikett, Fett } from "./text";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/ratgeber", sprache });
}

/**
 * Ratgeber-Übersicht (öffentlich): alle Artikel der Sprache aus lib/ratgeber, in Themen-Gruppen (Matura, Schularbeit
 * & Tests, Lernmethoden, Eltern & Schule – Feld `thema`) und „Nach Fach“. Dazu die Werkzeuge (Matura-Countdown, Notenrechner).
 * Gruppen ohne Artikel (Englisch: noch keine Fach-Seiten) fallen weg.
 */
export default async function RatgeberUebersicht() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const ARTIKEL = artikelListe(sprache);
  // hervorgehobene Karte oben (nur Deutsch): Matura-Countdown (app/ratgeber/matura-countdown) mit Tagen bis zur nächsten Prüfung
  const ziel = naechstesZiel(heuteWien());
  // Gruppen nach Thema (Feld `thema` am Artikel, ohne Thema: „Lernmethoden“), danach die Fach-Seiten
  const gruppen: { id: string; titel: string; text: string; artikel: RatgeberArtikel[] }[] = [
    ...RATGEBER_THEMEN.map((th) => ({
      id: t.gruppen[th].id,
      titel: t.gruppen[th].titel,
      text: t.gruppen[th].text,
      artikel: ARTIKEL.filter((a) => a.art === "ratgeber" && (a.thema ?? "lernen") === th),
    })),
    { id: "nach-fach", ...t.gruppen.fach, artikel: ARTIKEL.filter((a) => a.art === "fach") },
  ].filter((g) => g.artikel.length > 0);
  return (
    <OeffentlicherRahmen seite="ratgeber" familie="f2" aktiv="ratgeber">
      <RatgeberDaten sprache={sprache} />
      <section className="o-seitenheld o-mitte o-rg-held" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label={t.pfadLabel}>
            <Link href={link(sprache, "/")}>Prepped</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{t.ratgeber}</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {ARTIKEL.length}
            {t.artikelZahl}
          </span>
          <h1 id="titel">
            {t.held.vorne}
            <span className="o-mark">
              {t.held.mark}
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">{t.held.unter}</p>
          <nav className="o-chips o-rg-sprung" aria-label={t.gruppenLabel}>
            {gruppen.map((g) => (
              <a key={g.id} className="o-chip-f" href={`#${g.id}`}>
                {g.titel} <small>{g.artikel.length}</small>
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="o-rg-hervor-bereich" aria-label={t.werkzeugeLabel}>
        <div className="o-innen o-rg-hervor-liste">
          {sprache === "de" && (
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
          )}
          <Link className="o-rg-hervor" href={link(sprache, "/notenrechner")} data-test="rg-notenrechner">
            <span className="o-rg-hervor-zahl" aria-hidden="true">
              <b>1–5</b>
              <small>{t.rechner.etikett}</small>
            </span>
            <span className="o-rg-hervor-text">
              <span className="o-rg-etikett">{t.rechner.etikett}</span>
              <b>{t.rechner.titel}</b>
              <span className="o-rg-auszug">{t.rechner.text}</span>
            </span>
            <span className="o-rg-mehr">
              {t.rechner.mehr}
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
                  <Link className="o-rg-karte" href={link(sprache, `/ratgeber/${a.slug}`)}>
                    <span className="o-rg-etikett">{etikett(a, sprache)}</span>
                    <b>{a.h1}</b>
                    <span className="o-rg-auszug">
                      <Fett text={a.kurz} />
                    </span>
                    <span className="o-rg-mehr">
                      {t.lesen}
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
              <h2 id="t-schluss">{t.schluss.titel}</h2>
              <p>{t.schluss.text}</p>
            </div>
            <Link className="o-knopf o-klein" href="/registrieren">
              {t.starten}
              <Pfeil />
            </Link>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
