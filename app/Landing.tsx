import Link from "next/link";
import Logo from "@/components/Logo";
import Fragen from "@/components/oeffentlich/Fragen";
import M from "@/components/oeffentlich/Markiert";
import ProbierGleich from "@/components/oeffentlich/ProbierGleich";
import StartLeiste from "@/components/oeffentlich/StartLeiste";
import StartVideo from "@/components/oeffentlich/StartVideo";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { Randnotiz } from "@/components/wow/Textmarker";
import type { Frage } from "@/lib/faq";
import { demoAn, HINWEISE, type OeffentlicheLage } from "@/lib/oeffentlich";
import { artikelIn, artikelListe } from "@/lib/ratgeber";
import { etikett, Fett } from "./ratgeber/text";
import { schalterAn } from "@/lib/schalter";
import { link, type Sprache } from "@/lib/sprache";
import { LANDING_TEXTE } from "./landing-texte";
import "@/components/oeffentlich/css/wow-start.css";

/**
 * Öffentliche Startseite (ohne Login), Etappe 6: für Schüler:innen und Eltern. Entwurf „A+C“ (Texte von Alex abgestimmt).
 * Server-Komponente; Bewegung nur per CSS (components/oeffentlich/css), mit prefers-reduced-motion abgeschaltet.
 * „Finde deine Schule“ führt auf /schulen?q=… . Startphase-Hinweise nur, solange sie läuft (Datum aus dem Admin).
 * Wow-Momente (Schalter „wow_momente“): „Probier's gleich“-Aufgabe im Startbild (Idee 8 mit dem Kästchen, Idee 3),
 * Textmarker in „So funktioniert's“, „Funktionen“ und beim Tutor, eine Randnotiz bei Schritt 3 (Idee 7).
 * Ist der Schalter aus, sieht die Seite aus wie vorher (kein Kärtchen, keine Markierungen).
 * Mehrsprachig (lib/sprache.ts): Texte aus app/landing-texte.ts, Englisch unter /en.
 */
/**
 * Drei Ratgeber-Artikel auf der Startseite (lib/ratgeber) – die meistgesuchten Themen, pro Sprache.
 * Englisch: eigene Artikel (lib/ratgeber/en).
 */
const RATGEBER_START: Record<Sprache, string[]> = {
  de: ["schularbeit-vorbereiten", "zentralmatura-mathematik", "vokabeln-lernen"],
  en: ["study-for-a-test-in-a-week", "active-recall", "learn-vocabulary-fast"],
};

export default async function Landing({ lage, fragen, sprache = "de" }: { lage: OeffentlicheLage; fragen: Frage[]; sprache?: Sprache }) {
  const { sp } = lage;
  const t = LANDING_TEXTE[sprache];
  const h = t.held;
  const [wow, demo, selbstHochladen] = await Promise.all([
    schalterAn("wow_momente", null),
    // Demo aus (Schalter „demo“): kein Demo-Link, nur „Kostenlos starten“
    demoAn(),
    // Ehrlich bleiben: „Foto vom Stoff → Prepped baut“ nur, solange Schüler:innen wirklich selbst hochladen können
    // (Schalter „schueler_upload“ für alle). Sonst kommt der Stoff von der Lehrkraft.
    schalterAn("schueler_upload", null),
  ]);
  const alleArtikel = artikelListe(sprache);
  const ratgeber = RATGEBER_START[sprache].map((slug) => artikelIn(sprache, slug)).filter((a) => a !== undefined);
  const faecher = alleArtikel.filter((a) => a.art === "fach");
  return (
    <OeffentlicherRahmen seite="start">
    <section className="o-held" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          {sp && (
            <a className="o-etikett" href="#preise" data-startphase="">
              <span className="o-punkt" />
              <span>{h.startphase(sp.bis)}</span>
            </a>
          )}
          <h1 id="titel">
            <span className="o-zeile">{h.zeilen[0]}</span>
            <span className="o-zeile">{h.zeilen[1]}</span>
            <span className="o-zeile">
              <span className="o-mark">
                {h.passt}
                <MarkHaken />
              </span>
            </span>
          </h1>
          {selbstHochladen ? (
            <p className="o-unter">
              {h.unterVor}
              <b>{h.unterFett}</b>
              {h.unterNach}
            </p>
          ) : (
            <p className="o-unter">
              {h.lehrkraftVor}
              <b>{h.lehrkraftFett}</b>
              {h.lehrkraftNach}
            </p>
          )}
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {h.kostenlosStarten}
              <Pfeil />
            </Link>
            <form className="o-schulsuche" role="search" action="/schulen">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <label className="o-nur-sr" htmlFor="schule">{h.schuleSuchen}</label>
              <input id="schule" name="q" type="search" placeholder={h.schuleOderOrt} maxLength={80} autoComplete="off" />
              <button type="submit">{h.findeSchule}</button>
            </form>
          </div>
          {demo && (
            <Link className="o-demo-link" href="/demo">
              {h.demoLink}
              <Pfeil />
            </Link>
          )}
          {wow && <ProbierGleich sprache={sprache} />}
        </div>
        <div className="o-buehne" role="img" aria-label={h.buehne}>
          <div className="o-sticker o-foto" aria-hidden="true">
            <span className="o-klammer" />
            <div className="o-hand">
              <u>{h.hand.titel}</u>
              <span className="o-gl">x² + px + q = 0</span>
              {h.hand.merken}
              <br />
              {h.hand.diskriminante}
              <br />
              {h.hand.zwei}
              <br />
              {h.hand.eine}
              <br />
              <small>{h.hand.sa}</small>
            </div>
            <span className="o-scan" />
            <span className="o-kamera-tag">IMG_2041.jpg</span>
          </div>
          <div className="o-sticker o-lernseite" aria-hidden="true">
            <div className="o-ls-kopf">
              <span>{h.lernseite}</span>
              <span className="o-chip">{h.ausFoto}</span>
            </div>
            <h3>{h.lsTitel}</h3>
            <p>{h.lsText}</p>
            <div className="o-formel">
              {"x = "}
              <span className="o-bruch">
                <span>
                  −b ± √
                  <span className="o-wurzel">b² − 4ac</span>
                </span>
                <span>2a</span>
              </span>
            </div>
            <ul className="o-ls-liste">
              <li>
                <Ok />
                {h.lsListe[0]}
              </li>
              <li>
                <Ok />
                {h.lsListe[1]}
              </li>
              <li>
                <Ok leer />
                {h.lsListe[2]}
              </li>
            </ul>
          </div>
          <div className="o-sticker o-quiz-chip o-farbig" aria-hidden="true">
            <Ok />
            {h.uebungenFertig}
          </div>
          <div className="o-sticker o-karte-mini o-farbig" aria-hidden="true">
            <span className="o-vorn">{h.lernkarte}</span>
            <b>{h.karteFrage}</b>
            <div className="o-wisch">
              <span>{h.umdrehen}</span>
              <span>{h.weiter}</span>
            </div>
          </div>
          <div className="o-sticker o-note" aria-hidden="true">
            <div>
              <small>{h.probetest}</small>
              <b>1</b>
              <small>{h.sehrGut}</small>
            </div>
          </div>
          <span className="o-buehne-label" aria-hidden="true">{h.buehneLabel}</span>
        </div>
      </div>
      <div className="o-band" aria-hidden="true">
        <div className="o-band-spur">
          {[...h.faecher, ...h.faecher].map((f, i) => (
            <span key={i}>
              <Ok />
              {f}
            </span>
          ))}
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-video" id="video" aria-labelledby="t-video">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.video.kicker}
            </span>
            <h2 id="t-video">
              {t.video.titel}
              <span className="o-hl">{t.video.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{t.video.lead}</p>
        </div>
        <StartVideo label={t.video.label} abspielen={t.video.abspielen} />
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="cockpit" aria-labelledby="t-cockpit">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.cockpit.kicker}
            </span>
            <h2 id="t-cockpit">
              {t.cockpit.titelVor}
              <span className="o-hl">{t.cockpit.titelHl}</span>
              {t.cockpit.titelNach}
            </h2>
          </div>
          <p className="o-lead">
            {t.cockpit.lead}
          </p>
        </div>
        <div className="o-bento" aria-label={t.cockpit.bento}>
          <div className="o-kachel o-k-ring o-auf">
            <div className="o-klabel">{t.cockpit.checkliste}</div>
            <div className="o-ringbox">
              <div className="o-ring">
                <svg viewBox="0 0 112 112" aria-hidden="true">
                  <circle cx="56" cy="56" r="48" fill="none" stroke="#2c2d27" strokeWidth="12" />
                  <circle className="o-ring-bogen" cx="56" cy="56" r="48" fill="none" stroke="#c6f432" strokeWidth="12" strokeLinecap="round" />
                </svg>
                <div className="o-wert">
                  <div>
                    72%
                    <small>{t.cockpit.bereit}</small>
                  </div>
                </div>
              </div>
              <ul className="o-mini-liste">
                <li className="o-fertig">
                  <Ok />
                  <span>{t.cockpit.themen[0]}</span>
                </li>
                <li className="o-fertig">
                  <Ok />
                  <span>{t.cockpit.themen[1]}</span>
                </li>
                <li>
                  <Ok leer />
                  <span>{t.cockpit.themen[2]}</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="o-kachel o-k-count o-farbig o-auf" style={{ "--rot": "-1.5deg" } as React.CSSProperties}>
            <div className="o-klabel">{t.cockpit.countdown}</div>
            <div className="o-count-zahl">
              4
              <span>{t.cockpit.tage}</span>
            </div>
            <p>{t.cockpit.bisSa}</p>
            <div className="o-count-teile">
              <i className="o-v" />
              <i className="o-v" />
              <i className="o-v" />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="o-kachel o-k-fort o-auf">
            <div className="o-klabel">{t.cockpit.fortschritt}</div>
            <div className="o-gross">
              5
              <small>{t.cockpit.vonTagen}</small>
            </div>
            <div className="o-wochen">
              <div>
                <i className="o-an" />
                {t.cockpit.wochentage[0]}
              </div>
              <div>
                <i className="o-an" />
                {t.cockpit.wochentage[1]}
              </div>
              <div>
                <i className="o-an" />
                {t.cockpit.wochentage[2]}
              </div>
              <div>
                <i />
                {t.cockpit.wochentage[3]}
              </div>
              <div>
                <i className="o-an" />
                {t.cockpit.wochentage[4]}
              </div>
              <div>
                <i className="o-an" />
                {t.cockpit.wochentage[5]}
              </div>
              <div>
                <i />
                {t.cockpit.wochentage[6]}
              </div>
            </div>
          </div>
          <div className="o-kachel o-k-rang o-auf">
            <div className="o-rang-kopf">
              <div>
                <h3>{t.cockpit.challenge}</h3>
                <small>{t.cockpit.challengeKlein}</small>
              </div>
              <span className="o-live">{t.cockpit.laeuft}</span>
            </div>
            <div className="o-rang">
              <div className="o-rang-zeile">
                <span className="o-pl">1</span>
                <span className="o-av" style={{ background: "#c9a7ff" }}>LM</span>
                <div>
                  Lena
                  <div className="o-balken-l">
                    <i style={{ width: "92%" }} />
                  </div>
                </div>
                <span className="o-pk">{t.cockpit.punkte[0]}</span>
              </div>
              <div className="o-rang-zeile o-du">
                <span className="o-pl">2</span>
                <span className="o-av" style={{ background: "#c6f432" }}>{t.cockpit.duKurz}</span>
                <div>
                  <b>{t.cockpit.du}</b>
                  <div className="o-balken-l">
                    <i style={{ width: "84%" }} />
                  </div>
                </div>
                <span className="o-pk">{t.cockpit.punkte[1]}</span>
              </div>
              <div className="o-rang-zeile">
                <span className="o-pl">3</span>
                <span className="o-av" style={{ background: "#7cc4ff" }}>JK</span>
                <div>
                  Jonas
                  <div className="o-balken-l">
                    <i style={{ width: "61%" }} />
                  </div>
                </div>
                <span className="o-pk">{t.cockpit.punkte[2]}</span>
              </div>
            </div>
          </div>
          <div className="o-kachel o-k-heute o-auf">
            <div className="o-klabel">{t.cockpit.heute}</div>
            <ul className="o-heute">
              <li className="o-fertig">
                <Ok />
                <span>{t.cockpit.heuteListe[0][0]}</span>
                <em>{t.cockpit.heuteListe[0][1]}</em>
              </li>
              <li>
                <Ok leer />
                <span>{t.cockpit.heuteListe[1][0]}</span>
                <em>{t.cockpit.heuteListe[1][1]}</em>
              </li>
              <li>
                <Ok leer />
                <span>{t.cockpit.heuteListe[2][0]}</span>
                <em>{t.cockpit.heuteListe[2][1]}</em>
              </li>
            </ul>
            <div className="o-heute-fuss">
              <span>{t.cockpit.offen}</span>
              <b>{t.cockpit.dauer}</b>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="so-gehts" aria-labelledby="t-schritte">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.schritte.kicker}
            </span>
            <h2 id="t-schritte">
              {t.schritte.titel}
              <span className="o-hl">{t.schritte.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">
            {t.schritte.leadVor}
            <M an={wow}>{t.schritte.leadMark}</M>
            {t.schritte.leadNach}
          </p>
        </div>
        <ol className="o-schritte">
          <li className="o-schritt o-auf">
            <span className="o-nr">01</span>
            {" "}
            <h3>{t.schritte.hochladen}</h3>
            {" "}
            <p>{t.schritte.hochladenText}</p>
            {" "}
            <div className="o-tag-reihe">
              {t.schritte.hochladenTags.map((x) => (
                <span key={x} className="o-tag">
                  {x}
                </span>
              ))}
            </div>
            {" "}
            <svg className="o-pfeil" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 22c8-8 18-10 30-4M26 10l8 8-9 5" />
            </svg>
          </li>
          <li className="o-schritt o-farbig o-auf">
            <span className="o-nr">02</span>
            {" "}
            <h3>{t.schritte.lernen}</h3>
            {" "}
            <p>{t.schritte.lernenText}</p>
            {" "}
            <div className="o-tag-reihe">
              {t.schritte.lernenTags.map((x) => (
                <span key={x} className="o-tag">
                  {x}
                </span>
              ))}
            </div>
            {" "}
            <svg className="o-pfeil" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 22c8-8 18-10 30-4M26 10l8 8-9 5" />
            </svg>
          </li>
          <li className="o-schritt o-auf">
            <span className="o-nr">03</span>
            {" "}
            <h3>{t.schritte.pruefung}</h3>
            {" "}
            <p>{t.schritte.pruefungText}</p>
            {wow && (
              <span className="o-randnotiz-ort" aria-hidden="true">
                <Randnotiz pfeil="links">{t.schritte.randnotiz}</Randnotiz>
              </span>
            )}
            {" "}
            <div className="o-tag-reihe">
              {t.schritte.pruefungTags.map((x) => (
                <span key={x} className="o-tag">
                  {x}
                </span>
              ))}
            </div>
          </li>
        </ol>
      </div>
    </section>
    <section className="o-abschnitt" id="funktionen" aria-labelledby="t-funktionen">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.funktionen.kicker}
            </span>
            <h2 id="t-funktionen">
              {t.funktionen.titelVor}
              <span className="o-hl">{t.funktionen.titelHl}</span>
              {t.funktionen.titelNach}
            </h2>
          </div>
          <p className="o-lead">
            {t.funktionen.leadVor}
            <M an={wow}>{t.funktionen.leadMark1}</M>
            {t.funktionen.leadMitte}
            <M an={wow} verzoegerung={550}>
              {t.funktionen.leadMark2}
            </M>
            {t.funktionen.leadNach}
          </p>
        </div>
        <div className="o-raster">
          <article className="o-fk o-fk-a o-auf">
            <h3>{t.funktionen.checkliste}</h3>
            <p>{t.funktionen.checklisteText}</p>
            <div className="o-mock o-cl" aria-hidden="true">
              <div className="o-cl-kopf">
                {t.funktionen.clKopf}
                <span>{t.funktionen.clStand}</span>
              </div>
              <div className="o-balken">
                <i />
              </div>
              <ul>
                <li className="o-erledigt">
                  <Ok />
                  <span>{t.funktionen.clListe[0]}</span>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>{t.funktionen.clListe[1]}</span>
                </li>
                <li>
                  <Ok leer />
                  <span>{t.funktionen.clListe[2]}</span>
                </li>
              </ul>
            </div>
          </article>
          <article className="o-fk o-fk-b o-farbig o-auf">
            <h3>{t.funktionen.uebungen}</h3>
            <p>{t.funktionen.uebungenText}</p>
            <div className="o-mock o-ueb" aria-hidden="true">
              <div className="o-frage">{t.funktionen.loese}</div>
              <div className="o-zahlen">
                <span>{t.funktionen.runden[0]}</span>
                <span className="o-neu">{t.funktionen.runden[1]}</span>
                <span>{t.funktionen.runden[2]}</span>
              </div>
              <div className="o-weg">{t.funktionen.weg}</div>
            </div>
          </article>
          <article className="o-fk o-fk-c o-farbig o-auf">
            <h3>{t.funktionen.lernkarten}</h3>
            <p>{t.funktionen.lernkartenText}</p>
            <div className="o-mock o-stapel" aria-hidden="true">
              <div>{t.funktionen.stapel[0]}</div>
              <div>{t.funktionen.stapel[1]}</div>
              <div>{t.funktionen.stapel[2]}</div>
            </div>
          </article>
          <article className="o-fk o-fk-d o-auf">
            <h3>{t.funktionen.probetest}</h3>
            <p>{t.funktionen.probetestText}</p>
            <div className="o-mock o-probe" aria-hidden="true">
              <div className="o-ring">
                <svg viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15" style={{ stroke: "var(--linie)" }} />
                  <circle cx="18" cy="18" r="15" style={{ stroke: "var(--tinte)" }} strokeDasharray="80 95" strokeLinecap="round" />
                </svg>
                <b>2</b>
              </div>
              <div>
                <strong>{t.funktionen.gut}</strong>
                <small>{t.funktionen.punkte}</small>
              </div>
            </div>
          </article>
          <article className="o-fk o-fk-e o-farbig o-auf">
            <h3>{t.funktionen.lernseiten}</h3>
            <p>{t.funktionen.lernseitenText}</p>
            <div className="o-mock o-matura" aria-hidden="true">
              <div>
                {t.funktionen.integral}
                <em>{t.funktionen.integralDauer}</em>
              </div>
              <div>
                {t.funktionen.matura}
                <em>{t.funktionen.maturaAufgaben}</em>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="tutor" aria-labelledby="t-tutor">
      <div className="o-innen">
        <div className="o-tutor-raster">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.tutor.kicker}
            </span>
            <h2 id="t-tutor" className="o-h2-breit">
              {t.tutor.titel}
              <br />
              <span className="o-hl">{t.tutor.titelHl}</span>
            </h2>
            <p className="o-lead">
              {t.tutor.leadVor}
              <M an={wow}>{t.tutor.leadMark}</M>
              {t.tutor.leadNach}
            </p>
            <ul className="o-tutor-liste">
              {t.tutor.liste.map(([titel, text]) => (
                <li key={titel}>
                  <Ok />
                  <span>
                    <b>{titel}</b>
                    {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="o-chat-wrap">
            <div className="o-chat" role="img" aria-label={t.tutor.chat}>
              <div className="o-chat-kopf">
                <span className="o-ava">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
                  </svg>
                </span>
                <div>
                  <b>{t.tutor.chatTitel}</b>
                  <small>{t.tutor.kennt}</small>
                </div>
                <span className="o-chip2">{t.tutor.modus}</span>
              </div>
              <div className="o-blase o-ich">{t.tutor.ich1}</div>
              <div className="o-blase o-ki">
                <span className="o-tipp">{t.tutor.tipp}</span>
                <br />
                {t.tutor.ki1Vor}
                <span style={{ whiteSpace: "nowrap" }}>b² − 4ac</span>
                {t.tutor.ki1Nach}
              </div>
              <div className="o-blase o-ich">{t.tutor.ich2}</div>
              <div className="o-blase o-ki">
                {t.tutor.ki2}
              </div>
              <div className="o-blase o-foto-blase">
                <i />
                {t.tutor.foto}
              </div>
              <div className="o-chat-chips" aria-hidden="true">
                <span>{t.tutor.chips[0]}</span>
                <span>{t.tutor.chips[1]}</span>
                <span>{t.tutor.chips[2]}</span>
              </div>
            </div>
            <span className="o-sprech" aria-hidden="true">{t.tutor.sprech}</span>
          </div>
        </div>
        <div className="o-trenn" role="presentation" />
        <div id="gemeinsam">
          <div className="o-kopfzeile">
            <div>
              <span className="o-kicker">
                <Ok />
                {t.gemeinsam.kicker}
              </span>
              <h2 id="t-gemeinsam" className="o-h2-breit">
                {t.gemeinsam.titel}
                <br />
                <span className="o-hl">{t.gemeinsam.titelHl}</span>
              </h2>
            </div>
            <p className="o-lead">
              {t.gemeinsam.lead}
            </p>
          </div>
          <div className="o-g-raster">
            <div className="o-challenge">
              <div className="o-challenge-kopf">
                <div>
                  <h3>{t.gemeinsam.challenge}</h3>
                  <p>{t.gemeinsam.gruppe}</p>
                </div>
                <span className="o-badge-zeit">{t.gemeinsam.zeit}</span>
              </div>
              <div className="o-podium" aria-hidden="true">
                <div className="o-p2">
                  <span className="o-av" style={{ background: "#7cc4ff" }}>JK</span>
                  <span className="o-name">Jonas</span>
                  <div className="o-stufe">
                    2
                    <small>980</small>
                  </div>
                </div>
                <div className="o-p1">
                  <span className="o-av" style={{ background: "#c6f432", boxShadow: "0 0 0 3px var(--karte),0 0 0 5px #c6f432" }}>
                    {t.gemeinsam.duKurz}
                  </span>
                  <span className="o-name">{t.gemeinsam.du}</span>
                  <div className="o-stufe">
                    1
                    <small>{t.gemeinsam.punkte1}</small>
                  </div>
                </div>
                <div className="o-p3">
                  <span className="o-av" style={{ background: "#c9a7ff" }}>LM</span>
                  <span className="o-name">Lena</span>
                  <div className="o-stufe">
                    3
                    <small>870</small>
                  </div>
                </div>
              </div>
              <div className="o-rang">
                <div className="o-rang-zeile">
                  <span className="o-pl">4</span>
                  <span className="o-av" style={{ background: "#ff9f7a" }}>AY</span>
                  <div>
                    Aylin
                    <div className="o-balken-l">
                      <i style={{ width: "58%" }} />
                    </div>
                  </div>
                  <span className="o-pk">760</span>
                </div>
                <div className="o-rang-zeile">
                  <span className="o-pl">5</span>
                  <span className="o-av" style={{ background: "#ffd36b" }}>MB</span>
                  <div>
                    Max
                    <div className="o-balken-l">
                      <i style={{ width: "41%" }} />
                    </div>
                  </div>
                  <span className="o-pk">540</span>
                </div>
              </div>
            </div>
            <div className="o-mini-karte">
              <h3>{t.gemeinsam.kalender}</h3>
              <div className="o-kal">
                {t.gemeinsam.termine.map((k) => (
                  <div key={k.datum}>
                    <span className="o-dat">
                      {k.tag}
                      <br />
                      {k.datum}
                    </span>
                    <span>{k.was}</span>
                    <span className="o-t">{k.monat}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="o-mini-karte">
              <h3>{t.gemeinsam.einladen}</h3>
              <p style={{ color: "var(--muted)", fontSize: "14.5px" }}>{t.gemeinsam.einladenText}</p>
              <div className="o-einladung">
                <span>prepped.at/g/4b-crew</span>
                <b>{t.gemeinsam.linkKopieren}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="schulen" aria-labelledby="t-schulen">
      <div className="o-innen">
        <div className="o-schulen">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.schulen.kicker}
            </span>
            <h2 id="t-schulen">{t.schulen.titel}</h2>
            <p className="o-lead">
              {t.schulen.lead}
            </p>
            <Link className="o-knopf o-tinte" href={link(sprache, "/fuer-schulen")}>
              {t.schulen.knopf}
              <Pfeil />
            </Link>
          </div>
          <ul>
            <li>
              <Ok />
              {t.schulen.liste[0]}
            </li>
            <li>
              <Ok />
              {t.schulen.liste[1]}
            </li>
          </ul>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="preise" aria-labelledby="t-preise">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.preise.kicker}
            </span>
            <h2 id="t-preise">
              {sp ? (
                <>
                  {t.preise.spVor}
                  <span className="o-hl">{t.preise.spHl}</span>.
                </>
              ) : (
                <>
                  {t.preise.sonstVor}
                  <span className="o-hl">{t.preise.sonstHl}</span>.
                </>
              )}
            </h2>
          </div>
          {sp && (
            <p className="o-lead" data-startphase="">
              {t.preise.lead(sp.bis)}
              {HINWEISE[sprache].keinAbo}
              {lage.unter14 && <small className="o-u14">{HINWEISE[sprache].unter14}</small>}
            </p>
          )}
        </div>
        {sp && sp.gruenderMonate > 0 && (
          <div className="o-startphase o-farbig" data-startphase="">
            <span className="o-gross">{t.preise.gruender}</span>
            <p>
              {t.preise.gruenderVor(sp.bis)}
              <b>{t.preise.gruenderFett(sp.gruenderMonate)}</b>
              {t.preise.gruenderNach}
            </p>
          </div>
        )}
        <div className="o-plaene">
          <article className="o-plan">
            <div className="o-plan-kopf">
              <h3>{t.preise.gratis}</h3>
              <div className="o-preis">
                {t.preise.gratisPreis}
                <small>{t.preise.grundfunktionen}</small>
              </div>
            </div>
            <ul>
              {t.preise.gratisListe.map((x) => (
                <li key={x}>
                  <Ok />
                  {x}
                </li>
              ))}
            </ul>
            <Link className="o-knopf o-hell" href="/registrieren">
              {t.preise.kostenlosStarten}
            </Link>
          </article>
          <article className="o-plan o-plus o-nacht">
            <div className="o-plan-kopf">
              <h3>{t.preise.plus}</h3>
              <div className="o-preis">
                {t.preise.preisFolgt}
                {sp && <small data-startphase="">{t.preise.jetztGratis}</small>}
              </div>
            </div>
            <ul>
              {t.preise.plusListe.map((x) => (
                <li key={x}>
                  <Ok />
                  {x}
                </li>
              ))}
            </ul>
            {sp ? (
              <Link className="o-knopf" href="/registrieren">
                {t.preise.plusGratis}
              </Link>
            ) : (
              <Link className="o-knopf" href={link(sprache, "/preise")}>
                {t.preise.mehrPlus}
              </Link>
            )}
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-start-rg" id="ratgeber" aria-labelledby="t-ratgeber">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.ratgeber.kicker}
            </span>
            <h2 id="t-ratgeber">
              {t.ratgeber.titelVor}
              <span className="o-mark">{t.ratgeber.titelMark}</span>
            </h2>
          </div>
          <p className="o-lead">{t.ratgeber.lead}</p>
        </div>
        <ul className="o-rg-karten">
          {ratgeber.map((a) => (
            <li key={a.slug}>
              <Link className="o-rg-karte" href={link(sprache, `/ratgeber/${a.slug}`)}>
                <span className="o-rg-etikett">{etikett(a, sprache)}</span>
                <b>{a.h1}</b>
                <span className="o-rg-auszug">
                  <Fett text={a.kurz} />
                </span>
                <span className="o-rg-mehr">
                  {t.ratgeber.lesen}
                  <Pfeil />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <nav className="o-start-rg-fuss" aria-label={t.ratgeber.nachFachLabel}>
          {faecher.length > 0 && <span>{t.ratgeber.nachFach}</span>}
          {faecher.map((a) => (
            <Link key={a.slug} className="o-start-rg-fach" href={link(sprache, `/ratgeber/${a.slug}`)}>
              {etikett(a, sprache)}
            </Link>
          ))}
          <Link className="o-start-rg-alle" href={link(sprache, "/ratgeber")}>
            {t.ratgeber.alle(alleArtikel.length)}
            <Pfeil />
          </Link>
        </nav>
      </div>
    </section>
    <section className="o-abschnitt o-faq" id="faq" aria-labelledby="t-faq">
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            {t.faq.kicker}
          </span>
          <h2 id="t-faq">
            {t.faq.titel}
            <span className="o-hl">{t.faq.titelHl}</span>
          </h2>
          <p className="o-lead">{t.faq.lead}</p>
        </div>
        <div>
          <Fragen fragen={fragen} erstesOffen />
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band o-schluss" aria-labelledby="t-schluss">
      <div className="o-innen">
        <h2 id="t-schluss">
          <span className="o-nur-sr">{t.schluss.srTitel}</span>
          <span className="o-be" aria-hidden="true">
            Be
            <Logo hoehe={120} schlicht />
          </span>
        </h2>
        <p className="o-lead">{t.schluss.lead}</p>
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {t.schluss.kostenlosStarten}
            <Pfeil />
          </Link>
          {demo ? (
            <Link className="o-knopf o-geist" href="/demo">
              {t.schluss.ohneAnmeldung}
            </Link>
          ) : (
            <Link className="o-knopf o-geist" href="/schulen">
              {t.schluss.findeSchule}
            </Link>
          )}
        </div>
      </div>
    </section>
    <StartLeiste text={t.schluss.kostenlosStarten} />
    </OeffentlicherRahmen>
  );
}
