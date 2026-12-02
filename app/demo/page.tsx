import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { DEMO_STUNDEN } from "@/lib/demo";
import { KEIN_ABO, oeffentlicheLage } from "@/lib/oeffentlich";
import { nutzerLesen } from "@/lib/session";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import DemoWahl from "./DemoWahl";
import RundgangVorschau from "./RundgangVorschau";
import "../landing.css";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Prepped ausprobieren · Demo",
  beschreibung: "Prepped mit einem Klick ausprobieren: als Schüler:in oder Lehrkraft, mit fertiger Beispielklasse. Ohne Login, ohne E-Mail.",
  pfad: "/demo",
});

/** Demo (Etappe 6, Vorlage demo): Rolle wählen, eigene Beispielklasse starten (DemoWahl → demoStarten), Rundgang-Vorschau. */
export default async function DemoSeite() {
  const [{ sp, demo }, ich] = await Promise.all([oeffentlicheLage(), nutzerLesen()]);
  // Schalter „demo“ (Admin → Schalter): aus = Seite gibt es nicht
  if (!demo) notFound();
  return (
    <OeffentlicherRahmen seite="demo" familie="f2">
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label="Pfad">
            <Link href="/">prepped</Link>
            <span>/</span>
            <span>Demo</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            Ohne Login. Ohne E-Mail.
          </span>
          <h1 id="titel">
            {"Probier es "}
            <span className="o-mark">
              aus.
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">Eine fertige Beispielklasse, nur für dich. {`Klick dich durch. Nach ${DEMO_STUNDEN} Stunden ist alles wieder weg.`}</p>
        </div>
      </section>
      <section className="o-abschnitt o-dm-wahl-ab" aria-labelledby="t-rolle">
        <div className="o-innen">
          <h2 id="t-rolle" className="o-dm-frage">
            <span className="o-dm-schritt">1</span>
            Wer bist du?
          </h2>
          {ich && !ich.demo && (
            <p className="o-meldung o-fehler">
              Du bist als <b>{ich.benutzername}</b> angemeldet. Die Demo startet in einem eigenen Konto, du wirst dafür abgemeldet.
            </p>
          )}
          <DemoWahl
            laeuft={Boolean(ich?.demo)}
            karten={[
              {
                rolle: "schueler",
                inhalt: (
                  <>
                    {" "}
                    <span className="o-dm-wahl">
                      <Ok />
                    </span>{" "}
                    <span className="o-dm-icon">
                      <svg
                        viewBox="0 0 48 48"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M14 18a10 10 0 0 1 20 0v20a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" />
                        <path d="M19 10V7a5 5 0 0 1 10 0v3" />
                        <path d="M14 26h20M20 26v5h8v-5" />
                      </svg>
                    </span>{" "}
                    <span className="o-dm-titel">Als Schüler:in</span>{" "}
                    <ul>
                      <li>
                        <Ok />
                        Checkliste zur nächsten Schularbeit
                      </li>
                      <li>
                        <Ok />
                        Lernseiten, Lernkarten, Übungen
                      </li>
                      <li>
                        <Ok />
                        Hausübung abhaken
                      </li>
                    </ul>{" "}
                    <span className="o-dm-mock o-dm-mock-s" aria-hidden="true">
                      <span className="o-dm-mk-kopf">
                        <b>1. SA Mathe</b>
                        <em>in 6 Tagen</em>
                      </span>{" "}
                      <span className="o-balken">
                        <i style={{ width: "60%" }} />
                      </span>{" "}
                      <span className="o-dm-mk-zeile">
                        <Ok />
                        Lineare Funktionen
                      </span>{" "}
                      <span className="o-dm-mk-zeile">
                        <span className="o-box o-leer">
                          <svg viewBox="0 0 24 24">
                            <use href="#h" />
                          </svg>
                        </span>
                        Probetest
                      </span>
                    </span>
                  </>
                ),
              },
              {
                rolle: "lehrkraft",
                inhalt: (
                  <>
                    {" "}
                    <span className="o-dm-wahl">
                      <Ok />
                    </span>{" "}
                    <span className="o-dm-icon">
                      <svg
                        viewBox="0 0 48 48"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <rect x="6" y="9" width="36" height="24" rx="3" />
                        <path d="M14 17h12M14 23h8M24 33v6M16 41h16" />
                      </svg>
                    </span>{" "}
                    <span className="o-dm-titel">Als Lehrkraft</span>{" "}
                    <ul>
                      <li>
                        <Ok />
                        Klasse 7b mit sieben Schüler:innen
                      </li>
                      <li>
                        <Ok />
                        Prüfungen und Stoff verwalten
                      </li>
                      <li>
                        <Ok />
                        Wer hat die Hausübung?
                      </li>
                    </ul>{" "}
                    <span className="o-dm-mock o-dm-mock-l" aria-hidden="true">
                      <span className="o-dm-mk-kopf">
                        <b>Klasse 7b</b>
                        <em>7 Schüler:innen</em>
                      </span>{" "}
                      <span className="o-dm-avs">
                        <i style={{ background: "var(--sky)" }}>AM</i>
                        <i style={{ background: "var(--peach)" }}>JK</i>
                        <i style={{ background: "var(--lila)" }}>LS</i>
                        <i style={{ background: "var(--lime)" }}>TB</i>
                        <i style={{ background: "var(--sky)" }}>NR</i>
                        <i style={{ background: "var(--peach)" }}>EW</i>
                        <i style={{ background: "var(--lila)" }}>MP</i>
                      </span>{" "}
                      <span className="o-dm-mk-zeile">
                        <Ok />
                        HÜ 12: 5 von 7 fertig
                      </span>
                    </span>
                  </>
                ),
              },
            ]}
            hinweis={
              <p className="o-dm-hinweis">
                In der Demo gehen keine Mails raus, der KI-Tutor antwortet nicht und Hochladen ist aus. Alles andere funktioniert wie echt.
              </p>
            }
          />
          <ul className="o-dm-fakten">
            <li>
              <b>Beispielklasse</b>
              <span>Fertig befüllt mit Stoff, Prüfungen und Abgaben.</span>
            </li>
            <li>
              <b>Nur für dich</b>
              <span>Niemand sonst sieht, was du klickst.</span>
            </li>
            <li>
              <b>{DEMO_STUNDEN} Stunden</b>
              <span>Danach wird alles gelöscht. Automatisch.</span>
            </li>
            <li>
              <b>Kein Konto</b>
              <span>Kein Login, keine E-Mail, keine Installation.</span>
            </li>
          </ul>
        </div>
      </section>
      <section className="o-nacht o-nacht-band" id="rundgang" aria-labelledby="t-rundgang">
        <div className="o-innen">
          <div className="o-kopfzeile">
            <div>
              <span className="o-kicker">
                <Ok />
                Geführter Rundgang
              </span>
              <h2 id="t-rundgang">
                {"Lieber erst "}
                <span className="o-hl">zuschauen?</span>
              </h2>
            </div>
            <p className="o-lead">In acht Schritten durch Prepped. Von der Prüfung im Kalender bis zur abgehakten Hausübung.</p>
          </div>
          <RundgangVorschau
            schritte={[
              {
                tag: "Lehrkraft",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Lehrkraft</span>
                      <h3>Prüfung eintragen.</h3>
                      <p>Einen Termin oder gleich den ganzen Schularbeitsplan als Foto. Die KI liest ihn aus.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-kal">
                        <div>
                          <span>
                            14.
                            <br />
                            Jän
                          </span>
                          <b>1. Schularbeit Mathe</b>
                          <em>7b</em>
                        </div>
                        <div className="o-neu">
                          <span>
                            21.
                            <br />
                            Jän
                          </span>
                          <b>Test Englisch</b>
                          <em>aus Foto</em>
                        </div>
                        <div className="o-neu">
                          <span>
                            03.
                            <br />
                            Feb
                          </span>
                          <b>Schularbeit Latein</b>
                          <em>aus Foto</em>
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: "Klasse",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Klasse</span>
                      <h3>Die Checkliste steht.</h3>
                      <p>Alle sehen, was drankommt. Und was noch fehlt.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-cl">
                        <div className="o-rm-cl-kopf">
                          <b>1. Schularbeit Mathe</b>
                          <span>in 6 Tagen</span>
                        </div>
                        <div className="o-balken">
                          <i style={{ width: "60%" }} />
                        </div>
                        <ul>
                          <li className="o-erledigt">
                            <Ok />
                            <span>Lineare Funktionen</span>
                          </li>
                          <li className="o-erledigt">
                            <Ok />
                            <span>Steigung ablesen</span>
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
                  </>
                ),
              },
              {
                tag: "Lernen",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Lernen</span>
                      <h3>Der Stoff, kurz erklärt.</h3>
                      <p>Lernseiten mit Formeln, Beispielen und Merke-Kästen.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-seite">
                        <span className="o-klabel">Lernseite · Mathe</span>
                        <b>Lineare Funktionen</b>
                        <div className="o-formel">f(x) = k·x + d</div>
                        <div className="o-rm-merke">
                          <b>Merke</b>
                          {" k ist die Steigung, d der Abschnitt auf der y-Achse."}
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: "Wiederholen",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Wiederholen</span>
                      <h3>Was sitzt, kommt seltener.</h3>
                      <p>Lernkarten wie im Karteikasten. Auch für Vokabeln.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-karte">
                        <span className="o-klabel">Lernkarte 3 / 14</span>
                        <b>{"Was bedeutet k < 0?"}</b>
                        <div className="o-wisch">
                          <span>Nochmal</span>
                          <span>Kann ich</span>
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: "Üben",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Üben</span>
                      <h3>Jedes Mal neue Zahlen.</h3>
                      <p>Mit Tipp und Lösungsweg. Der Probetest zeigt die Note.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-ueb">
                        <div className="o-frage">Gerade durch (1|3) und (3|7). Wie groß ist k?</div>
                        <div className="o-zahlen">
                          <span>Tipp</span>
                          <span className="o-neu">neue Zahlen</span>
                        </div>
                        <div className="o-weg">k = (7 − 3) : (3 − 1) = 2</div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: "Fragen",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Fragen</span>
                      <h3>Tipps statt Lösungen.</h3>
                      <p>Der KI-Tutor kennt euren Stoff und erklärt, bis es klick macht.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-chat">
                        <div className="o-ich">Wie rechne ich k aus?</div>
                        <div className="o-ki">
                          <i>TIPP</i>
                          Nimm zwei Punkte. Wie weit geht es nach oben, wenn du einen Schritt nach rechts gehst?
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: "Lehrkraft",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Lehrkraft</span>
                      <h3>Stoff rein. Seite raus.</h3>
                      <p>Tafelbild fotografieren, hochladen. Die KI baut die Lernseite. Du prüfst und gibst frei.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-bau">
                        <div>
                          <b>Lernseite</b>
                          <em>fertig</em>
                        </div>
                        <div>
                          <b>Lernkarten</b>
                          <em>fertig</em>
                        </div>
                        <div>
                          <b>Quiz</b>
                          <em>fertig</em>
                        </div>
                        <span className="o-knopf o-klein">Freigeben für 7b</span>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: "Abgaben",
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">Abgaben</span>
                      <h3>80 % im Blick.</h3>
                      <p>Beispiele abhaken, Fotos hochladen. Die Lehrkraft sieht den Stand der Klasse.</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-abg">
                        <b>HÜ 12 · 6 von 7 nötig</b>
                        <div className="o-rm-bsp">
                          <i className="o-v">1</i>
                          <i className="o-v">2</i>
                          <i className="o-v">3</i>
                          <i className="o-v">4</i>
                          <i className="o-v">5</i>
                          <i>6</i>
                          <i>7</i>
                        </div>
                        <small>Noch 1 Beispiel bis 80 %</small>
                      </div>
                    </div>
                  </>
                ),
              },
            ]}
          />
          <div className="o-rs-fuss">
            <Link className="o-knopf" href="/demo/rundgang">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7 4.5v15l13-7.5z" />
              </svg>
              Rundgang starten
            </Link>
            <span>8 Schritte. Du bestimmst das Tempo.</span>
          </div>
        </div>
      </section>
      <section className="o-abschnitt" aria-labelledby="t-weiter">
        <div className="o-innen o-kontaktband o-dm-schluss">
          <div>
            <span className="o-kicker">
              <Ok />
              Gefällt&apos;s dir?
            </span>
            <h2 id="t-weiter">
              {"Dann mit "}
              <span className="o-hl">deinem Stoff.</span>
            </h2>
            <p className="o-lead">
              {sp ? (
                <>
                  {"Registrier dich und lad dein erstes Foto hoch. In der Startphase bis "}
                  <span data-startphase="">{sp.bis}</span>
                  {" ist alles gratis. "}
                  {KEIN_ABO}
                </>
              ) : (
                "Registrier dich und lad dein erstes Foto hoch."
              )}
            </p>
          </div>
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {"Kostenlos starten "}
              <Pfeil />
            </Link>
            <Link className="o-knopf o-hell" href="/fuer-schulen">
              Für Schulen
            </Link>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
