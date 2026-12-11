import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import M from "@/components/oeffentlich/Markiert";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil, PlusAbz } from "@/components/oeffentlich/Symbole";
import { oeffentlicheLage, UNTER14_TEXT } from "@/lib/oeffentlich";
import { schalterAn } from "@/lib/schalter";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Funktionen: Lernseiten, Lernkarten, KI-Tutor, Probetest · Prepped",
  beschreibung:
    "Alle Funktionen von Prepped: Stoff hochladen, Lernseiten und Lernkarten, KI-Tutor mit Tipps statt Lösungen, Übungen mit neuen Zahlen, Probetest mit Note, Matura-Training, Gruppen, Challenges, Checkliste und Prüfungskalender.",
  pfad: "/funktionen",
});

/** Funktionen (Etappe 6): alles, was Prepped kann, in fünf Bereichen. Textmarker (Idee 7) nur mit Schalter „wow_momente“. */
export default async function FunktionenSeite() {
  const { sp, unter14 } = await oeffentlicheLage();
  const wow = await schalterAn("wow_momente", null);
  return (
    <OeffentlicherRahmen seite="funktionen" familie="f1" aktiv="funktionen">
    <section className="o-held-f" aria-labelledby="titel">
      <div className="o-innen">
        <div className="o-oben">
          <div>
            <a className="o-etikett" href="#lernen">
              <span className="o-punkt" />
              5 Bereiche, ein Ziel
            </a>
            <h1 id="titel">
              <span className="o-zeile">Alles für die</span>
              <span className="o-zeile">
                <span className="o-mark">
                  Schularbeit.
                  <MarkHaken />
                </span>
              </span>
            </h1>
          </div>
          <div>
            <p className="o-unter">
              Vom Hochladen bis zum Probetest. Allein, mit Freund:innen oder mit deiner Klasse. Hier ist alles, was Prepped kann.
            </p>
            <p className="o-legende">
              <PlusAbz />
              <span>gehört zu Plus.{sp && ` In der Startphase bis ${sp.kurz} gratis.`}</span>
            </p>
          </div>
        </div>
        <ul className="o-wegweiser" aria-label="Funktionsgruppen">
          <li>
            <a href="#lernen">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z" />
                </svg>
              </span>
              <b>Lernen</b>
              <small>Hochladen, Lernseiten, Karten, Podcast</small>
            </a>
          </li>
          <li>
            <a href="#tutor">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-4 3v-3H6a2 2 0 0 1-2-2z" />
                </svg>
              </span>
              <b>KI-Tutor</b>
              <small>Tipps, Foto prüfen, mündlich</small>
            </a>
          </li>
          <li>
            <a href="#ueben">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <b>Üben & Prüfen</b>
              <small>Übungen, Probetest, Matura</small>
            </a>
          </li>
          <li>
            <a href="#gemeinsam">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="8" cy="8" r="3" />
                  <circle cx="16.5" cy="9" r="2.5" />
                  <path d="M2.5 19.5c.9-3.2 3-5 5.5-5s4.6 1.8 5.5 5M14 14.6c2.6-.6 5.6.7 6.8 4.9" />
                </svg>
              </span>
              <b>Gemeinsam</b>
              <small>Gruppen, Challenges, Pass</small>
            </a>
          </li>
          <li>
            <a href="#organisieren">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <rect x="4" y="5" width="16" height="15" rx="2" />
                  <path d="M4 10h16M9 3v4M15 3v4" />
                </svg>
              </span>
              <b>Organisieren</b>
              <small>Checkliste, Kalender, Schule</small>
            </a>
          </li>
        </ul>
      </div>
    </section>
    <section className="o-abschnitt" id="lernen" aria-labelledby="t-lernen">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">01</span>
          <div>
            <span className="o-kicker">
              <Ok />
              Lernen
            </span>
            <h2 id="t-lernen">
              {"Dein Stoff. "}
              <span className="o-hl">Endlich lernbar.</span>
            </h2>
          </div>
          <p className="o-lead">
            {"Aus Heft, Arbeitsblatt und Mitschrift wird etwas, mit dem du "}
            <M an={wow}>wirklich lernen kannst</M>.
          </p>
        </div>
        <div className="o-fx-raster">
          <article className="o-fx o-lime o-farbig">
            <h3>Stoff hochladen</h3>
            <p>
              Foto vom Heft, von der Tafel oder vom Arbeitsblatt. Oder eine Datei. Mehrere Dateien werden ein Lernstapel.
            </p>
            <div className="o-mock" aria-hidden="true">
              <div className="o-formate">
                <span>
                  <i style={{ background: "#cfe6ff" }} />
                  Foto
                </span>
                <span>
                  <i style={{ background: "#ffd9bf" }} />
                  PDF
                </span>
                <span>
                  <i style={{ background: "#e3dcff" }} />
                  Word
                </span>
                <span>
                  <i style={{ background: "#fff2a8" }} />
                  GoodNotes
                </span>
              </div>
              <div className="o-hoch-zeile">
                <span>IMG_2041.jpg</span>
                <span className="o-spur">
                  <i />
                </span>
                <span>fertig</span>
              </div>
            </div>
          </article>
          <article className="o-fx">
            <h3>Lernseiten</h3>
            <p>Kurz erklärt, in deinen Worten. Formeln sauber gesetzt, das Wichtigste zuerst.</p>
            <div className="o-mock o-mini-seite" aria-hidden="true">
              <b>Quadratische Gleichungen</b>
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
              <i />
              <i style={{ width: "70%" }} />
            </div>
          </article>
          <article className="o-fx o-sky o-farbig">
            <h3>Lernkarten</h3>
            <p>Wischen, wiederholen, merken. Was du noch nicht kannst, kommt öfter.</p>
            <div className="o-mock o-stapel" aria-hidden="true">
              <div>Ablativus absolutus?</div>
              <div>Mitose: 4 Phasen?</div>
              <div>{"Was sagt D < 0?"}</div>
            </div>
          </article>
          <article className="o-fx o-peach o-farbig">
            <div className="o-fx-kopf">
              <h3>Podcast und Hörfassung</h3>
              <PlusAbz />
            </div>
            <p>Hör dir deinen Stoff an. Im Bus, beim Laufen oder kurz vor der Schularbeit.</p>
            <div className="o-mock" aria-hidden="true">
              <div className="o-player">
                <span className="o-pl-k">
                  <svg viewBox="0 0 24 24">
                    <path d="M7 4.5v15l12.5-7.5z" fill="#c6f432" />
                  </svg>
                </span>
                <div className="o-welle">
                  <i style={{ height: "40%" }} />
                  <i style={{ height: "70%" }} />
                  <i style={{ height: "55%" }} />
                  <i style={{ height: "90%" }} />
                  <i style={{ height: "60%" }} />
                  <i style={{ height: "35%" }} />
                  <i style={{ height: "80%" }} />
                  <i style={{ height: "50%" }} />
                  <i style={{ height: "95%" }} />
                  <i style={{ height: "65%" }} />
                  <i className="o-n" style={{ height: "45%" }} />
                  <i className="o-n" style={{ height: "75%" }} />
                  <i className="o-n" style={{ height: "30%" }} />
                  <i className="o-n" style={{ height: "85%" }} />
                  <i className="o-n" style={{ height: "55%" }} />
                  <i className="o-n" style={{ height: "40%" }} />
                  <i className="o-n" style={{ height: "70%" }} />
                  <i className="o-n" style={{ height: "50%" }} />
                </div>
                <small>Bio · Mitose</small>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="tutor" aria-labelledby="t-tutor-f">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">02</span>
          <div>
            <span className="o-kicker">
              <Ok />
              KI-Tutor
            </span>
            <h2 id="t-tutor-f">
              {"Hilft dir drauf. "}
              <span className="o-hl">Nicht drüber.</span>
            </h2>
          </div>
          <p className="o-lead">
            {"Der Tutor kennt deinen Stoff. Er gibt dir Tipps, bis du "}
            <M an={wow}>selbst draufkommst</M>.
          </p>
        </div>
        <div className="o-tutor-f">
          <div>
            <div className="o-chat" role="img" aria-label="Beispielgespräch: Der KI-Tutor gibt einen Tipp statt der Lösung.">
              <div className="o-chat-kopf">
                <span className="o-ava">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
                  </svg>
                </span>
                <div>
                  <b>Tutor · Latein</b>
                  <small>kennt: Lektion 12 bis 14</small>
                </div>
                <span className="o-chip2">Tipp-Modus</span>
              </div>
              <div className="o-blase o-ich">
                Stimmt meine Übersetzung? „Nachdem die Stadt erobert worden war, flohen die Bürger.“
              </div>
              <div className="o-blase o-ki">
                <span className="o-tipp">TIPP</span>
                <br />
                Fast perfekt. Schau dir „urbe capta“ nochmal an. Welche Form ist das, und wie übersetzt du sie am elegantesten?
              </div>
              <div className="o-blase o-ich">Ablativus absolutus!</div>
              <div className="o-chat-chips" aria-hidden="true">
                <span>Frag mich ab</span>
                <span>Erklär&apos;s einfacher</span>
                <span>Noch ein Tipp</span>
              </div>
            </div>
            <div className="o-limit" aria-label="Tutor-Fragen pro Tag: Gratis 10, Plus 50">
              <div className="o-limit-z">
                <span>Gratis</span>
                <span className="o-spur">
                  <i style={{ width: "20%" }} />
                </span>
                <b>10/Tag</b>
              </div>
              <div className="o-limit-z">
                <span>Plus</span>
                <span className="o-spur">
                  <i style={{ width: "100%" }} />
                </span>
                <b>50/Tag</b>
              </div>
            </div>
          </div>
          <div className="o-fd-raster">
            <article className="o-fd o-s3 o-hervor">
              <h3>Kennt deinen Stoff</h3>
              <p>
                Er antwortet mit dem, was in deinem Heft steht. Nicht mit irgendwas aus dem Internet.
              </p>
            </article>
            <article className="o-fd o-s3">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" />
                </svg>
              </span>
              <h3>Tipps statt Lösungen</h3>
              <p>Schritt für Schritt, bis du es selbst hast.</p>
            </article>
            <article className="o-fd o-s3">
              <div className="o-fx-kopf">
                <span className="o-ic">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
                <PlusAbz />
              </div>
              <h3>Foto prüfen</h3>
              <p>Fotografier deine Rechnung. Der Tutor zeigt dir, wo der Fehler steckt.</p>
            </article>
            <article className="o-fd o-s3">
              <div className="o-fx-kopf">
                <span className="o-ic">
                  <svg viewBox="0 0 24 24">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
                  </svg>
                </span>
                <PlusAbz />
              </div>
              <h3>Mündlich abfragen</h3>
              <p>Sprich mit dem Tutor und lass dich mündlich prüfen. Ideal für Vokabeln.</p>
            </article>
            <article className="o-fd o-s3">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 10h.01M15 10h.01M8.5 14.5c1.8 2 5.2 2 7 0" />
                </svg>
              </span>
              <h3>„Erklär&apos;s mir wie einer 10-Jährigen“</h3>
              <p>Wenn&apos;s kompliziert wird: einfacher, mit Beispiel.</p>
            </article>
            <article className="o-fd o-s3">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M5 5h9M9.5 3v2M7 5c0 4 3 7 6 8M12 5c-.5 3.5-3 7-7 9M13 21l4-9 4 9M14.5 18h5" />
                </svg>
              </span>
              <h3>Latein-Übersetzung prüfen</h3>
              <p>Schick deine Übersetzung, der Tutor gibt dir Hinweise.</p>
            </article>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="ueben" aria-labelledby="t-ueben">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">03</span>
          <div>
            <span className="o-kicker">
              <Ok />
              Üben & Prüfen
            </span>
            <h2 id="t-ueben">
              {"Üben, bis es "}
              <span className="o-hl">sitzt.</span>
            </h2>
          </div>
          <p className="o-lead">
            Jedes Mal neue Zahlen. Und am Ende ein Test, der sich anfühlt wie die echte Schularbeit.
          </p>
        </div>
        <div className="o-fx-raster">
          <article className="o-fx o-s4">
            <h3>Übungen mit neuen Zahlen</h3>
            <p>
              Rechne dieselbe Aufgabe so oft du willst, immer mit anderen Zahlen. Mit Lösungsweg zum Nachschauen.
            </p>
            <div className="o-mock o-ueb" aria-hidden="true">
              <div className="o-frage">Löse: 2x² − 8x + 6 = 0</div>
              <div className="o-zahlen">
                <span>a = 2</span>
                <span>b = −8</span>
                <span>c = 6</span>
                <span className="o-neu">↻ neue Zahlen</span>
              </div>
              <div className="o-weg">Lösungsweg: D = 64 − 48 = 16, also zwei Lösungen …</div>
            </div>
          </article>
          <article className="o-fx o-s2 o-lime o-farbig">
            <div className="o-fx-kopf">
              <h3>Probetest mit Note</h3>
              <PlusAbz />
            </div>
            <p>Wie die Schularbeit. Mit Punkten und Note von 1 bis 5.</p>
            <div className="o-mock o-probe" aria-hidden="true">
              <div className="o-ring">
                <svg viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15" style={{ stroke: "rgba(0,0,0,.15)" }} />
                  <circle cx="18" cy="18" r="15" style={{ stroke: "#111" }} strokeDasharray="80 95" strokeLinecap="round" />
                </svg>
                <b>2</b>
              </div>
              <div>
                <strong>Gut!</strong>
                <small>38 von 48 Punkten</small>
              </div>
            </div>
          </article>
          <article className="o-fx o-s2">
            <div className="o-fx-kopf">
              <h3>Eigene Übungen mit KI</h3>
              <PlusAbz />
            </div>
            <p>Sag, was du brauchst. Die KI baut Übungen, Karten oder eine Zusammenfassung.</p>
            <div className="o-mock o-prompt" aria-hidden="true">
              <div className="o-eingabe">
                <span>10 Übungen zu Vieta</span>
                <b>Los</b>
              </div>
              <div className="o-vor">
                <span>Zusammenfassung</span>
                <span>Lernkarten</span>
              </div>
            </div>
          </article>
          <article className="o-fx o-s4 o-lila o-farbig">
            <div className="o-fx-kopf">
              <h3>Matura-Training</h3>
              <PlusAbz />
            </div>
            <p>Übe mit Aufgaben im Format der Matura. Schritt für Schritt bis zum großen Tag.</p>
            <div className="o-mock o-matura" aria-hidden="true">
              <div>
                {"Mathe · Teil 1: Grundkompetenzen "}
                <em>Matura-Format</em>
              </div>
              <div>
                {"Mathe · Teil 2: Vernetzung "}
                <em>Matura-Format</em>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="gemeinsam" aria-labelledby="t-gem" style={{ marginTop: "120px" }}>
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">04</span>
          <div>
            <span className="o-kicker">
              <Ok />
              Gemeinsam
            </span>
            <h2 id="t-gem">
              {"Zusammen lernt's sich "}
              <span className="o-hl">leichter.</span>
            </h2>
          </div>
          <p className="o-lead">Mit Freund:innen oder der ganzen Klasse. Ohne Druck, ohne öffentliche Ranglisten.</p>
        </div>
        <div className="o-fd-raster">
          <article className="o-fd">
            <h3>Gruppen</h3>
            <p>Für Freund:innen, Kurs oder Klasse. Einladen per Link.</p>
            <div className="o-mock o-einladung" aria-hidden="true">
              <span>prepped.at/g/mathe-crew-6b</span>
              <b>Kopieren</b>
            </div>
          </article>
          <article className="o-fd">
            <h3>Stoff teilen</h3>
            <p>Einer lädt hoch, alle lernen damit.</p>
            <div className="o-mock o-geteilt" aria-hidden="true">
              <div>
                <span className="o-av" style={{ background: "#cfe6ff" }}>JK</span>
                <span>Mitose, Kapitel 3</span>
                <small>Bio</small>
              </div>
              <div>
                <span className="o-av" style={{ background: "#ffd9bf" }}>AS</span>
                <span>Past Perfect</span>
                <small>Englisch</small>
              </div>
            </div>
          </article>
          <article className="o-fd">
            <h3>Challenges</h3>
            <p>Wer übt am meisten? Die Rangliste sehen nur die, die mitmachen.</p>
            <div className="o-mock o-mini-podium" aria-hidden="true">
              <div className="o-p2">
                <span className="o-av" style={{ background: "#7cc4ff" }}>JK</span>
                <div className="o-st">2</div>
              </div>
              <div className="o-p1">
                <span className="o-av" style={{ background: "#c6f432" }}>DU</span>
                <div className="o-st">1</div>
              </div>
              <div className="o-p3">
                <span className="o-av" style={{ background: "#c9a7ff" }}>LM</span>
                <div className="o-st">3</div>
              </div>
            </div>
          </article>
          <article className="o-fd o-s3 o-hervor">
            <h3>Gruppen-Pass</h3>
            <p>Hat eure Lerngruppe 10 Mitglieder mit bestätigter E-Mail, bekommen alle Plus.</p>
            <div className="o-mock o-pass-mini" aria-hidden="true">
              <div>
                <span>Bestätigt</span>
                <span>8 / 10</span>
              </div>
              <div className="o-spur">
                <i />
              </div>
            </div>
            <Link className="o-pfeil-link" href="/preise#gruppen-pass" style={{ font: "700 15px var(--display)", color: "#111" }}>Mehr zum Gruppen-Pass →</Link>
          </article>
          <article className="o-fd o-s3">
            <h3>Lehrkraft gibt Stoff frei</h3>
            <p>Ist eure Schule auf Prepped, kann deine Lehrkraft Stoff für die Klasse freigeben.</p>
            <div className="o-mock o-geteilt" aria-hidden="true">
              <div>
                <span className="o-av" style={{ background: "#e3dcff" }}>MH</span>
                <span>Mag. Huber · Kapitel 5</span>
                <span className="o-chip-l">neu</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="organisieren" aria-labelledby="t-org">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">05</span>
          <div>
            <span className="o-kicker">
              <Ok />
              Organisieren
            </span>
            <h2 id="t-org">
              {"Nie wieder "}
              <span className="o-hl">„Was kommt dran?“</span>
            </h2>
          </div>
          <p className="o-lead">Termine, Checklisten und deine Schule. Alles an einem Ort.</p>
        </div>
        <div className="o-fx-raster">
          <article className="o-fx">
            <h3>Checkliste vor jeder Schularbeit</h3>
            <p>Was drankommt, auf einen Blick. Abhaken, Balken wächst, Kopf wird frei.</p>
            <div className="o-mock o-cl" aria-hidden="true">
              <div className="o-cl-kopf">
                {"SA Mathe · Fr "}
                <span>4 / 6</span>
              </div>
              <div className="o-balken">
                <i style={{ width: "67%" }} />
              </div>
              <ul>
                <li className="o-erledigt">
                  <Ok />
                  <span>Lösungsformel anwenden</span>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>Diskriminante deuten</span>
                </li>
                <li>
                  <Ok leer />
                  <span>Textaufgaben (Kap. 5)</span>
                </li>
              </ul>
            </div>
          </article>
          <article className="o-fx o-sky o-farbig">
            <h3>Prüfungskalender</h3>
            <p>Alle Tests und Schularbeiten deiner Gruppe. Damit nichts überraschend kommt.</p>
            <div className="o-mock o-kal" aria-hidden="true" style={{ "--karte2": "#fff", "--linie": "rgba(0,0,0,.14)", "--muted": "#3b3b36" } as React.CSSProperties}>
              <div>
                <span className="o-dat" style={{ color: "#111" }}>MO 10</span>
                <span>Englisch Test</span>
                <span className="o-t">in 2 Tagen</span>
              </div>
              <div>
                <span className="o-dat" style={{ color: "#111" }}>FR 14</span>
                <span>Schularbeit Mathe</span>
                <span className="o-t">in 6 Tagen</span>
              </div>
              <div>
                <span className="o-dat" style={{ color: "#111" }}>DI 25</span>
                <span>Bio Test</span>
                <span className="o-t">in 17 Tagen</span>
              </div>
            </div>
          </article>
          <article className="o-fx o-peach o-farbig">
            <h3>Finde deine Schule</h3>
            <p>
              Schau, ob deine Schule auf Prepped ist. Dort findest du freigegebenen Stoff deiner Lehrkräfte.
            </p>
            <div className="o-mock o-such-mock" aria-hidden="true">
              <div className="o-schulsuche">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input tabIndex={-1} defaultValue="BRG Musterstadt" readOnly />
                <button type="button" tabIndex={-1}>Suchen</button>
              </div>
              <div className="o-treffer">
                <span className="o-av" style={{ background: "var(--lime)" }}>BRG</span>
                <div>
                  <b>BRG Musterstadt</b>
                  <small>Schulseite · Stoff freigegeben</small>
                </div>
              </div>
            </div>
          </article>
          <article className="o-fx o-lime o-farbig">
            <h3>Überall dabei</h3>
            <p>Läuft im Browser. Als App installierbar.</p>
            <div className="o-mock o-geraete" aria-hidden="true">
              <span className="o-geraet o-h">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="o-geraet o-t">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="o-geraet o-l">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="o-install">＋ Zum Startbildschirm</span>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" aria-labelledby="t-ehrlich">
      <div className="o-innen">
        <span className="o-kicker">
          <Ok />
          Ehrlich gesagt
        </span>
        <h2 id="t-ehrlich" className="o-h2-breit">
          {"Was Prepped "}
          <span className="o-hl">nicht</span>
          {" macht."}
        </h2>
        <div className="o-ehrlich">
          <div>
            <span className="o-x" aria-hidden="true">✕</span>
            <b>Keine fertigen Hausübungen</b>
            <span>Der Tutor hilft dir beim Verstehen, nicht beim Abschreiben.</span>
          </div>
          <div>
            <span className="o-x" aria-hidden="true">✕</span>
            <b>Keine öffentlichen Ranglisten</b>
            <span>Challenges sieht nur, wer mitmacht.</span>
          </div>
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
        {sp && (
          <p className="o-lead" data-startphase="">
            Alles davon kannst du bis {sp.bis} gratis ausprobieren. Auch Plus. Es startet kein Abo.
            {unter14 && <small className="o-u14">{UNTER14_TEXT}</small>}
          </p>
        )}
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {"Kostenlos starten "}
            <Pfeil />
          </Link>
          <Link className="o-knopf o-geist" href="/so-funktionierts">So funktioniert&apos;s</Link>
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
