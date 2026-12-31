import type { Metadata } from "next";
import Link from "next/link";
import { PLUS_PREIS } from "@/lib/plus-preise";
import Logo from "@/components/Logo";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok } from "@/components/oeffentlich/Symbole";
import { FAVICON, SYMBOL, symbolSvg } from "@/lib/logo";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import { SOCIAL } from "@/lib/social";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Presse · Prepped",
  beschreibung: "Pressebereich von Prepped: Kurzbeschreibung, Logos als SVG und PNG, Screenshots und Pressekontakt.",
  pfad: "/presse",
});

function Runter() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

/** Download-Knöpfe – die Dateien erzeugt app/presse/logo/[datei]/route.tsx aus lib/logo.ts */
function Downloads({ name }: { name: string }) {
  return (
    <span className="o-lg-dl">
      {(["svg", "png"] as const).map((e) => (
        <a key={e} href={`/presse/logo/${name}.${e}`} download>
          <Runter />
          {e.toUpperCase()}
        </a>
      ))}
    </span>
  );
}

/** Presse (Etappe 6): Kurztext, Logos zum Herunterladen, Beispiel-Screenshots, Pressekontakt (öffentliche Adresse aus lib/kontakt.ts, nicht die Impressums-Mail). */
export default async function PresseSeite() {
  const email: string | null = KONTAKT_MAIL;
  return (
    <OeffentlicherRahmen seite="presse" familie="f2">
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label="Pfad">
            <Link href="/">prepped</Link>
            <span>/</span>
            <span>Presse</span>
          </nav>
          <h1 id="titel">
            {"Presse & "}
            <span className="o-mark">
              Medien.
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter o-pr-text">
            Prepped ist eine Lern-Web-App für Schüler:innen in Österreich, von der Unterstufe bis zur Matura. Aus einem Foto vom Schulstoff macht Prepped
            Lernseiten, Lernkarten, Übungen und Probetests mit Note. Der KI-Tutor kennt den eigenen Stoff und hilft mit Tipps statt fertigen Lösungen.
          </p>
          <div className="o-aktionen o-pr-aktionen">
            <a className="o-knopf" href="#logos">
              <Runter />
              Logos herunterladen
            </a>
            <a className="o-knopf o-hell" href="#kontakt">
              Pressekontakt
            </a>
          </div>
        </div>
      </section>
      <section className="o-abschnitt" id="logos" aria-labelledby="t-logos">
        <div className="o-innen">
          <div className="o-kopfzeile">
            <div>
              <span className="o-kicker">
                <Ok />
                Logos
              </span>
              <h2 id="t-logos">
                {"Der Haken "}
                <span className="o-hl">im d.</span>
              </h2>
            </div>
            <p className="o-lead">Bitte diese Dateien verwenden und das Logo nicht nachbauen.</p>
          </div>
          <div className="o-lg-raster">
            <figure className="o-lg-k o-lg-hell">
              <div className="o-lg-flaeche">
                <Logo hoehe={120} schlicht />
              </div>
              <figcaption>
                <b>Wortmarke</b>
                <span>auf hellem Grund</span>
                <Downloads name="prepped-wortmarke" />
              </figcaption>
            </figure>
            <figure className="o-lg-k o-lg-dunkel">
              <div className="o-lg-flaeche">
                <Logo hoehe={120} schlicht />
              </div>
              <figcaption>
                <b>Wortmarke</b>
                <span>auf dunklem Grund</span>
                <Downloads name="prepped-wortmarke-dunkel" />
              </figcaption>
            </figure>
            <figure className="o-lg-k o-lg-klein">
              <div
                className="o-lg-flaeche o-lg-ic"
                dangerouslySetInnerHTML={{
                  __html: symbolSvg(SYMBOL, { groesse: 104 }),
                }}
              />
              <figcaption>
                <b>App-Icon</b>
                <span>512 × 512</span>
                <Downloads name="prepped-app-icon" />
              </figcaption>
            </figure>
            <figure className="o-lg-k o-lg-klein">
              <div className="o-lg-flaeche o-lg-fav">
                <span
                  className="o-lg-fav-gross"
                  dangerouslySetInnerHTML={{
                    __html: symbolSvg(FAVICON, { groesse: 64 }),
                  }}
                />
                <span
                  dangerouslySetInnerHTML={{
                    __html: symbolSvg(FAVICON, { groesse: 32 }),
                  }}
                />
              </div>
              <figcaption>
                <b>Favicon</b>
                <span>32 und 16 px</span>
                <Downloads name="prepped-favicon" />
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section className="o-nacht o-nacht-band" id="screenshots" aria-labelledby="t-shots">
        <div className="o-innen">
          <div className="o-kopfzeile">
            <div>
              <span className="o-kicker">
                <Ok />
                Screenshots
              </span>
              <h2 id="t-shots">
                {"So sieht "}
                <span className="o-hl">Prepped aus.</span>
              </h2>
            </div>
          </div>
          <div className="o-sg-raster o-pr-drei">
            <figure className="o-sg-item o-sg-handy">
              <div className="o-sg-rahmen">
                <div className="o-sg-app">
                  <span className="o-sg-k">Checkliste</span>
                  <b className="o-sg-t">1. SA Mathe</b>
                  <div className="o-balken">
                    <i style={{ width: "60%" }} />
                  </div>
                  <ul className="o-sg-l">
                    <li className="o-e">
                      <Ok />
                      <span>Lineare Funktionen</span>
                    </li>
                    <li className="o-e">
                      <Ok />
                      <span>Steigung</span>
                    </li>
                    <li>
                      <span className="o-box o-leer">
                        <svg viewBox="0 0 24 24">
                          <use href="#h" />
                        </svg>
                      </span>
                      <span>Textaufgaben</span>
                    </li>
                    <li>
                      <span className="o-box o-leer">
                        <svg viewBox="0 0 24 24">
                          <use href="#h" />
                        </svg>
                      </span>
                      <span>Probetest</span>
                    </li>
                  </ul>
                </div>
              </div>
              <figcaption>
                <span>Checkliste vor der Schularbeit</span>
              </figcaption>
            </figure>
            <figure className="o-sg-item o-sg-laptop">
              <div className="o-sg-rahmen">
                <div className="o-sg-app o-sg-breit">
                  <span className="o-sg-k">Lernseite · Mathe</span>
                  <b className="o-sg-t">Quadratische Gleichungen</b>
                  <p className="o-sg-p">Die Diskriminante sagt dir vorher, wie viele Lösungen rauskommen.</p>
                  <div className="o-formel">x = (−b ± √(b² − 4ac)) : 2a</div>
                </div>
              </div>
              <figcaption>
                <span>Lernseite aus einem Foto</span>
              </figcaption>
            </figure>
            <figure className="o-sg-item o-sg-laptop">
              <div className="o-sg-rahmen">
                <div className="o-sg-app o-sg-breit o-sg-chat">
                  <div className="o-ich">Wie fange ich bei 2.18 an?</div>
                  <div className="o-ki">
                    <i>TIPP</i>
                    Schau dir zuerst an, was gegeben ist. Welche Formel verbindet die beiden Werte?
                  </div>
                </div>
              </div>
              <figcaption>
                <span>KI-Tutor: Tipp statt Lösung</span>
              </figcaption>
            </figure>
          </div>
          <p className="o-sg-hinweis">Alle Screenshots zeigen Beispieldaten.</p>
        </div>
      </section>
      <section className="o-abschnitt" id="fakten" aria-labelledby="t-fakten">
        <div className="o-innen">
          <h2 id="t-fakten">Fakten</h2>
          <dl className="o-pr-fakten">
            <dt>Gegründet von</dt>
            <dd>Alex, Gründer</dd>
            <dt>Preis</dt>
            <dd>Gratis nutzbar. Plus kostet {PLUS_PREIS.de.monat} im Monat oder {PLUS_PREIS.de.jahr} fürs Schuljahr.</dd>
            <dt>Daten</dt>
            <dd>Server und Datenbank liegen in der EU. KI-Anfragen gehen ohne Namen an Anthropic (USA).</dd>
            <dt>Folgen</dt>
            <dd>
              {SOCIAL.map((x, i) => (
                <span key={x.id}>
                  {i > 0 && " · "}
                  <a href={x.href} rel="noopener" target="_blank">
                    {x.name}
                  </a>
                </span>
              ))}
            </dd>
          </dl>
        </div>
      </section>
      <section className="o-abschnitt" id="kontakt" aria-labelledby="t-kontakt">
        <div className="o-innen">
          <div className="o-pk o-hellinsel">
            <div>
              <span className="o-kicker">
                <Ok />
                Pressekontakt
              </span>
              <h2 id="t-kontakt">
                {"Fragen, Interview, "}
                <span className="o-hl">Zugang?</span>
              </h2>
              <p className="o-lead">Presseanfragen an {KONTAKT_MAIL}. Für Recherchen richten wir dir gern einen Testzugang ein.</p>
            </div>
            <div className="o-pk-karte">
              {email ? (
                <>
                  <span className="o-klabel">E-Mail</span>
                  <a className="o-pk-mail" href={`mailto:${email}`}>
                    {email}
                  </a>
                  <div className="o-aktionen">
                    <a className="o-knopf" href={`mailto:${email}?subject=Presseanfrage`}>
                      Mail schreiben
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <span className="o-klabel">Kontakt</span>
                  <div className="o-aktionen">
                    <Link className="o-knopf" href="/kontakt">
                      Nachricht schreiben
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
