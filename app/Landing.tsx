import Link from "next/link";
import "./landing.css";
import AnfrageFormular from "./AnfrageFormular";
import TutorVorfuehrung from "./TutorVorfuehrung";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Logo from "@/components/Logo";
import { kiAnbieterLesen } from "@/lib/rechtliches";

/**
 * Öffentliche Startseite (ohne Login). Eingeloggte sehen stattdessen den großen Tutor (app/page.tsx).
 * Animationen: reines CSS (app/landing.css), beim Scrollen über animation-timeline – ohne JavaScript.
 */

const SCHUELER = [
  { titel: "Checkliste", text: "Was drankommt. Was fehlt. Abhaken.", bild: "liste" },
  { titel: "Lernseiten", text: "Der Stoff eurer Klasse – kurz erklärt.", bild: "seite" },
  { titel: "Lernkarten", text: "Was sitzt, kommt seltener.", bild: "karte" },
  { titel: "Übungen", text: "Jedes Mal neue Zahlen. Mit Lösungsweg.", bild: "uebung" },
  { titel: "Probetest", text: "Wie die Schularbeit. Mit Note.", bild: "test" },
  { titel: "KI-Tutor", text: "Hilft mit Tipps, nicht mit Lösungen.", bild: "tutor" },
] as const;

const LEHRKRAEFTE = [
  { nr: "1", titel: "Hochladen", text: "Foto, PDF, Word oder GoodNotes." },
  { nr: "2", titel: "KI baut", text: "Lernseite, Karten und Quiz. Du prüfst." },
  { nr: "3", titel: "Freigeben", text: "Für deine Kurse. Fertig." },
];

const AUCH = ["Abgaben mit 80-%-Regel", "Schularbeitsplan einlesen", "Erinnerungen per Mail", "Fragen und Wünsche der Klasse", "Mitteilungen an den Kurs", "Kalender-Abo"];

const TUTOR_AUCH = [
  { titel: "Kennt eure Videos", text: "Springt zur richtigen Minute im Unterrichtsvideo." },
  { titel: "Prüft Übersetzungen", text: "Latein Satz für Satz, mit Hinweis auf den Fehler." },
  { titel: "Erklärt Fehler im Probetest", text: "Ein Klick auf „Erklär mir den Fehler“." },
  { titel: "Sucht im Internet, wenn du willst", text: "Nur nach deinem OK, mit Quellen darunter." },
  { titel: "Merkt Fragen für die Stunde", text: "„Für den Lehrer merken“ landet bei der Lehrkraft." },
  { titel: "Hilft auch bei Prepped selbst", text: "„Wo finde ich …?“ mit Link zur Seite." },
];

/**
 * Antwort „Was passiert mit den Daten?“ – hängt davon ab, wo der KI-Tutor läuft (Admin → Rechtliches → KI-Region,
 * lib/rechtliches.ts kiAnbieterLesen). Ohne EU-Anbieter verarbeitet Anthropic die Tutor-Fragen auch außerhalb der EU.
 */
function datenAntwort(kiInEu: boolean) {
  return kiInEu
    ? "Keine Werbung, keine fremden Tracker. Die App läuft auf Servern in der EU, auch die Fragen an den KI-Tutor werden in der EU verarbeitet – Details in der Datenschutzerklärung. Alle können ihre Daten herunterladen und das Konto löschen."
    : "Keine Werbung, keine fremden Tracker. Die App läuft auf Servern in der EU. Fragen an den KI-Tutor werden von Anthropic verarbeitet, auch außerhalb der EU – Details in der Datenschutzerklärung. Alle können ihre Daten herunterladen und das Konto löschen.";
}

/** Die Fragen unten auf der Startseite – auch für die Suchmaschinen (FAQPage in app/StrukturDaten.tsx) */
export async function fragenLesen() {
  const ki = await kiAnbieterLesen();
  return [
    { f: "Was kostet Prepped?", a: "Hängt davon ab, wie viele Klassen mitmachen und wie viel der KI-Tutor genutzt wird. Schreibt uns, dann machen wir ein Angebot." },
    { f: "Braucht man eine App?", a: "Nein. Prepped läuft im Browser – am Handy, Tablet und Laptop. Wer will, legt es als App auf den Startbildschirm." },
    { f: "Was passiert mit den Daten?", a: datenAntwort(!ki.usa) },
    { f: "Ersetzt Prepped den Unterricht?", a: "Nein. Prepped ist zum Üben und Wiederholen. Noten gibt weiterhin die Lehrkraft." },
  ];
}

function Mini({ art }: { art: (typeof SCHUELER)[number]["bild"] }) {
  switch (art) {
    case "liste":
      return (
        <ul className="lp-mini-liste" aria-hidden>
          <li className="an">Vokabeln</li>
          <li className="an">Übersetzen</li>
          <li>Probetest</li>
        </ul>
      );
    case "seite":
      return (
        <div className="lp-mini-seite" aria-hidden>
          <i />
          <i />
          <b>y = k·x + d</b>
          <i />
        </div>
      );
    case "karte":
      return (
        <div className="lp-mini-karte" aria-hidden>
          <div>
            <span>amicus</span>
            <span>der Freund</span>
          </div>
        </div>
      );
    case "uebung":
      return (
        <div className="lp-mini-uebung" aria-hidden>
          <span>3x + 5 = 20</span>
          <b>x = 5 ✓</b>
        </div>
      );
    case "test":
      return (
        <div className="lp-mini-test" aria-hidden>
          <svg viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15" />
            <circle cx="18" cy="18" r="15" className="wert" />
          </svg>
          <b>2</b>
        </div>
      );
    case "tutor":
      return (
        <div className="lp-mini-tutor" aria-hidden>
          <span className="frage">Wie geht das?</span>
          <span className="antwort">
            <i />
            <i />
            <i />
          </span>
        </div>
      );
  }
}

export default async function Landing() {
  const fragen = await fragenLesen();
  return (
    <div className="lp">
      <header className="lp-kopf">
        <div className="lp-innen lp-kopf-innen">
          <Link href="/" className="logo" aria-label="Prepped Startseite">
            <Logo hoehe={30} />
          </Link>
          <nav className="lp-nav" aria-label="Abschnitte">
            <a href="#tutor">KI-Tutor</a>
            <a href="#funktionen">Funktionen</a>
            <a href="#lehrkraefte">Lehrkräfte</a>
            <a href="#datenschutz">Datenschutz</a>
            <Link href="/demo">Demo</Link>
          </nav>
          <FarbmodusWahl />
          <Link href="/login" className="knopf geist klein">
            Anmelden
          </Link>
          <a href="#anfrage" className="knopf klein lp-nur-breit">
            Anfragen
          </a>
        </div>
      </header>

      <main>
        <section className="lp-innen lp-held">
          <div className="lp-held-text">
            <span className="tag lp-auf">Lernplattform für Schulen</span>
            <h1 className="lp-titel">
              <span className="lp-auf lp-v1">Prepped.</span>
              <span className="lp-auf lp-v2">
                <span className="lp-markiert">Be prepared.</span>
              </span>
            </h1>
            <p className="lp-unter lp-auf lp-v3">Der Stoff eurer Klasse, fertig zum Lernen. Mit einem KI-Tutor, der ihn kennt.</p>
            <div className="reihe lp-auf lp-v4">
              <Link href="/demo" className="knopf lp-knopf">
                Demo ausprobieren →
              </Link>
              <a href="#tutor" className="knopf geist lp-knopf">
                Was kann der Tutor?
              </a>
            </div>
            <ul className="lp-fakten lp-auf lp-v5">
              <li>Ohne App</li>
              <li>Ohne Werbung</li>
            </ul>
          </div>

          <div className="lp-buehne" aria-label="Beispiel: Checkliste vor einer Schularbeit">
            <div className="lp-handy">
              <div className="lp-handy-kopf">
                <div>
                  <b>1. Schularbeit Latein</b>
                  <span>in 3 Tagen</span>
                </div>
                <span className="lp-zahl" />
              </div>
              <div className="lp-balken" aria-hidden>
                <i />
              </div>
              <ul className="lp-check">
                <li>Vokabeln: Christen-Texte</li>
                <li>Übersetzen: Tacitus</li>
                <li>Arbeitsblätter</li>
                <li>Antwort Trajans</li>
                <li>Probetest</li>
              </ul>
            </div>
            <div className="lp-schwebe lp-s1" aria-hidden>
              <span className="leise klein">Lernkarte</span>
              <b>amicus → der Freund</b>
            </div>
            <div className="lp-schwebe lp-s2" aria-hidden>
              <span className="leise klein">Tutor</span>
              <b>Tipp: Wer schreibt an wen?</b>
            </div>
          </div>
        </section>

        <section id="tutor" className="lp-tutor">
          <div className="lp-innen lp-abschnitt">
            <div className="lp-abschnitt-kopf lp-tutor-kopf lp-zeigen">
              <span className="tag">Das Herzstück</span>
              <h2>
                Ein Tutor, der <span className="lp-markiert">euren Stoff</span> kennt.
              </h2>
              <p className="lp-tutor-unter">
                Er hat die Lernseiten, Mitschriften und Unterrichtsvideos eurer Klasse gelesen. Er hilft mit Tipps statt fertigen Lösungen, bis es klick macht.
              </p>
            </div>
            <TutorVorfuehrung />
            <ul className="lp-tutor-auch">
              {TUTOR_AUCH.map((a) => (
                <li key={a.titel} className="lp-zeigen">
                  <b>{a.titel}</b>
                  <span>{a.text}</span>
                </li>
              ))}
            </ul>
            <div className="lp-tutor-schluss lp-zeigen">
              <ul className="lp-tutor-vertrauen">
                <li>Sagt dazu, wenn etwas nicht aus eurem Stoff kommt</li>
                <li>Fotos werden nicht gespeichert</li>
                <li>Nur mit Einwilligung</li>
              </ul>
              <Link href="/demo" className="knopf lp-knopf lp-tutor-cta">
                Demo ausprobieren →
              </Link>
            </div>
          </div>
        </section>

        <section id="funktionen" className="lp-innen lp-abschnitt">
          <div className="lp-abschnitt-kopf lp-zeigen">
            <span className="tag">Für Schülerinnen und Schüler</span>
            <h2>Lernen statt suchen.</h2>
          </div>
          <div className="lp-bento">
            {SCHUELER.map((f) => (
              <article key={f.titel} className="lp-karte lp-zeigen">
                <Mini art={f.bild} />
                <h3>{f.titel}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="lehrkraefte" className="lp-band">
          <div className="lp-innen lp-abschnitt">
            <div className="lp-abschnitt-kopf lp-zeigen">
              <span className="tag">Für Lehrkräfte</span>
              <h2>Stoff rein. Lernseite raus.</h2>
            </div>
            <ol className="lp-schritte">
              {LEHRKRAEFTE.map((s) => (
                <li key={s.nr} className="lp-zeigen">
                  <span className="lp-nr" aria-hidden>
                    {s.nr}
                  </span>
                  <h3>{s.titel}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <ul className="lp-chips lp-zeigen">
              {AUCH.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-innen lp-abschnitt lp-erinnern">
          <div className="lp-zeigen">
            <span className="tag">Erinnerungen</span>
            <h2>Erinnert, bevor es knapp wird.</h2>
            <p className="leise">7, 3 und 1 Tag vor der Prüfung – mit dem, was noch fehlt.</p>
          </div>
          <div className="lp-mails" aria-hidden>
            <div className="lp-mail lp-zeigen">
              <b>1. Schularbeit in 7 Tagen</b>
              <span>Lineare Funktionen · 3 von 5 erledigt</span>
            </div>
            <div className="lp-mail lp-zeigen">
              <b>Test Funktionen in 3 Tagen</b>
              <span>Noch offen: Probetest</span>
            </div>
            <div className="lp-mail lp-zeigen">
              <b>Abgabe morgen, 8:00</b>
              <span>HÜ 12 · 4 von 6 Beispielen</span>
            </div>
          </div>
        </section>

        <section id="datenschutz" className="lp-band">
          <div className="lp-innen lp-abschnitt lp-zwei">
            <div className="lp-abschnitt-kopf lp-zeigen">
              <span className="tag">Datenschutz</span>
              <h2>Gebaut für Schulen in Österreich.</h2>
              <p className="leise">
                Details in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
              </p>
            </div>
            <ul className="lp-haken lp-zeigen">
              <li>Keine Werbung, keine fremden Tracker</li>
              <li>Lernfortschritt bleibt am Gerät</li>
              <li>KI-Tutor nur mit Einwilligung</li>
              <li>Daten herunterladen, Konto löschen – ein Klick</li>
            </ul>
          </div>
        </section>

        <section className="lp-innen lp-abschnitt lp-zwei" id="fragen">
          <div className="lp-abschnitt-kopf lp-zeigen">
            <span className="tag">Fragen</span>
            <h2>Kurz beantwortet.</h2>
          </div>
          <div className="lp-fragen lp-zeigen">
            {fragen.map((q) => (
              <details key={q.f}>
                <summary>{q.f}</summary>
                <p>{q.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="anfrage" className="lp-anfrage">
          <div className="lp-innen lp-abschnitt lp-zwei">
            <div className="lp-abschnitt-kopf lp-zeigen">
              <span className="tag">Anfrage</span>
              <h2>Holt Prepped an eure Schule.</h2>
              <p>Die Anfrage landet direkt in unserem Postfach. Du bekommst sofort eine Bestätigung.</p>
              <p className="klein lp-leise-hell">
                Schon einen Zugang? <Link href="/login">Anmelden</Link>
              </p>
            </div>
            <AnfrageFormular />
          </div>
        </section>

        <section className="lp-innen lp-schluss lp-zeigen">
          <h2>
            Be <span className="lp-markiert">prepared.</span>
          </h2>
          <div className="reihe" style={{ justifyContent: "center" }}>
            <Link href="/demo/rundgang" className="knopf lp-knopf">
              <span aria-hidden>▶</span> Zeig mir, wie es geht
            </Link>
            <Link href="/demo" className="knopf geist lp-knopf">
              Selbst ausprobieren
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
