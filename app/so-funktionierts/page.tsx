import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil, PlusAbz } from "@/components/oeffentlich/Symbole";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "So funktioniert's: vom Heftfoto zur Schularbeit · Prepped",
  beschreibung:
    "In fünf Schritten zur Schularbeit: Stoff hochladen, die KI baut Lernseite, Lernkarten und Übungen, du hakst die Checkliste ab, machst einen Probetest und gehst vorbereitet in die Schularbeit. Allein oder mit deiner Klasse.",
  pfad: "/so-funktionierts",
});

/** So funktioniert's (Etappe 6): fünf Schritte vom Heftfoto zur Schularbeit. Demo-Links nur, wenn die Demo an ist. */
export default async function SoFunktioniertsSeite() {
  const { sp, demo } = await oeffentlicheLage();
  return (
    <OeffentlicherRahmen seite="so-funktionierts" familie="f1" aktiv="so-funktionierts">
    <section className="o-held-seite" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          <a className="o-etikett" href="#schritte">
            <span className="o-punkt" />
            5 Schritte, einmal eingerichtet
          </a>
          <h1 id="titel">
            <span className="o-zeile">Vom Heftfoto</span>
            <span className="o-zeile">
              {"zur "}
              <span className="o-mark">
                Schularbeit.
                <MarkHaken />
              </span>
            </span>
          </h1>
          <p className="o-unter">
            {"Du lädst deinen Stoff hoch. Prepped macht daraus alles, was du zum Lernen brauchst. Du "}
            <b>hakst ab</b>
            , testest dich und gehst entspannt in die Schularbeit.
          </p>
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {"Kostenlos starten "}
              <Pfeil />
            </Link>
            {demo && (
              <Link className="o-knopf o-hell" href="/demo">
                Demo ohne Anmeldung
              </Link>
            )}
          </div>
        </div>
        <div className="o-video">
          <div className="o-video-rahmen" role="img" aria-label="Platzhalter für ein kurzes Erklärvideo: aus einem Heftfoto wird eine Lernseite.">
            <div className="o-video-leiste">
              <i />
              <i />
              <i />
              <span>so-gehts.mp4</span>
            </div>
            <div className="o-video-szene" aria-hidden="true">
              <div className="o-v-foto">
                <u>Quadr. Gleichungen</u>
                <br />
                x² + px + q = 0
                <br />
                Diskriminante D
                <br />
                {"D > 0: zwei Lösungen"}
              </div>
              <svg className="o-v-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
              <div className="o-v-seite">
                <b>Quadratische Gleichungen</b>
                <i />
                <i className="o-l" />
                <i />
                <i style={{ width: "80%" }} />
              </div>
            </div>
            <span className="o-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M7 4.5v15l12.5-7.5z" fill="#111" />
              </svg>
            </span>
            <div className="o-video-fuss" aria-hidden="true">
              <span>0:00</span>
              <span className="o-spur">
                <i />
              </span>
              <span>1:30</span>
            </div>
          </div>
          <span className="o-video-chip" aria-hidden="true">Video kommt bald</span>
          {demo && (
          <p className="o-video-unter">
            {"Bis dahin: der "}
            <Link href="/demo/rundgang">interaktive Rundgang</Link>
            , ohne Anmeldung.
          </p>
          )}
        </div>
      </div>
      <div className="o-innen" style={{ display: "block" }}>
        <ol className="o-fahrplan" aria-label="Die fünf Schritte">
          <li>
            <a href="#s1">
              <span className="o-kreis">1</span>
              <b>Hochladen</b>
              <small>Foto, PDF, Word</small>
            </a>
          </li>
          <li>
            <a href="#s2">
              <span className="o-kreis">2</span>
              <b>KI baut</b>
              <small>Seite, Karten, Übungen</small>
            </a>
          </li>
          <li>
            <a href="#s3">
              <span className="o-kreis">3</span>
              <b>Abhaken</b>
              <small>Checkliste</small>
            </a>
          </li>
          <li>
            <a href="#s4">
              <span className="o-kreis">4</span>
              <b>Probetest</b>
              <small>mit Note</small>
            </a>
          </li>
          <li>
            <a href="#s5">
              <span className="o-kreis">
                <svg viewBox="0 0 24 24">
                  <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
                </svg>
              </span>
              <b>Schularbeit</b>
              <small>bereit</small>
            </a>
          </li>
        </ol>
      </div>
    </section>
    <section className="o-abschnitt" id="schritte" aria-label="Die Schritte im Detail">
      <div className="o-innen o-stufen">
        <article className="o-stufe" id="s1">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">01</span>
            <span className="o-kicker">
              <Ok />
              Schritt 1 · Hochladen
            </span>
            <h2>
              {"Foto vom Stoff. "}
              <span className="o-hl">Fertig.</span>
            </h2>
            <p className="o-lead">
              Fotografier dein Heft, das Arbeitsblatt oder die Tafel. Oder lad PDF, Word oder GoodNotes hoch. Mehrere Dateien zu einem Thema werden ein Lernstapel.
            </p>
            <ul className="o-punkte">
              <li>
                <Ok />
                Handschrift geht auch, solange man sie lesen kann
              </li>
              <li>
                <Ok />
                Direkt vom Handy, ohne App-Store
              </li>
              <li>
                <Ok />
                Gratis: 3 Lernstapel pro Monat, mit Plus mehr
              </li>
            </ul>
          </div>
          <div className="o-rahmen o-m-hoch" role="img" aria-label="Beispiel: neuer Lernstapel Mathe mit vier hochgeladenen Dateien.">
            <div className="o-rahmen-kopf">
              Neuer Lernstapel · Mathe
              <span className="o-rechts o-chip-o">6B</span>
            </div>
            <div className="o-drop">
              <span className="o-kam">
                <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
              </span>
              <div>
                <b>Foto machen oder Datei ziehen</b>
                <small>Foto, PDF, Word, GoodNotes</small>
              </div>
            </div>
            <ul className="o-dateien">
              <li>
                <span className="o-typ" style={{ background: "var(--lime)" }}>JPG</span>
                <div>
                  <b>IMG_2041.jpg</b>
                  <small>Heft, Seite 34</small>
                </div>
                <Ok />
              </li>
              <li>
                <span className="o-typ" style={{ background: "var(--sky)" }}>PDF</span>
                <div>
                  <b>Kapitel-5.pdf</b>
                  <small>Arbeitsblatt, 3 Seiten</small>
                </div>
                <Ok />
              </li>
              <li>
                <span className="o-typ" style={{ background: "var(--lila)" }}>GN</span>
                <div>
                  <b>Mitschrift.goodnotes</b>
                  <div className="o-lade">
                    <i />
                  </div>
                </div>
                <small>64 %</small>
              </li>
              <li>
                <span className="o-typ" style={{ background: "var(--peach)" }}>DOC</span>
                <div>
                  <b>Formelsammlung.docx</b>
                  <small>wartet</small>
                </div>
                <Ok leer />
              </li>
            </ul>
            <div className="o-hoch-fuss">
              <span>Stapel 1 von 3 diesen Monat</span>
              <span className="o-chip-l">Gratis</span>
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s2">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">02</span>
            <span className="o-kicker">
              <Ok />
              Schritt 2 · Die KI baut
            </span>
            <h2>
              {"Lernseite, Karten, "}
              <span className="o-hl">Übungen.</span>
            </h2>
            <p className="o-lead">
              Aus deinem Stoff entstehen eine kurze Lernseite mit sauberen Formeln und Lernkarten zum Wischen. Mit Plus baut die KI beim Hochladen auch gleich Übungen und Probetests.
            </p>
            <ul className="o-punkte">
              <li>
                <Ok />
                Nur dein Stoff, nicht irgendwas aus dem Internet
              </li>
              <li>
                <Ok />
                Übungen mit jedes Mal neuen Zahlen und Lösungsweg
              </li>
              <li>
                <Ok />
                Passt was nicht? Mit Plus baust du ein Thema mit eigenem Hinweis neu
              </li>
            </ul>
            <div className="o-zettel">
              <b>TIPP</b>
              <span>Vergleich die Lernseite kurz mit deinem Heft. Du kennst deine Lehrkraft am besten.</span>
            </div>
          </div>
          <div className="o-m-baut" role="img" aria-label="Beispiel: aus dem Stoff entstehen eine Lernseite, 18 Lernkarten und Übungen.">
            <div className="o-sticker o-bau-seite">
              <div className="o-ls-kopf">
                Lernseite · Mathe
                <span className="o-chip">aus deinem Foto</span>
              </div>
              <h3>Quadratische Gleichungen</h3>
              <p>Die Diskriminante sagt dir vorher, wie viele Lösungen rauskommen.</p>
              <div className="o-formel">
                <span>x =</span>
                <span className="o-bruch">
                  <span>
                    −b ± √
                    <span className="o-wurzel">b² − 4ac</span>
                  </span>
                  <span>2a</span>
                </span>
              </div>
            </div>
            <div className="o-sticker o-bau-karten">
              <span className="o-klabel">Lernkarten</span>
              <b>18</b>
              <span>Karten zum Wischen</span>
            </div>
            <div className="o-sticker o-bau-ueb">
              <div className="o-rk">
                <span className="o-klabel">Übung 3 von 12</span>
                <PlusAbz />
              </div>
              <div className="o-ueb">
                <div className="o-frage">Löse: x² + 6x + 9 = 0</div>
                <div className="o-zahlen">
                  <span>a = 1</span>
                  <span>b = 6</span>
                  <span>c = 9</span>
                  <span className="o-neu">neue Zahlen</span>
                </div>
                <div className="o-weg">Lösungsweg anzeigen ↓</div>
              </div>
            </div>
            <div className="o-bau-status">
              <Ok />
              Fertig. 3 Themen erkannt.
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s3">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">03</span>
            <span className="o-kicker">
              <Ok />
              Schritt 3 · Abhaken
            </span>
            <h2>
              {"Deine Checkliste vor der "}
              <span className="o-hl">Schularbeit.</span>
            </h2>
            <p className="o-lead">
              Trag den Termin ein. Prepped zeigt dir, was drankommt. Du arbeitest Punkt für Punkt ab und siehst am Balken, wie weit du bist.
            </p>
            <ul className="o-punkte">
              <li>
                <Ok />
                Erledigtes hakst du ab, der Rest bleibt sichtbar
              </li>
              <li>
                <Ok />
                In Gruppen gibt es dazu einen gemeinsamen Prüfungskalender
              </li>
            </ul>
          </div>
          <div className="o-rahmen o-m-check" role="img" aria-label="Beispiel: Checkliste für die Mathe-Schularbeit am Freitag, 4 von 6 Punkten erledigt.">
            <div className="o-sa-kopf">
              <div className="o-kal-blatt">
                <small>FR</small>
                <b>14</b>
                <em>März</em>
              </div>
              <div>
                <h3>Schularbeit Mathe</h3>
                <p>Kapitel 4 und 5 · noch 3 Tage</p>
              </div>
              <span className="o-chip-l">4 / 6</span>
            </div>
            <div className="o-cl">
              <div className="o-cl-kopf">
                {"Fortschritt "}
                <span>67 %</span>
              </div>
              <div className="o-balken">
                <i style={{ width: "67%" }} />
              </div>
              <ul>
                <li className="o-erledigt">
                  <Ok />
                  <span>Lösungsformel anwenden</span>
                  <em>Lernseite</em>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>Diskriminante deuten</span>
                  <em>12 Übungen</em>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>Satz von Vieta</span>
                  <em>Karten</em>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>Gleichungen faktorisieren</span>
                  <em>Übungen</em>
                </li>
                <li>
                  <Ok leer />
                  <span>Textaufgaben (Kap. 5)</span>
                  <em>Lernseite</em>
                </li>
                <li>
                  <Ok leer />
                  <span>Probetest machen</span>
                  <em>Plus</em>
                </li>
              </ul>
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s4">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">04</span>
            <span className="o-kicker">
              <Ok />
              Schritt 4 · Probetest
            </span>
            <h2>
              {"Probetest. Wie die "}
              <span className="o-hl">echte.</span>
            </h2>
            <p className="o-lead">
              Ein Test im Stil deiner Schularbeit, mit Punkten und Note von 1 bis 5. Danach siehst du, wo es noch hakt, und übst genau das nach.
            </p>
            <ul className="o-punkte">
              <li>
                <Ok />
                Mit Lösungen zu jeder Aufgabe
              </li>
              <li>
                <Ok />
                Für die Matura gibt es eigenes Matura-Training
              </li>
              {sp && (
              <li>
                <PlusAbz />
                <span>In der Startphase für alle gratis</span>
              </li>
              )}
            </ul>
          </div>
          <div className="o-rahmen o-m-probe" role="img" aria-label="Beispiel: Probetest Mathe mit 38 von 48 Punkten, Note 2.">
            <div className="o-rahmen-kopf">
              Probetest · Mathe 6B
              <span className="o-rechts">
                <PlusAbz />
              </span>
            </div>
            <div className="o-probe-raster">
              <ol className="o-aufgaben">
                <li>
                  <span className="o-n">1</span>
                  <span>Lösungsformel</span>
                  <em className="o-ok">12 / 12</em>
                </li>
                <li>
                  <span className="o-n">2</span>
                  <span>Diskriminante</span>
                  <em className="o-ok">10 / 10</em>
                </li>
                <li>
                  <span className="o-n">3</span>
                  <span>Vieta</span>
                  <em className="o-halb">8 / 12</em>
                </li>
                <li>
                  <span className="o-n">4</span>
                  <span>Textaufgabe</span>
                  <em className="o-halb">8 / 14</em>
                </li>
              </ol>
              <div className="o-note-gross">
                <div className="o-note-ring">
                  <div>
                    <small>NOTE</small>
                    <b>2</b>
                    <small>Gut</small>
                  </div>
                </div>
                <p>38 / 48 Punkte</p>
              </div>
            </div>
            <div className="o-probe-fuss">
              <Ok />
              <span>
                {"Zu jeder Aufgabe gibt es die "}
                <b>Lösung mit Weg</b>
                .
              </span>
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s5">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">05</span>
            <span className="o-kicker">
              <Ok />
              Schritt 5 · Schularbeit
            </span>
            <h2>
              {"Alles abgehakt. "}
              <span className="o-hl">Los geht&apos;s.</span>
            </h2>
            <p className="o-lead">
              Am Tag der Schularbeit weißt du, was du kannst. Kein Panik-Lernen um Mitternacht. Danach legst du den nächsten Termin an und das Spiel geht von vorn los.
            </p>
          </div>
          <div className="o-rahmen o-m-sa" role="img" aria-label="Beispiel: Checkliste zu 100 Prozent erledigt, bereit für die Schularbeit.">
            <span className="o-klabel">Freitag, 14. März · 8:00</span>
            <h3>
              {"Du bist "}
              <em>bereit.</em>
            </h3>
            <div className="o-sa-voll">
              <span className="o-spur" />
              <span>6 / 6</span>
            </div>
            <ul className="o-sa-liste">
              <li>
                <Ok />
                Lösungsformel
              </li>
              <li>
                <Ok />
                Diskriminante
              </li>
              <li>
                <Ok />
                Satz von Vieta
              </li>
              <li>
                <Ok />
                Faktorisieren
              </li>
              <li>
                <Ok />
                Textaufgaben
              </li>
              <li>
                <Ok />
                Probetest: 2
              </li>
            </ul>
            <span className="o-glueck" aria-hidden="true">Viel Glück!</span>
          </div>
        </article>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="gemeinsam" aria-labelledby="t-wege" style={{ marginTop: "130px" }}>
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Zwei Wege
            </span>
            <h2 id="t-wege">
              {"Allein oder mit deiner "}
              <span className="o-hl">Klasse.</span>
            </h2>
          </div>
          <p className="o-lead">
            Prepped funktioniert für dich allein. Mit Freund:innen, Klasse und Lehrkraft wird&apos;s noch besser.
          </p>
        </div>
        <div className="o-pfade">
          <article className="o-pfad">
            <div className="o-pfad-kopf">
              <span className="o-ava">
                <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4.5 20c1.3-4 4.2-6 7.5-6s6.2 2 7.5 6" />
                </svg>
              </span>
              <div>
                <small>Für Schüler:innen</small>
                <h3>Du lernst allein</h3>
              </div>
            </div>
            <ol>
              <li>
                <span>
                  <b>Stoff hochladen</b>
                  , egal ob Foto oder Datei.
                </span>
              </li>
              <li>
                <span>
                  <b>Checkliste</b>
                  {" für den nächsten Test anlegen."}
                </span>
              </li>
              <li>
                <span>
                  <b>Tutor fragen</b>
                  , wenn du hängst. Er gibt Tipps statt Lösungen.
                </span>
              </li>
              <li>
                <span>
                  <b>Probetest</b>
                  {" machen und schauen, wo du stehst."}
                </span>
              </li>
            </ol>
            <div className="o-mini" aria-hidden="true">
              <div className="o-blase o-ich">Kannst du&apos;s mir wie einer 10-Jährigen erklären?</div>
              <div className="o-blase o-ki">
                <span className="o-tipp">TIPP</span>
                <br />
                Klar. Stell dir die Diskriminante wie einen Wegweiser vor …
              </div>
            </div>
          </article>
          <article className="o-pfad">
            <div className="o-pfad-kopf">
              <span className="o-ava" style={{ background: "var(--sky)" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="8" cy="8" r="3.2" />
                  <circle cx="16.5" cy="9" r="2.6" />
                  <path d="M2.5 19.5c.9-3.2 3-5 5.5-5s4.6 1.8 5.5 5M14 14.6c2.6-.6 5.6.7 6.8 4.9" />
                </svg>
              </span>
              <div>
                <small>Mit Klasse und Lehrkraft</small>
                <h3>Ihr lernt gemeinsam</h3>
              </div>
            </div>
            <ol>
              <li>
                <span>
                  <b>Gruppe gründen</b>
                  {" und per Einladungslink teilen."}
                </span>
              </li>
              <li>
                <span>
                  <b>Stoff teilen</b>
                  : einer lädt hoch, alle lernen damit.
                </span>
              </li>
              <li>
                <span>
                  <b>Lehrkraft gibt Stoff frei</b>
                  , wenn eure Schule auf Prepped ist.
                </span>
              </li>
              <li>
                <span>
                  <b>Challenge starten</b>
                  . Die Rangliste sehen nur die, die mitmachen.
                </span>
              </li>
            </ol>
            <div className="o-mini" aria-hidden="true">
              <div className="o-freigabe">
                <span className="o-av" style={{ background: "#e3dcff" }}>MH</span>
                <div>
                  <b>Mag. Huber hat Stoff freigegeben</b>
                  <small>Mathe 6B · Kapitel 5</small>
                </div>
                <span className="o-chip-l">neu</span>
              </div>
              <div className="o-kal">
                <div>
                  <span className="o-dat">FR 14</span>
                  <span>Schularbeit Mathe</span>
                  <span className="o-t">in 3 Tagen</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    {demo && (
    <section className="o-abschnitt" id="demo" aria-labelledby="t-demo">
      <div className="o-innen">
        <div className="o-demo o-farbig">
          <div>
            <span className="o-kicker">
              <Ok />
              Demo
            </span>
            <h2 id="t-demo">Erst schauen? Klick dich durch.</h2>
            <p>
              Probier Prepped mit Beispielstoff aus. Ganz ohne Anmeldung. Oder lass dich im geführten Rundgang durchführen.
            </p>
            <div className="o-aktionen">
              <Link className="o-knopf o-tinte" href="/demo">
                {"Demo öffnen "}
                <Pfeil />
              </Link>
              <Link className="o-knopf o-hell" href="/demo/rundgang">Geführter Rundgang</Link>
            </div>
          </div>
          <div className="o-demo-fenster" aria-hidden="true">
            <div className="o-demo-leiste">
              <span>prepped.at/demo</span>
            </div>
            <div className="o-demo-inhalt">
              <div className="o-reihe">
                <span className="o-an">Mathe</span>
                <span>Englisch</span>
                <span>Bio</span>
              </div>
              <b style={{ font: "800 22px/1.1 var(--display)", letterSpacing: "-.03em" }}>Beispiel: Quadratische Gleichungen</b>
              <i />
              <i className="o-k" />
              <i />
              <span className="o-weiter">Weiter →</span>
            </div>
          </div>
        </div>
      </div>
    </section>
    )}
    <section className="o-abschnitt o-faq" id="faq" aria-labelledby="t-faq">
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            Fragen zum Ablauf
          </span>
          <h2 id="t-faq">
            {"Noch was "}
            <span className="o-hl">unklar?</span>
          </h2>
          <p className="o-lead">Mehr Antworten findest du in den FAQ.</p>
        </div>
        <div>
          <details open>
            <summary>Welche Dateien kann ich hochladen?</summary>
            <p>
              Fotos vom Heft, vom Arbeitsblatt oder von der Tafel. Außerdem PDF, Word und GoodNotes. Mehrere Dateien zu einem Thema werden ein Lernstapel.
            </p>
          </details>
          <details>
            <summary>Brauche ich eine App?</summary>
            <p>
              Nein. Prepped läuft im Browser auf Handy, Tablet und Laptop. Wenn du willst, installierst du es wie eine App auf deinem Startbildschirm.
            </p>
          </details>
          <details>
            <summary>Muss meine Schule bei Prepped sein?</summary>
            <p>
              Nein. Du kannst sofort allein loslegen. Ist deine Schule dabei, können Lehrkräfte zusätzlich Stoff freigeben.
            </p>
          </details>
          <details>
            <summary>Macht die KI meine Hausübung?</summary>
            <p>
              Nein. Der Tutor hilft dir mit Tipps, damit du selbst draufkommst. Das bringt dir bei der Schularbeit viel mehr.
            </p>
          </details>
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
        <p className="o-lead">Erstes Foto hochladen dauert eine Minute. Die nächste Schularbeit kommt bestimmt.</p>
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {"Kostenlos starten "}
            <Pfeil />
          </Link>
          <Link className="o-knopf o-geist" href="/funktionen">Alle Funktionen</Link>
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
