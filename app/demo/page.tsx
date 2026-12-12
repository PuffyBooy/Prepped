import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { DEMO_STUNDEN } from "@/lib/demo";
import { HINWEISE, oeffentlicheLage } from "@/lib/oeffentlich";
import { nutzerLesen } from "@/lib/session";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import DemoWahl from "./DemoWahl";
import RundgangVorschau from "./RundgangVorschau";
import { TEXTE } from "./texte";
import "../landing.css";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].meta;
  // keine eigene /en-Adresse: die Demo folgt der gewählten Sprache (lib/sprache.ts folgtGewaehlterSprache)
  return oeffentlicheSeite({ titel: t.titel, beschreibung: t.beschreibung, pfad: "/demo", sprache });
}

/** Demo (Etappe 6, Vorlage demo): Rolle wählen, eigene Beispielklasse starten (DemoWahl → demoStarten), Rundgang-Vorschau. */
export default async function DemoSeite() {
  // Schalter „demo“ aus: app/demo/layout.tsx zeigt stattdessen „Gerade abgeschaltet“
  const [{ sp }, ich, sprache] = await Promise.all([oeffentlicheLage(), nutzerLesen(), spracheAktuell()]);
  const t = TEXTE[sprache];
  const v = t.vorschau;
  return (
    <OeffentlicherRahmen seite="demo" familie="f2">
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label={t.pfad}>
            <Link href={link(sprache, "/")}>prepped</Link>
            <span>/</span>
            <span>{t.demo}</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {t.etikett}
          </span>
          <h1 id="titel">
            {t.titel[0]}
            <span className="o-mark">
              {t.titel[1]}
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">
            {t.unter}
            {t.unterStunden(DEMO_STUNDEN)}
          </p>
        </div>
      </section>
      <section className="o-abschnitt o-dm-wahl-ab" aria-labelledby="t-rolle">
        <div className="o-innen">
          <h2 id="t-rolle" className="o-dm-frage">
            <span className="o-dm-schritt">1</span>
            {t.werBistDu}
          </h2>
          {ich && !ich.demo && (
            <p className="o-meldung o-fehler">
              {t.angemeldet[0]}
              <b>{ich.benutzername}</b>
              {t.angemeldet[1]}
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
                    <span className="o-dm-titel">{t.schueler.titel}</span>{" "}
                    <ul>
                      {t.schueler.punkte.map((p) => (
                        <li key={p}>
                          <Ok />
                          {p}
                        </li>
                      ))}
                    </ul>{" "}
                    <span className="o-dm-mock o-dm-mock-s" aria-hidden="true">
                      <span className="o-dm-mk-kopf">
                        <b>{t.schueler.mockKopf}</b>
                        <em>{t.schueler.mockWann}</em>
                      </span>{" "}
                      <span className="o-balken">
                        <i style={{ width: "60%" }} />
                      </span>{" "}
                      <span className="o-dm-mk-zeile">
                        <Ok />
                        {t.schueler.mockZeilen[0]}
                      </span>{" "}
                      <span className="o-dm-mk-zeile">
                        <span className="o-box o-leer">
                          <svg viewBox="0 0 24 24">
                            <use href="#h" />
                          </svg>
                        </span>
                        {t.schueler.mockZeilen[1]}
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
                    <span className="o-dm-titel">{t.lehrkraft.titel}</span>{" "}
                    <ul>
                      {t.lehrkraft.punkte.map((p) => (
                        <li key={p}>
                          <Ok />
                          {p}
                        </li>
                      ))}
                    </ul>{" "}
                    <span className="o-dm-mock o-dm-mock-l" aria-hidden="true">
                      <span className="o-dm-mk-kopf">
                        <b>{t.lehrkraft.mockKopf}</b>
                        <em>{t.lehrkraft.mockAnzahl}</em>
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
                        {t.lehrkraft.mockZeile}
                      </span>
                    </span>
                  </>
                ),
              },
            ]}
            hinweis={
              <p className="o-dm-hinweis">{t.hinweis}</p>
            }
          />
          <ul className="o-dm-fakten">
            <li>
              <b>{t.fakten.klasse[0]}</b>
              <span>{t.fakten.klasse[1]}</span>
            </li>
            <li>
              <b>{t.fakten.nurDu[0]}</b>
              <span>{t.fakten.nurDu[1]}</span>
            </li>
            <li>
              <b>
                {DEMO_STUNDEN}
                {t.fakten.stunden[0]}
              </b>
              <span>{t.fakten.stunden[1]}</span>
            </li>
            <li>
              <b>{t.fakten.konto[0]}</b>
              <span>{t.fakten.konto[1]}</span>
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
                {t.rundgang.kicker}
              </span>
              <h2 id="t-rundgang">
                {t.rundgang.titel[0]}
                <span className="o-hl">{t.rundgang.titel[1]}</span>
              </h2>
            </div>
            <p className="o-lead">{t.rundgang.lead}</p>
          </div>
          <RundgangVorschau
            schritte={[
              {
                tag: v.termin.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.termin.tag}</span>
                      <h3>{v.termin.titel}</h3>
                      <p>{v.termin.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-kal">
                        {v.termin.termine.map(([tag, monat, titel, info], i) => (
                          <div key={i} className={i > 0 ? "o-neu" : undefined}>
                            <span>
                              {tag}
                              <br />
                              {monat}
                            </span>
                            <b>{titel}</b>
                            <em>{info}</em>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.liste.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.liste.tag}</span>
                      <h3>{v.liste.titel}</h3>
                      <p>{v.liste.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-cl">
                        <div className="o-rm-cl-kopf">
                          <b>{v.liste.kopf}</b>
                          <span>{v.liste.wann}</span>
                        </div>
                        <div className="o-balken">
                          <i style={{ width: "60%" }} />
                        </div>
                        <ul>
                          <li className="o-erledigt">
                            <Ok />
                            <span>{v.liste.punkte[0]}</span>
                          </li>
                          <li className="o-erledigt">
                            <Ok />
                            <span>{v.liste.punkte[1]}</span>
                          </li>
                          <li>
                            <span className="o-box o-leer">
                              <svg viewBox="0 0 24 24">
                                <use href="#h" />
                              </svg>
                            </span>
                            <span>{v.liste.punkte[2]}</span>
                          </li>
                          <li>
                            <span className="o-box o-leer">
                              <svg viewBox="0 0 24 24">
                                <use href="#h" />
                              </svg>
                            </span>
                            <span>{v.liste.punkte[3]}</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.seite.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.seite.tag}</span>
                      <h3>{v.seite.titel}</h3>
                      <p>{v.seite.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-seite">
                        <span className="o-klabel">{v.seite.label}</span>
                        <b>{v.seite.thema}</b>
                        <div className="o-formel">f(x) = k·x + d</div>
                        <div className="o-rm-merke">
                          <b>{v.seite.merke}</b>
                          {v.seite.merkeText}
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.karten.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.karten.tag}</span>
                      <h3>{v.karten.titel}</h3>
                      <p>{v.karten.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-karte">
                        <span className="o-klabel">{v.karten.label}</span>
                        <b>{v.karten.frage}</b>
                        <div className="o-wisch">
                          <span>{v.karten.nochmal}</span>
                          <span>{v.karten.kannIch}</span>
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.ueben.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.ueben.tag}</span>
                      <h3>{v.ueben.titel}</h3>
                      <p>{v.ueben.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-ueb">
                        <div className="o-frage">{v.ueben.frage}</div>
                        <div className="o-zahlen">
                          <span>{v.ueben.tipp}</span>
                          <span className="o-neu">{v.ueben.neu}</span>
                        </div>
                        <div className="o-weg">k = (7 − 3) : (3 − 1) = 2</div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.tutor.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.tutor.tag}</span>
                      <h3>{v.tutor.titel}</h3>
                      <p>{v.tutor.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-chat">
                        <div className="o-ich">{v.tutor.ich}</div>
                        <div className="o-ki">
                          <i>{v.tutor.tipp}</i>
                          {v.tutor.ki}
                        </div>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.bau.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.bau.tag}</span>
                      <h3>{v.bau.titel}</h3>
                      <p>{v.bau.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-bau">
                        {v.bau.teile.map((teil) => (
                          <div key={teil}>
                            <b>{teil}</b>
                            <em>{v.bau.fertig}</em>
                          </div>
                        ))}
                        <span className="o-knopf o-klein">{v.bau.freigeben}</span>
                      </div>
                    </div>
                  </>
                ),
              },
              {
                tag: v.abgaben.tag,
                inhalt: (
                  <>
                    <div className="o-rs-text">
                      <span className="o-rs-tagchip">{v.abgaben.tag}</span>
                      <h3>{v.abgaben.titel}</h3>
                      <p>{v.abgaben.text}</p>
                    </div>
                    <div className="o-rs-bild">
                      <div className="o-rm-abg">
                        <b>{v.abgaben.kopf}</b>
                        <div className="o-rm-bsp">
                          <i className="o-v">1</i>
                          <i className="o-v">2</i>
                          <i className="o-v">3</i>
                          <i className="o-v">4</i>
                          <i className="o-v">5</i>
                          <i>6</i>
                          <i>7</i>
                        </div>
                        <small>{v.abgaben.fuss}</small>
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
              {t.rundgang.starten}
            </Link>
            <span>{t.rundgang.tempo}</span>
          </div>
        </div>
      </section>
      <section className="o-abschnitt" aria-labelledby="t-weiter">
        <div className="o-innen o-kontaktband o-dm-schluss">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.schluss.kicker}
            </span>
            <h2 id="t-weiter">
              {t.schluss.titel[0]}
              <span className="o-hl">{t.schluss.titel[1]}</span>
            </h2>
            <p className="o-lead">
              {sp ? (
                <>
                  {t.schluss.leadSp[0]}
                  <span data-startphase="">{sp.bis}</span>
                  {t.schluss.leadSp[1]}
                  {HINWEISE[sprache].keinAbo}
                </>
              ) : (
                t.schluss.lead
              )}
            </p>
          </div>
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {t.schluss.kostenlos}
              <Pfeil />
            </Link>
            <Link className="o-knopf o-hell" href={link(sprache, "/fuer-schulen")}>
              {t.schluss.fuerSchulen}
            </Link>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
