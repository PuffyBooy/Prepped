import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import AnfrageFormular from "./AnfrageFormular";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Für Schulen und Träger · Prepped",
  beschreibung:
    "Lehrkräfte laden Stoff hoch, die KI baut Lernseite, Lernkarten und Quiz, du gibst frei. Abgaben mit 80-%-Regel, Schularbeitsplan, Schulseite. AVV für Schule und Träger, keine Werbung.",
  pfad: "/fuer-schulen",
});

/** Für Schulen (Etappe 6): Schul-Plan, Werkzeuge für Lehrkräfte und das Anfrage-Formular (früher auf der Startseite). */
export default async function FuerSchulenSeite() {
  const { sp, demo, kiUsa } = await oeffentlicheLage();
  return (
    <OeffentlicherRahmen seite="fuer-schulen" familie="f2" aktiv="fuer-schulen">
    <section className="o-seitenheld" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          <nav className="o-pfad" aria-label="Pfad">
            <Link href="/">prepped</Link>
            <span>/</span>
            <span>Für Schulen</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            Für Lehrkräfte, Direktion, IT und Träger
          </span>
          <h1 id="titel">
            <span className="o-zeile">Stoff rein.</span>
            <span className="o-zeile">Lernseite</span>
            <span className="o-zeile">
              <span className="o-mark">
                raus.
                <MarkHaken />
              </span>
            </span>
          </h1>
          <p className="o-unter">
            {"Du lädst dein Tafelbild hoch. Die KI baut "}
            <b>Lernseite, Lernkarten und Quiz</b>
            . Du prüfst und gibst frei. Deine Klasse lernt genau das, was ihr im Unterricht macht.
          </p>
          <div className="o-aktionen">
            <a className="o-knopf" href="#anfrage">
              {"Anfrage stellen "}
              <Pfeil />
            </a>
            {demo && (
              <Link className="o-knopf o-hell" href="/demo">
                Demo als Lehrkraft
              </Link>
            )}
          </div>
        </div>
        <div className="o-sb-buehne" aria-hidden="true">
          <div className="o-sb-tafel">
            <span className="o-kamera-tag">tafel_7b.jpg</span>
            <div className="o-sb-kreide">
              Lineare Funktion
              <br />
              <span>f(x) = k·x + d</span>
              <br />
              <small>
                k … Steigung
                <br />
                d … Abschnitt auf der y-Achse
              </small>
            </div>
          </div>
          <div className="o-sticker o-sb-pruef">
            <div className="o-ls-kopf">
              {"Baukasten · Mathe 7b "}
              <span className="o-chip">KI-Entwurf</span>
            </div>
            <h3>Lineare Funktionen</h3>
            <ul className="o-sb-teile">
              <li>
                <Ok />
                {"Lernseite "}
                <em>4 Abschnitte</em>
              </li>
              <li>
                <Ok />
                {"Lernkarten "}
                <em>14 Karten</em>
              </li>
              <li>
                <span className="o-box o-leer">
                  <svg viewBox="0 0 24 24">
                    <use href="#h" />
                  </svg>
                </span>
                {"Quiz "}
                <em>prüfen</em>
              </li>
            </ul>
            <div className="o-sb-frei">
              <span>Freigeben für</span>
              <b className="o-an">7b</b>
              <b className="o-an">7c</b>
              <b>7a</b>
              <span className="o-knopf o-klein o-sb-frei-knopf">Freigeben</span>
            </div>
          </div>
          <div className="o-sticker o-sb-abgabe">
            <div className="o-vorn">HÜ 12 · Abgabe Do 8:00</div>
            <b>6 von 7 Bsp. nötig</b>
            <div className="o-sb-klasse">
              <i style={{ width: "79%" }} />
            </div>
            <small>19 von 24 haben&apos;s geschafft</small>
          </div>
          <div className="o-sticker o-note o-sb-80">
            <div>
              <small>REGEL</small>
              <b>80%</b>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-eng" id="fuer-wen" aria-labelledby="t-wen">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Für wen
            </span>
            <h2 id="t-wen">
              {"Eine Plattform. "}
              <span className="o-hl">Vier Blicke.</span>
            </h2>
          </div>
          <p className="o-lead">Läuft im Browser, ohne Installation.</p>
        </div>
        <ul className="o-rollen">
          <li className="o-rolle-k">
            <span className="o-r-nr">01</span>
            {" "}
            <h3>Lehrkräfte</h3>
            {" "}
            <p>
              Stoff hochladen, KI-Entwurf prüfen, für deine Kurse freigeben. Abgaben und Prüfungen im Blick.
            </p>
            {" "}
            <ul className="o-r-punkte">
              <li>Baukasten mit KI</li>
              <li>Abgaben mit 80-%-Regel</li>
              <li>Mitteilungen an den Kurs</li>
            </ul>
          </li>
          <li className="o-rolle-k o-farbig">
            <span className="o-r-nr">02</span>
            {" "}
            <h3>Direktion</h3>
            {" "}
            <p>
              Eure Schule bekommt eine eigene Seite mit Logo und Farbe. Ein Schul-Plan für alle bestätigten Mitglieder.
            </p>
            {" "}
            <ul className="o-r-punkte">
              <li>Schulseite</li>
              <li>Eigenes KI-Budget</li>
            </ul>
          </li>
          <li className="o-rolle-k">
            <span className="o-r-nr">03</span>
            {" "}
            <h3>IT-Kustod:innen</h3>
            {" "}
            <p>Keine Installation, kein Gerätezwang. Klassen und Zugangscodes legt ihr selbst an.</p>
            {" "}
            <ul className="o-r-punkte">
              <li>Browser und App am Startbildschirm</li>
              <li>Zwei-Faktor und Passkeys</li>
              <li>Neue Funktionen per Schalter</li>
            </ul>
          </li>
          <li className="o-rolle-k">
            <span className="o-r-nr">04</span>
            {" "}
            <h3>Bildungsdirektion & Träger</h3>
            {" "}
            <p>Mehrere Schulen, ein Vertrag. Mit AVV und einer festen Ansprechperson.</p>
            {" "}
            <ul className="o-r-punkte">
              <li>Schulverbund</li>
              <li>Auftragsverarbeitung (AVV)</li>
              <li>Eigene Ansprechperson</li>
            </ul>
          </li>
        </ul>
      </div>
    </section>
    <section className="o-nacht o-nacht-band o-eng o-sb-ablauf" id="ablauf" aria-labelledby="t-ablauf">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              So läuft&apos;s für Lehrkräfte
            </span>
            <h2 id="t-ablauf">
              {"Hochladen. Prüfen. "}
              <span className="o-hl">Freigeben.</span>
            </h2>
          </div>
          <p className="o-lead">
            Du bleibst die Instanz. Die KI macht den Entwurf, du entscheidest, was die Klasse sieht.
          </p>
        </div>
        <ol className="o-ab-schritte">
          <li className="o-kachel">
            <span className="o-ab-nr">1</span>
            {" "}
            <h3>Hochladen</h3>
            {" "}
            <p>Tafelbild, Heftseite, Arbeitsblatt. Auch Videos werden abgeschrieben.</p>
            {" "}
            <div className="o-formate">
              <span>Foto</span>
              <span>PDF</span>
              <span>Word</span>
              <span>GoodNotes</span>
              <span>Video</span>
            </div>
          </li>
          <li className="o-kachel">
            <span className="o-ab-nr">2</span>
            {" "}
            <h3>KI baut, du prüfst</h3>
            {" "}
            <p>
              Lernseite mit Formeln und Merke-Kästen, Lernkarten, Quiz. Alles im Baukasten änderbar.
            </p>
            {" "}
            <div className="o-ab-mini">
              <div>
                <b>Lernseite</b>
                <span className="o-ok">fertig</span>
              </div>
              <div>
                <b>Lernkarten</b>
                <span className="o-ok">fertig</span>
              </div>
              <div>
                <b>Quiz</b>
                <span>wird gebaut …</span>
              </div>
            </div>
          </li>
          <li className="o-kachel o-ab-lime">
            <span className="o-ab-nr">3</span>
            {" "}
            <h3>Freigeben</h3>
            {" "}
            <p>Für einen Kurs oder mehrere. Die Klasse sieht es sofort unter „Im Unterricht“.</p>
            {" "}
            <div className="o-ab-frei">
              <Ok />
              <b>Freigegeben für 7b, 7c</b>
            </div>
          </li>
        </ol>
      </div>
    </section>
    <section className="o-abschnitt" id="werkzeuge" aria-labelledby="t-werkzeuge">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Im Unterricht
            </span>
            <h2 id="t-werkzeuge">
              {"Weniger nachlaufen. "}
              <span className="o-hl">Mehr unterrichten.</span>
            </h2>
          </div>
        </div>
        <div className="o-wz-raster">
          <article className="o-fk o-wz-abgabe">
            <span className="o-klabel">Abgaben</span>
            <h3>Die 80-%-Regel</h3>
            <p>
              Beispiele eintippen, Prepped erkennt sie. Die Klasse hakt ab und lädt Fotos hoch. Du siehst, wer die nötigen 80 % hat.
            </p>
            <div className="o-wz-stat">
              <div className="o-an">
                <b>19</b>
                <span>haben 80 %</span>
              </div>
              <div>
                <b>3</b>
                <span>knapp dran</span>
              </div>
              <div>
                <b>2</b>
                <span>noch offen</span>
              </div>
              <div>
                <b>11</b>
                <span>Fotos hochgeladen</span>
              </div>
            </div>
            <div className="o-mock o-wz-tabelle">
              <div className="o-wz-kopf">
                <b>HÜ 12 · Lineare Funktionen</b>
                <span>nötig: 6 von 7</span>
              </div>
              <div className="o-wz-zeile">
                <i className="o-av" style={{ background: "var(--sky)" }}>AM</i>
                <span>Anna M.</span>
                <div className="o-wz-punkte">
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                </div>
                <em className="o-ja">7/7</em>
              </div>
              <div className="o-wz-zeile">
                <i className="o-av" style={{ background: "var(--peach)" }}>JK</i>
                <span>Jonas K.</span>
                <div className="o-wz-punkte">
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i />
                </div>
                <em className="o-ja">6/7</em>
              </div>
              <div className="o-wz-zeile">
                <i className="o-av" style={{ background: "var(--lila)" }}>LS</i>
                <span>Lea S.</span>
                <div className="o-wz-punkte">
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i className="o-v" />
                  <i />
                  <i />
                  <i />
                </div>
                <em>4/7</em>
              </div>
            </div>
          </article>
          <article className="o-fk o-wz-plan">
            <span className="o-klabel">Schularbeitsplan</span>
            <h3>Foto vom Plan. Termine drin.</h3>
            <p>Die KI liest den Schularbeitsplan aus. Die Klasse bekommt Checkliste und Lernplan.</p>
            <div className="o-mock o-kal-hell">
              <div>
                <span className="o-dat">
                  14.
                  <br />
                  Jän
                </span>
                <b>1. SA Mathe</b>
                <em>7b</em>
              </div>
              <div>
                <span className="o-dat">
                  21.
                  <br />
                  Jän
                </span>
                <b>Test Englisch</b>
                <em>7b</em>
              </div>
              <div>
                <span className="o-dat">
                  03.
                  <br />
                  Feb
                </span>
                <b>SA Latein</b>
                <em>7c</em>
              </div>
            </div>
          </article>
          <article className="o-fk o-wz-erinner">
            <span className="o-klabel">Erinnerungen</span>
            <h3>7, 3 und 1 Tag vorher.</h3>
            <p>Per Mail, mit dem, was noch fehlt.</p>
            <div className="o-mock o-wz-mails">
              <div>
                <b>1. SA in 7 Tagen</b>
                <span>3 von 5 erledigt</span>
              </div>
              <div>
                <b>Abgabe morgen, 8:00</b>
                <span>HÜ 12 · 4 von 6</span>
              </div>
            </div>
          </article>
        </div>
        <ul className="o-wz-auch">
          <li>
            <Ok />
            Fragen und Wünsche der Klasse
          </li>
          <li>
            <Ok />
            Mitteilungen an den Kurs
          </li>
          <li>
            <Ok />
            Kalender-Abo
          </li>
          <li>
            <Ok />
            Aufgabenblatt als Teams-Aufgabe
          </li>
          <li>
            <Ok />
            Matura-Aufgaben einbauen
          </li>
          <li>
            <Ok />
            Beispielkurs zum Ausprobieren
          </li>
        </ul>
      </div>
    </section>
    <section className="o-abschnitt" id="schulseite" aria-labelledby="t-schulseite">
      <div className="o-innen o-ss-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            Schulseite
          </span>
          <h2 id="t-schulseite">
            {"Eure Schule. "}
            <span className="o-hl">Eure Farbe.</span>
          </h2>
          <p className="o-lead">
            Mit dem Schul-Plan bekommt eure Schule eine eigene Seite. Logo hochladen, Akzentfarbe wählen. Prepped passt den Kontrast für Hell und Dunkel selbst an. Schüler:innen finden euch über „Finde deine Schule“.
          </p>
          <div className="o-ss-farben" aria-hidden="true">
            <i style={{ background: "#1d4ed8" }} className="o-an" />
            <i style={{ background: "#b91c1c" }} />
            <i style={{ background: "#047857" }} />
            <i style={{ background: "#7c3aed" }} />
            <i style={{ background: "#c2410c" }} />
            <span>Akzentfarbe</span>
          </div>
        </div>
        <div className="o-ss-browser" aria-hidden="true">
          <div className="o-ss-leiste">
            <i />
            <i />
            <i />
            <span>prepped.at/schule/bg-musterstadt</span>
          </div>
          <div className="o-ss-inhalt">
            <div className="o-ss-kopf">
              <span className="o-ss-logo">BG</span>
              <div>
                <b>BG/BRG Musterstadt</b>
                <small>Gymnasium · Musterstadt</small>
              </div>
              <span className="o-ss-knopf">Beitreten</span>
            </div>
            <div className="o-ss-band" />
            <div className="o-ss-zeilen">
              <div>
                <span className="o-ss-tag">Mathe 7b</span>
                <b>Lineare Funktionen</b>
                <em>neu</em>
              </div>
              <div>
                <span className="o-ss-tag">Englisch 6a</span>
                <b>Past Perfect</b>
                <em>neu</em>
              </div>
              <div>
                <span className="o-ss-tag">Latein 5c</span>
                <b>Ablativus absolutus</b>
                <em />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="plaene" aria-labelledby="t-plaene">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Pläne für Schulen
            </span>
            <h2 id="t-plaene">
              {"Eine Schule oder "}
              <span className="o-hl">viele.</span>
            </h2>
          </div>
          <p className="o-lead">
            Der Preis hängt davon ab, wie viele Klassen mitmachen und wie viel der KI-Tutor genutzt wird. Schreibt uns, wir machen ein Angebot.
          </p>
        </div>
        {sp && (
          <div className="o-startphase o-farbig" data-startphase="">
            <span className="o-gross">Startphase</span>
            <p>Bis {sp.bis} ist Prepped gratis. Ihr könnt also in Ruhe ausprobieren, bevor ihr entscheidet. Es startet kein Abo.</p>
            <span className="o-stempel">
              Gilt bis
              <br />
              {sp.kurz}
            </span>
          </div>
        )}
        <div className="o-plaene">
          <article className="o-plan">
            <div className="o-plan-kopf">
              <h3>Schul-Plan</h3>
              <div className="o-preis">
                auf Anfrage
                <small>pro Schule</small>
              </div>
            </div>
            <p className="o-plan-fuer">Für eine Schule</p>
            <ul>
              <li>
                <Ok />
                Plus für alle bestätigten Schulmitglieder
              </li>
              <li>
                <Ok />
                Eigenes KI-Budget der Schule
              </li>
              <li>
                <Ok />
                Schulseite mit Logo und Farbe
              </li>
              <li>
                <Ok />
                Lehrkräfte laden Stoff hoch und geben frei
              </li>
              <li>
                <Ok />
                Abgaben, Prüfungen, Mitteilungen
              </li>
            </ul>
            <a className="o-knopf o-hell" href="#anfrage">Schul-Plan anfragen</a>
          </article>
          <article className="o-plan o-plus o-nacht">
            <div className="o-plan-kopf">
              <h3>Für Schulen & Träger</h3>
              <div className="o-preis">
                auf Anfrage
                <small>mehrere Schulen</small>
              </div>
            </div>
            <p className="o-plan-fuer">Für Bildungsdirektion, Schulverbund, Träger</p>
            <ul>
              <li>
                <Ok />
                Alles aus dem Schul-Plan, für jede Schule
              </li>
              <li>
                <Ok />
                Ein Vertrag mit AVV für alle
              </li>
              <li>
                <Ok />
                Eigene Ansprechperson
              </li>
            </ul>
            <a className="o-knopf" href="#anfrage">Gespräch vereinbaren</a>
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-faq" id="fragen" aria-labelledby="t-fragen">
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            Fragen von Schulen
          </span>
          <h2 id="t-fragen">
            {"Kurz "}
            <span className="o-hl">beantwortet.</span>
          </h2>
          <p className="o-lead">
            {"Mehr im "}
            <Link href="/faq#schulen">FAQ für Schulen</Link>
            .
          </p>
        </div>
        <div>
          <details open>
            <summary>Was kostet Prepped für eine Schule?</summary>
            <p>
              Das hängt davon ab, wie viele Klassen mitmachen und wie viel der KI-Tutor genutzt wird.
              {sp && ` In der Startphase bis ${sp.bis} ist alles gratis.`} Schreibt uns, dann machen wir ein Angebot.
            </p>
          </details>
          <details>
            <summary>Muss etwas installiert werden?</summary>
            <p>Nein. Prepped läuft im Browser. Wer will, legt es als App auf den Startbildschirm.</p>
          </details>
          <details>
            <summary>Was passiert mit den Daten?</summary>
            <p>
              {kiUsa
                ? "Daten in der EU, KI-Anfragen ohne Namen über Anthropic (USA, EU-US Data Privacy Framework bzw. Standardvertragsklauseln). "
                : "Daten in der EU, KI-Anfragen ohne Namen über Anthropic mit Verarbeitung in der EU. "}
              AVV für Schule und Träger, keine Werbung und keine fremden Tracker. Der KI-Tutor nur mit Einwilligung. Alle können ihre Daten herunterladen und das Konto löschen. Details in der{" "}
              <Link href="/datenschutz">Datenschutzerklärung</Link>.
            </p>
          </details>
          <details>
            <summary>Ersetzt Prepped den Unterricht?</summary>
            <p>Nein. Prepped ist zum Üben und Wiederholen. Noten gibt weiterhin die Lehrkraft.</p>
          </details>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="anfrage" aria-labelledby="t-anfrage">
      <div className="o-innen o-an-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            Anfrage
          </span>
          <h2 id="t-anfrage">
            {"Holt Prepped an "}
            <span className="o-hl">eure Schule.</span>
          </h2>
          <p className="o-lead">Die Anfrage landet direkt in unserem Postfach. Du bekommst sofort eine Bestätigung.</p>
          <ul className="o-an-liste">
            <li>
              <Ok />
              Antwort von einem Menschen
            </li>
            <li>
              <Ok />
              Gemeinsamer Termin, wenn ihr wollt
            </li>
            <li>
              <Ok />
              Testzugang für eure Lehrkräfte
            </li>
          </ul>
          <p className="o-an-login">
            {"Schon einen Zugang? "}
            <Link href="/login">Anmelden</Link>
          </p>
        </div>
        <AnfrageFormular />
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
