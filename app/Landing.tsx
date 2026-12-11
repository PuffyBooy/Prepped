import Link from "next/link";
import Logo from "@/components/Logo";
import Fragen from "@/components/oeffentlich/Fragen";
import M from "@/components/oeffentlich/Markiert";
import ProbierGleich from "@/components/oeffentlich/ProbierGleich";
import StartLeiste from "@/components/oeffentlich/StartLeiste";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { Randnotiz } from "@/components/wow/Textmarker";
import type { Frage } from "@/lib/faq";
import { demoAn, KEIN_ABO, UNTER14_TEXT, type OeffentlicheLage } from "@/lib/oeffentlich";
import { ARTIKEL } from "@/lib/ratgeber";
import { etikett, Fett } from "./ratgeber/text";
import { schalterAn } from "@/lib/schalter";
import "@/components/oeffentlich/css/wow-start.css";

/**
 * Öffentliche Startseite (ohne Login), Etappe 6: für Schüler:innen und Eltern. Entwurf „A+C“ (Texte von Alex abgestimmt).
 * Server-Komponente; Bewegung nur per CSS (components/oeffentlich/css), mit prefers-reduced-motion abgeschaltet.
 * „Finde deine Schule“ führt auf /schulen?q=… . Startphase-Hinweise nur, solange sie läuft (Datum aus dem Admin).
 * Wow-Momente (Schalter „wow_momente“): „Probier's gleich“-Aufgabe im Startbild (Idee 8 mit dem Kästchen, Idee 3),
 * Textmarker in „So funktioniert's“, „Funktionen“ und beim Tutor, eine Randnotiz bei Schritt 3 (Idee 7).
 * Ist der Schalter aus, sieht die Seite aus wie vorher (kein Kärtchen, keine Markierungen).
 */
/** Drei Ratgeber-Artikel auf der Startseite (lib/ratgeber) – die meistgesuchten Themen */
const RATGEBER_START = ["schularbeit-vorbereiten", "zentralmatura-mathematik", "vokabeln-lernen"];

export default async function Landing({ lage, fragen }: { lage: OeffentlicheLage; fragen: Frage[] }) {
  const { sp } = lage;
  const [wow, demo, selbstHochladen] = await Promise.all([
    schalterAn("wow_momente", null),
    // Demo aus (Schalter „demo“): kein Demo-Link, nur „Kostenlos starten“
    demoAn(),
    // Ehrlich bleiben: „Foto vom Stoff → Prepped baut“ nur, solange Schüler:innen wirklich selbst hochladen können
    // (Schalter „schueler_upload“ für alle). Sonst kommt der Stoff von der Lehrkraft.
    schalterAn("schueler_upload", null),
  ]);
  const ratgeber = RATGEBER_START.map((slug) => ARTIKEL.find((a) => a.slug === slug)).filter((a) => a !== undefined);
  const faecher = ARTIKEL.filter((a) => a.art === "fach");
  return (
    <OeffentlicherRahmen seite="start">
    <section className="o-held" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          {sp && (
            <a className="o-etikett" href="#preise" data-startphase="">
              <span className="o-punkt" />
              <span>Startphase: bis {sp.bis} alles gratis</span>
            </a>
          )}
          <h1 id="titel">
            <span className="o-zeile">Schularbeit</span>
            <span className="o-zeile">am Freitag?</span>
            <span className="o-zeile">
              <span className="o-mark">
                Passt.
                <MarkHaken />
              </span>
            </span>
          </h1>
          {selbstHochladen ? (
            <p className="o-unter">
              {"Mach ein "}
              <b>Foto vom Stoff</b>
              . Prepped baut daraus Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist.
            </p>
          ) : (
            <p className="o-unter">
              {"Aus dem "}
              <b>Stoff deiner Lehrkraft</b>
              {" macht Prepped Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist."}
            </p>
          )}
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {"Kostenlos starten "}
              <Pfeil />
            </Link>
            <form className="o-schulsuche" role="search" action="/schulen">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <label className="o-nur-sr" htmlFor="schule">Schule suchen</label>
              <input id="schule" name="q" type="search" placeholder="Schule oder Ort" maxLength={80} autoComplete="off" />
              <button type="submit">Finde deine Schule</button>
            </form>
          </div>
          {demo && (
            <Link className="o-demo-link" href="/demo">
              {"Erst mal ohne Anmeldung ausprobieren "}
              <Pfeil />
            </Link>
          )}
          {wow && <ProbierGleich />}
        </div>
        <div className="o-buehne" role="img" aria-label="Animation: Ein Foto von Heftnotizen wird zu einer Lernseite mit Formel, Checkliste, Lernkarte und Probetest-Note.">
          <div className="o-sticker o-foto" aria-hidden="true">
            <span className="o-klammer" />
            <div className="o-hand">
              <u>Quadrat. Gleichungen</u>
              <span className="o-gl">x² + px + q = 0</span>
              {" Lösungsformel merken!!"}
              <br />
              {" → Diskriminante D"}
              <br />
              {" D > 0: zwei Lösungen"}
              <br />
              {" D = 0: eine"}
              <br />
              <small>SA am Fr, Kap. 4 + 5</small>
            </div>
            <span className="o-scan" />
            <span className="o-kamera-tag">IMG_2041.jpg</span>
          </div>
          <div className="o-sticker o-lernseite" aria-hidden="true">
            <div className="o-ls-kopf">
              <span>Lernseite · Mathe</span>
              <span className="o-chip">aus deinem Foto</span>
            </div>
            <h3>Quadratische Gleichungen</h3>
            <p>Die Diskriminante sagt dir vorher, wie viele Lösungen rauskommen.</p>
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
                Lösungsformel anwenden
              </li>
              <li>
                <Ok />
                Diskriminante deuten
              </li>
              <li>
                <Ok leer />
                Textaufgaben (Kap. 5)
              </li>
            </ul>
          </div>
          <div className="o-sticker o-quiz-chip o-farbig" aria-hidden="true">
            <Ok />
            12 Übungen fertig
          </div>
          <div className="o-sticker o-karte-mini o-farbig" aria-hidden="true">
            <span className="o-vorn">Lernkarte 3 / 18</span>
            <b>{"Was sagt D < 0?"}</b>
            <div className="o-wisch">
              <span>Nochmal</span>
              <span>Kann ich</span>
            </div>
          </div>
          <div className="o-sticker o-note" aria-hidden="true">
            <div>
              <small>PROBETEST</small>
              <b>1</b>
              <small>Sehr gut</small>
            </div>
          </div>
          <span className="o-buehne-label" aria-hidden="true">Foto rein. Lernseite raus.</span>
        </div>
      </div>
      <div className="o-band" aria-hidden="true">
        <div className="o-band-spur">
          <span>
            <Ok />
            Mathe
          </span>
          <span>
            <Ok />
            Englisch
          </span>
          <span>
            <Ok />
            Latein
          </span>
          <span>
            <Ok />
            Bio
          </span>
          <span>
            <Ok />
            Geschichte
          </span>
          <span>
            <Ok />
            Physik
          </span>
          <span>
            <Ok />
            Deutsch
          </span>
          <span>
            <Ok />
            Französisch
          </span>
          <span>
            <Ok />
            Chemie
          </span>
          <span>
            <Ok />
            Matura
          </span>
          <span>
            <Ok />
            Mathe
          </span>
          <span>
            <Ok />
            Englisch
          </span>
          <span>
            <Ok />
            Latein
          </span>
          <span>
            <Ok />
            Bio
          </span>
          <span>
            <Ok />
            Geschichte
          </span>
          <span>
            <Ok />
            Physik
          </span>
          <span>
            <Ok />
            Deutsch
          </span>
          <span>
            <Ok />
            Französisch
          </span>
          <span>
            <Ok />
            Chemie
          </span>
          <span>
            <Ok />
            Matura
          </span>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="cockpit" aria-labelledby="t-cockpit">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Dein Lern-Cockpit
            </span>
            <h2 id="t-cockpit">
              {"Sieh, wie "}
              <span className="o-hl">bereit</span>
              {" du bist."}
            </h2>
          </div>
          <p className="o-lead">
            Checkliste, Countdown und Fortschritt auf einen Blick. Kein Rätselraten mehr, ob du genug gelernt hast.
          </p>
        </div>
        <div className="o-bento" aria-label="So sieht Prepped aus">
          <div className="o-kachel o-k-ring o-auf">
            <div className="o-klabel">Checkliste · Mathe-Schularbeit</div>
            <div className="o-ringbox">
              <div className="o-ring">
                <svg viewBox="0 0 112 112" aria-hidden="true">
                  <circle cx="56" cy="56" r="48" fill="none" stroke="#2c2d27" strokeWidth="12" />
                  <circle className="o-ring-bogen" cx="56" cy="56" r="48" fill="none" stroke="#c6f432" strokeWidth="12" strokeLinecap="round" />
                </svg>
                <div className="o-wert">
                  <div>
                    72%
                    <small>bereit</small>
                  </div>
                </div>
              </div>
              <ul className="o-mini-liste">
                <li className="o-fertig">
                  <Ok />
                  <span>Lösungsformel</span>
                </li>
                <li className="o-fertig">
                  <Ok />
                  <span>Diskriminante</span>
                </li>
                <li>
                  <Ok leer />
                  <span>Textaufgaben</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="o-kachel o-k-count o-farbig o-auf" style={{ "--rot": "-1.5deg" } as React.CSSProperties}>
            <div className="o-klabel">Countdown</div>
            <div className="o-count-zahl">
              4
              <span>Tage</span>
            </div>
            <p>bis zur Mathe-Schularbeit</p>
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
            <div className="o-klabel">Lernfortschritt</div>
            <div className="o-gross">
              5
              <small>von 7 Tagen gelernt</small>
            </div>
            <div className="o-wochen">
              <div>
                <i className="o-an" />
                M
              </div>
              <div>
                <i className="o-an" />
                D
              </div>
              <div>
                <i className="o-an" />
                M
              </div>
              <div>
                <i />
                D
              </div>
              <div>
                <i className="o-an" />
                F
              </div>
              <div>
                <i className="o-an" />
                S
              </div>
              <div>
                <i />
                S
              </div>
            </div>
          </div>
          <div className="o-kachel o-k-rang o-auf">
            <div className="o-rang-kopf">
              <div>
                <h3>Challenge: Vokabel-Woche</h3>
                <small>4b Englisch · nur für alle, die mitmachen</small>
              </div>
              <span className="o-live">LÄUFT</span>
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
                <span className="o-pk">1 240</span>
              </div>
              <div className="o-rang-zeile o-du">
                <span className="o-pl">2</span>
                <span className="o-av" style={{ background: "#c6f432" }}>DU</span>
                <div>
                  <b>Du</b>
                  <div className="o-balken-l">
                    <i style={{ width: "84%" }} />
                  </div>
                </div>
                <span className="o-pk">1 130</span>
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
                <span className="o-pk">820</span>
              </div>
            </div>
          </div>
          <div className="o-kachel o-k-heute o-auf">
            <div className="o-klabel">Heute dran</div>
            <ul className="o-heute">
              <li className="o-fertig">
                <Ok />
                <span>Lernseite: Diskriminante</span>
                <em>4 min</em>
              </li>
              <li>
                <Ok leer />
                <span>12 Lernkarten wiederholen</span>
                <em>6 min</em>
              </li>
              <li>
                <Ok leer />
                <span>Probetest: Kapitel 4</span>
                <em>20 min</em>
              </li>
            </ul>
            <div className="o-heute-fuss">
              <span>Noch 2 offen</span>
              <b>ca. 26 min</b>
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
              So funktioniert&apos;s
            </span>
            <h2 id="t-schritte">
              {"Drei Schritte. "}
              <span className="o-hl">Null Chaos.</span>
            </h2>
          </div>
          <p className="o-lead">
            {"Kein Abschreiben, kein Zusammensuchen. Du bringst den Stoff, Prepped "}
            <M an={wow}>macht ihn lernbar</M>.
          </p>
        </div>
        <ol className="o-schritte">
          <li className="o-schritt o-auf">
            <span className="o-nr">01</span>
            {" "}
            <h3>Hochladen</h3>
            {" "}
            <p>Foto vom Heft, Tafelbild, Arbeitsblatt. Oder PDF, Word und GoodNotes.</p>
            {" "}
            <div className="o-tag-reihe">
              <span className="o-tag">Foto</span>
              <span className="o-tag">PDF</span>
              <span className="o-tag">Word</span>
              <span className="o-tag">GoodNotes</span>
            </div>
            {" "}
            <svg className="o-pfeil" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 22c8-8 18-10 30-4M26 10l8 8-9 5" />
            </svg>
          </li>
          <li className="o-schritt o-farbig o-auf">
            <span className="o-nr">02</span>
            {" "}
            <h3>Lernen</h3>
            {" "}
            <p>Lernseite lesen, Lernkarten wischen, Übungen rechnen. Bei jeder Übung neue Zahlen.</p>
            {" "}
            <div className="o-tag-reihe">
              <span className="o-tag">Lernseite</span>
              <span className="o-tag">Karten</span>
              <span className="o-tag">Quiz</span>
            </div>
            {" "}
            <svg className="o-pfeil" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 22c8-8 18-10 30-4M26 10l8 8-9 5" />
            </svg>
          </li>
          <li className="o-schritt o-auf">
            <span className="o-nr">03</span>
            {" "}
            <h3>Prüfung schaffen</h3>
            {" "}
            <p>Checkliste abhaken, Probetest schreiben, Note sehen. Dann ruhig schlafen.</p>
            {wow && (
              <span className="o-randnotiz-ort" aria-hidden="true">
                <Randnotiz pfeil="links">der beste Teil</Randnotiz>
              </span>
            )}
            {" "}
            <div className="o-tag-reihe">
              <span className="o-tag">Checkliste</span>
              <span className="o-tag">Probetest</span>
              <span className="o-tag">Note 1–5</span>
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
              Funktionen
            </span>
            <h2 id="t-funktionen">
              {"Alles, was du vor dem "}
              <span className="o-hl">Test</span>
              {" brauchst."}
            </h2>
          </div>
          <p className="o-lead">
            {"Aus "}
            <M an={wow}>deinem eigenen Stoff</M>
            {", nicht aus irgendeinem Lehrbuch. Darum passt es "}
            <M an={wow} verzoegerung={550}>genau zu deiner Schularbeit</M>.
          </p>
        </div>
        <div className="o-raster">
          <article className="o-fk o-fk-a o-auf">
            <h3>Checkliste für jede Schularbeit</h3>
            <p>Was kommt dran? Steht alles da. Abhaken, Balken wächst, Kopf wird frei.</p>
            <div className="o-mock o-cl" aria-hidden="true">
              <div className="o-cl-kopf">
                {"Mathe-SA · Freitag "}
                <span>5 von 7</span>
              </div>
              <div className="o-balken">
                <i />
              </div>
              <ul>
                <li className="o-erledigt">
                  <Ok />
                  <span>Lösungsformel</span>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>Diskriminante</span>
                </li>
                <li>
                  <Ok leer />
                  <span>Textaufgaben</span>
                </li>
              </ul>
            </div>
          </article>
          <article className="o-fk o-fk-b o-farbig o-auf">
            <h3>Übungen mit neuen Zahlen</h3>
            <p>
              Jedes Mal andere Angaben, damit du&apos;s wirklich kannst. Mit Lösungsweg Schritt für Schritt.
            </p>
            <div className="o-mock o-ueb" aria-hidden="true">
              <div className="o-frage">Löse: 2x² − 8x + 6 = 0</div>
              <div className="o-zahlen">
                <span>Runde 1: 2, −8, 6</span>
                <span className="o-neu">Runde 2: 3, −12, 9</span>
                <span>Runde 3: …</span>
              </div>
              <div className="o-weg">Lösungsweg: Durch 2 teilen, dann p = −4, q = 3 …</div>
            </div>
          </article>
          <article className="o-fk o-fk-c o-farbig o-auf">
            <h3>Lernkarten</h3>
            <p>Wischen, wiederholen, merken. Was du nicht kannst, kommt öfter.</p>
            <div className="o-mock o-stapel" aria-hidden="true">
              <div>Ablativus absolutus?</div>
              <div>Mitose: 4 Phasen?</div>
              <div>past perfect: wann?</div>
            </div>
          </article>
          <article className="o-fk o-fk-d o-auf">
            <h3>Probetest mit Note</h3>
            <p>Wie die echte Schularbeit. Am Ende eine Note von 1 bis 5.</p>
            <div className="o-mock o-probe" aria-hidden="true">
              <div className="o-ring">
                <svg viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15" style={{ stroke: "var(--linie)" }} />
                  <circle cx="18" cy="18" r="15" style={{ stroke: "var(--tinte)" }} strokeDasharray="80 95" strokeLinecap="round" />
                </svg>
                <b>2</b>
              </div>
              <div>
                <strong>Gut!</strong>
                <small>42 von 48 Punkten. Textaufgaben nochmal üben.</small>
              </div>
            </div>
          </article>
          <article className="o-fk o-fk-e o-farbig o-auf">
            <h3>Lernseiten & Matura</h3>
            <p>Kurz erklärt, Formeln sauber gesetzt. Und eigenes Training für die Matura.</p>
            <div className="o-mock o-matura" aria-hidden="true">
              <div>
                {"Lernseite: Integralrechnung "}
                <em>4 min</em>
              </div>
              <div>
                {"Matura-Training: Teil 1 "}
                <em>24 Aufg.</em>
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
              KI-Tutor
            </span>
            <h2 id="t-tutor" className="o-h2-breit">
              Hilft dir drauf.
              <br />
              <span className="o-hl">Sagt&apos;s dir nicht vor.</span>
            </h2>
            <p className="o-lead">
              {"Der Tutor kennt deinen Stoff. Statt fertiger Lösungen bekommst du "}
              <M an={wow}>den Tipp, der dir fehlt</M>
              . Genau das bleibt bei der Schularbeit hängen.
            </p>
            <ul className="o-tutor-liste">
              <li>
                <Ok />
                <span>
                  <b>Rechnung prüfen</b>
                  Foto vom Heft hochladen, Fehler finden lassen.
                </span>
              </li>
              <li>
                <Ok />
                <span>
                  <b>Mündlich abfragen</b>
                  Wie bei der Wiederholung, nur ohne Stress.
                </span>
              </li>
              <li>
                <Ok />
                <span>
                  <b>Wie einer 10-Jährigen</b>
                  „Erklär&apos;s mir einfach“ funktioniert wirklich.
                </span>
              </li>
              <li>
                <Ok />
                <span>
                  <b>Latein prüfen</b>
                  Deine Übersetzung Satz für Satz durchgehen.
                </span>
              </li>
            </ul>
          </div>
          <div className="o-chat-wrap">
            <div className="o-chat" role="img" aria-label="Beispielgespräch: Der KI-Tutor gibt einen Tipp statt der Lösung.">
              <div className="o-chat-kopf">
                <span className="o-ava">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
                  </svg>
                </span>
                <div>
                  <b>Tutor · Mathe</b>
                  <small>kennt: Kapitel 4 und 5</small>
                </div>
                <span className="o-chip2">Tipp-Modus</span>
              </div>
              <div className="o-blase o-ich">Ich check die 3b nicht. Kannst du mir einfach die Lösung sagen? 😅</div>
              <div className="o-blase o-ki">
                <span className="o-tipp">TIPP</span>
                <br />
                {"Fast! Schau zuerst auf die Diskriminante. Was kommt bei "}
                <span style={{ whiteSpace: "nowrap" }}>b² − 4ac</span>
                {" raus, wenn a = 1, b = 6 und c = 9?"}
              </div>
              <div className="o-blase o-ich">36 − 36 … also 0?</div>
              <div className="o-blase o-ki">
                Genau. Und was heißt D = 0 für die Anzahl der Lösungen? Probier&apos;s, ich schau drüber.
              </div>
              <div className="o-blase o-foto-blase">
                <i />
                Foto meiner Rechnung
              </div>
              <div className="o-chat-chips" aria-hidden="true">
                <span>Frag mich ab</span>
                <span>Erklär&apos;s einfacher</span>
                <span>Noch ein Tipp</span>
              </div>
            </div>
            <span className="o-sprech" aria-hidden="true">Kein Schummeln. Nur Kapieren.</span>
          </div>
        </div>
        <div className="o-trenn" role="presentation" />
        <div id="gemeinsam">
          <div className="o-kopfzeile">
            <div>
              <span className="o-kicker">
                <Ok />
                Gemeinsam lernen
              </span>
              <h2 id="t-gemeinsam" className="o-h2-breit">
                Mit deinen Leuten.
                <br />
                <span className="o-hl">Wer packt&apos;s?</span>
              </h2>
            </div>
            <p className="o-lead">
              Gruppe mit Freund:innen oder der ganzen Klasse gründen, Stoff teilen, Challenges starten. Die Rangliste sehen nur die, die mitmachen.
            </p>
          </div>
          <div className="o-g-raster">
            <div className="o-challenge">
              <div className="o-challenge-kopf">
                <div>
                  <h3>Challenge: Bio-Quiz Zelle</h3>
                  <p>Gruppe „4b Crew“ · 6 dabei</p>
                </div>
                <span className="o-badge-zeit">noch 2 Tage</span>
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
                  <span className="o-av" style={{ background: "#c6f432", boxShadow: "0 0 0 3px var(--karte),0 0 0 5px #c6f432" }}>DU</span>
                  <span className="o-name">Du</span>
                  <div className="o-stufe">
                    1
                    <small>1 310</small>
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
              <h3>Prüfungskalender</h3>
              <div className="o-kal">
                <div>
                  <span className="o-dat">
                    MO
                    <br />
                    12.1.
                  </span>
                  <span>Englisch-Test</span>
                  <span className="o-t">Jänner</span>
                </div>
                <div>
                  <span className="o-dat">
                    FR
                    <br />
                    16.1.
                  </span>
                  <span>Mathe-Schularbeit</span>
                  <span className="o-t">Jänner</span>
                </div>
                <div>
                  <span className="o-dat">
                    MI
                    <br />
                    21.1.
                  </span>
                  <span>Bio-Test</span>
                  <span className="o-t">Jänner</span>
                </div>
              </div>
            </div>
            <div className="o-mini-karte">
              <h3>Freund:innen einladen</h3>
              <p style={{ color: "var(--muted)", fontSize: "14.5px" }}>Link schicken, fertig. Die Gruppe sieht gleich den geteilten Stoff.</p>
              <div className="o-einladung">
                <span>prepped.at/g/4b-crew</span>
                <b>Link kopieren</b>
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
              Für Schulen & Lehrkräfte
            </span>
            <h2 id="t-schulen">Lehrer:in? Gib deinen Stoff einfach frei.</h2>
            <p className="o-lead">
              Mit dem Schul-Plan bekommt eure Schule eine eigene Seite. Lehrkräfte laden Stoff hoch und geben ihn für ihre Klassen frei.
            </p>
            <Link className="o-knopf o-tinte" href="/fuer-schulen">
              {"Für Schulen "}
              <Pfeil />
            </Link>
          </div>
          <ul>
            <li>
              <Ok />
              Eigene Schulseite, leicht zu finden
            </li>
            <li>
              <Ok />
              Stoff hochladen und freigeben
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
              Preise
            </span>
            <h2 id="t-preise">
              {sp ? (
                <>
                  {"Gratis in der "}
                  <span className="o-hl">Startphase</span>.
                </>
              ) : (
                <>
                  {"Gratis oder "}
                  <span className="o-hl">Plus</span>.
                </>
              )}
            </h2>
          </div>
          {sp && (
            <p className="o-lead" data-startphase="">
              Bis {sp.bis} kannst du alles nutzen, auch Plus. {KEIN_ABO}
              {lage.unter14 && <small className="o-u14">{UNTER14_TEXT}</small>}
            </p>
          )}
        </div>
        {sp && sp.gruenderMonate > 0 && (
          <div className="o-startphase o-farbig" data-startphase="">
            <span className="o-gross">Gründer-Vorteil</span>
            <p>
              Registrier dich bis {sp.bis} und du bekommst danach noch <b>{sp.gruenderMonate} Monate Plus geschenkt</b>. Ohne Zahlungsdaten, es startet kein Abo.
            </p>
          </div>
        )}
        <div className="o-plaene">
          <article className="o-plan">
            <div className="o-plan-kopf">
              <h3>Gratis</h3>
              <div className="o-preis">
                0 €
                <small>Grundfunktionen</small>
              </div>
            </div>
            <ul>
              <li>
                <Ok />
                KI-Tutor: 10 Fragen pro Tag
              </li>
              <li>
                <Ok />
                3 Lernstapel pro Monat
              </li>
              <li>
                <Ok />
                Lernseiten, Lernkarten, Übungen
              </li>
              <li>
                <Ok />
                Checklisten und Gruppen
              </li>
            </ul>
            <Link className="o-knopf o-hell" href="/registrieren">
              Kostenlos starten
            </Link>
          </article>
          <article className="o-plan o-plus o-nacht">
            <div className="o-plan-kopf">
              <h3>Plus</h3>
              <div className="o-preis">
                Preis folgt
                {sp && <small data-startphase="">jetzt gratis in der Startphase</small>}
              </div>
            </div>
            <ul>
              <li>
                <Ok />
                KI-Tutor: 50 Fragen pro Tag
              </li>
              <li>
                <Ok />
                Foto deiner Rechnung prüfen, mündlich abfragen
              </li>
              <li>
                <Ok />
                KI-Übungen und Probetest mit Note
              </li>
              <li>
                <Ok />
                Matura-Training und Podcast
              </li>
              <li>
                <Ok />
                Mehr Lernstapel
              </li>
            </ul>
            {sp ? (
              <Link className="o-knopf" href="/registrieren">
                Plus gratis nutzen
              </Link>
            ) : (
              <Link className="o-knopf" href="/preise">
                Mehr zu Plus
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
              Ratgeber
            </span>
            <h2 id="t-ratgeber">
              {"Lernen, aber "}
              <span className="o-mark">richtig.</span>
            </h2>
          </div>
          <p className="o-lead">Konkrete Schritte für Schularbeit, Test und Matura. Auch ohne Konto lesbar.</p>
        </div>
        <ul className="o-rg-karten">
          {ratgeber.map((a) => (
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
        <nav className="o-start-rg-fuss" aria-label="Ratgeber nach Fach">
          <span>Nach Fach:</span>
          {faecher.map((a) => (
            <Link key={a.slug} className="o-start-rg-fach" href={`/ratgeber/${a.slug}`}>
              {etikett(a)}
            </Link>
          ))}
          <Link className="o-start-rg-alle" href="/ratgeber">
            {`Alle ${ARTIKEL.length} Artikel `}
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
            FAQ
          </span>
          <h2 id="t-faq">
            {"Fragen? "}
            <span className="o-hl">Abgehakt.</span>
          </h2>
          <p className="o-lead">Für dich und auch für deine Eltern.</p>
        </div>
        <div>
          <Fragen fragen={fragen} erstesOffen />
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band o-schluss" aria-labelledby="t-schluss">
      <div className="o-innen">
        <h2 id="t-schluss">
          <span className="o-nur-sr">Be prepped.</span>
          <span className="o-be" aria-hidden="true">
            Be
            <Logo hoehe={120} schlicht />
          </span>
        </h2>
        <p className="o-lead">Nächste Schularbeit kommt bestimmt. Diesmal bist du bereit.</p>
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {"Kostenlos starten "}
            <Pfeil />
          </Link>
          {demo ? (
            <Link className="o-knopf o-geist" href="/demo">
              Ohne Anmeldung ausprobieren
            </Link>
          ) : (
            <Link className="o-knopf o-geist" href="/schulen">
              Finde deine Schule
            </Link>
          )}
        </div>
      </div>
    </section>
    <StartLeiste />
    </OeffentlicherRahmen>
  );
}
