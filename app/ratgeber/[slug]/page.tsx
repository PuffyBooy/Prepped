import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { demoAn } from "@/lib/oeffentlich";
import { ARTIKEL, artikel as artikelLesen } from "@/lib/ratgeber";
import type { InPrepped } from "@/lib/ratgeber/typ";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import RatgeberDaten from "../RatgeberDaten";
import { anker, datumLang, etikett, Fett, lesezeit } from "../text";

/**
 * Ratgeber-Artikel (öffentlich, für Google und KI-Suche): Inhalte aus lib/ratgeber/artikel. Aufbau wie ein Blog-Artikel:
 * Kurzantwort oben (beantwortet die Suchfrage), Abschnitte mit Ankern, Inhaltsverzeichnis ab 4 Abschnitten, Hinweis auf
 * Prepped, Fragen (auch als FAQPage), Weiterlesen und Quellen. JSON-LD in ../RatgeberDaten.tsx.
 * Kästen „So geht's in Prepped“ (inPrepped) stehen nach dem Abschnitt, dessen Schritt sie in der App zeigen.
 */
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ARTIKEL.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = artikelLesen((await params).slug);
  // unbekannt: gleich hier 404, sonst trüge die 404-Seite den Titel aus dem Layout statt „Seite nicht gefunden“
  if (!a) notFound();
  return oeffentlicheSeite({ titel: `${a.titel} · Prepped`, beschreibung: a.beschreibung, pfad: `/ratgeber/${a.slug}` });
}

export default async function RatgeberArtikelSeite({ params }: Props) {
  const a = artikelLesen((await params).slug);
  if (!a) notFound();
  const abschnitte = a.abschnitte.map((s) => ({ ...s, id: anker(s.h2) }));
  const verwandt = a.verwandt.map((s) => artikelLesen(s)).filter((x) => x !== undefined);
  const mitInhalt = abschnitte.length >= 4;
  // Demo aus (Schalter „demo“): Demo-Knöpfe führen stattdessen zur Registrierung
  const demo = a.inPrepped?.some((k) => k.knopf.href === "/demo") ? await demoAn() : false;

  return (
    <OeffentlicherRahmen seite="ratgeber" familie="f2" aktiv="ratgeber">
      <RatgeberDaten artikel={a} />
      <article className="o-rg-artikel" aria-labelledby="titel">
        <header className="o-rg-kopf">
          <div className="o-innen o-rg-spalte">
            <nav className="o-pfad" aria-label="Pfad">
              <Link href="/">Prepped</Link>
              <span aria-hidden="true">›</span>
              <Link href="/ratgeber">Ratgeber</Link>
              <span aria-hidden="true">›</span>
              <span aria-current="page">{a.titel.split(/[:?]/)[0].trim()}</span>
            </nav>
            <span className="o-rg-etikett">{etikett(a)}</span>
            <h1 id="titel">{a.h1}</h1>
            <p className="o-rg-meta">
              <span>
                Aktualisiert am <time dateTime={a.aktualisiert}>{datumLang(a.aktualisiert)}</time>
              </span>
              <span className="o-rg-trenn" aria-hidden="true">
                ·
              </span>
              <span>{lesezeit(a)} Min. Lesezeit</span>
            </p>
            <div className="o-rg-kurz" role="note" aria-label="Kurz gesagt">
              <span className="o-kicker">
                <Ok />
                Kurz gesagt
              </span>
              <p>
                <Fett text={a.kurz} />
              </p>
            </div>
          </div>
        </header>

        <div className="o-innen o-rg-raster">
          {mitInhalt && (
            <nav className="o-rg-inhalt" aria-labelledby="t-inhalt">
              <span className="o-klabel" id="t-inhalt">
                Inhalt
              </span>
              <ol>
                {abschnitte.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.h2}</a>
                  </li>
                ))}
                <li>
                  <a href="#fragen">Häufige Fragen</a>
                </li>
              </ol>
            </nav>
          )}

          <div className="o-rg-text">
            {abschnitte.map((s, nr) => (
              <Fragment key={s.id}>
                <section id={s.id} aria-labelledby={`h-${s.id}`}>
                  <h2 id={`h-${s.id}`}>{s.h2}</h2>
                  {s.absaetze.map((t, i) => (
                    <p key={i}>
                      <Fett text={t} />
                    </p>
                  ))}
                  {s.liste &&
                    (s.nummeriert ? (
                      <ol>
                        {s.liste.map((t, i) => (
                          <li key={i}>
                            <Fett text={t} />
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <ul>
                        {s.liste.map((t, i) => (
                          <li key={i}>
                            <Fett text={t} />
                          </li>
                        ))}
                      </ul>
                    ))}
                </section>
                {a.inPrepped
                  ?.filter((k) => k.nachAbschnitt === nr)
                  .map((k, i) => <SoInPrepped key={i} k={k} id={`z-${s.id}-${i}`} demo={demo} />)}
              </Fragment>
            ))}

            <aside className="o-rg-prepped" aria-labelledby="t-prepped">
              <h2 id="t-prepped">So hilft dir Prepped</h2>
              <p>
                <Fett text={a.prepped} />
              </p>
              <Link className="o-knopf o-klein" href="/registrieren">
                Kostenlos starten
                <Pfeil />
              </Link>
            </aside>

            <section id="fragen" className="o-rg-fragen" aria-labelledby="t-fragen">
              <h2 id="t-fragen">Häufige Fragen</h2>
              <div className="o-faq">
                {a.fragen.map((q) => (
                  <details key={q.f}>
                    <summary>{q.f}</summary>
                    <p>
                      <Fett text={q.a} />
                    </p>
                  </details>
                ))}
              </div>
            </section>

            {a.quellen && a.quellen.length > 0 && (
              <section className="o-rg-quellen" aria-labelledby="t-quellen">
                <h2 id="t-quellen">Quellen</h2>
                <ul>
                  {a.quellen.map((q) => (
                    <li key={q.url}>
                      <a href={q.url} target="_blank" rel="noopener">
                        {q.titel}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </article>

      {verwandt.length > 0 && (
        <section className="o-rg-weiter" aria-labelledby="t-weiter">
          <div className="o-innen">
            <h2 id="t-weiter">Weiterlesen</h2>
            <ul className="o-rg-karten">
              {verwandt.map((v) => (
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

/** Kasten „So geht's in Prepped“: Bildschirmfoto aus der App, 1–2 Sätze und ein Knopf */
function SoInPrepped({ k, id, demo }: { k: InPrepped; id: string; demo: boolean }) {
  const knopf = k.knopf.href === "/demo" && !demo ? { text: "Kostenlos ausprobieren", href: "/registrieren" } : k.knopf;
  return (
    <aside className="o-rg-zeigen" aria-labelledby={id}>
      <figure className="o-rg-zeigen-bild">
        {/* eslint-disable-next-line @next/next/no-img-element -- fertige WebP-Bilder, kein Umrechnen nötig */}
        <img src={k.bild} width={1200} height={k.bildHoehe} alt={k.alt} loading="lazy" decoding="async" />
      </figure>
      <div className="o-rg-zeigen-text">
        <span className="o-kicker">
          <Ok />
          So geht&apos;s in Prepped
        </span>
        <h3 id={id}>{k.titel}</h3>
        <p>
          <Fett text={k.text} />
        </p>
      </div>
      <Link className="o-knopf o-klein o-rg-zeigen-knopf" href={knopf.href}>
        {knopf.text}
        <Pfeil />
      </Link>
    </aside>
  );
}
