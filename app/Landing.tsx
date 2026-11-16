import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import AnfrageFormular from "./AnfrageFormular";
import Logo from "@/components/Logo";

/**
 * Öffentliche Startseite (ohne Login): was Prepped ist, für wen, Datenschutz, Fragen und das Anfrage-Formular.
 * Eingeloggte Personen sehen stattdessen ihre Checkliste (app/page.tsx).
 */
const FUNKTIONEN = [
  {
    titel: "Checkliste zur nächsten Prüfung",
    text: "Schularbeit oder Test eintragen, Themen auswählen: Jede Schülerin und jeder Schüler sieht, was noch fehlt, und hakt ab.",
  },
  {
    titel: "Lernseiten zum Stoff",
    text: "Der komplette Stoff, einfach erklärt, mit Skizzen und Formelsammlung. Genau das, was in eurer Klasse durchgenommen wurde.",
  },
  {
    titel: "Lernkarten mit Wiederholung",
    text: "Karteikasten wie auf Papier: Was sitzt, kommt seltener, was wackelt, öfter. Funktioniert auch für Vokabeln.",
  },
  {
    titel: "Übungen mit Lösungsweg",
    text: "Zufallsaufgaben, die jedes Mal anders sind, mit Tipp und Schritt-für-Schritt-Lösung, auch Terme und Formeln.",
  },
  {
    titel: "Probetest wie die Schularbeit",
    text: "Mit Zeitlimit, Punkten und ungefährer Note. Danach alle Lösungen und auf Knopfdruck „Erklär mir den Fehler“.",
  },
  {
    titel: "KI-Tutor, der nur euren Stoff kennt",
    text: "Gibt erst Tipps statt Lösungen, liest Fotos vom Heft und prüft Übersetzungen Satz für Satz. Nur mit Einwilligung, mit Tageslimit.",
  },
];

const SCHRITTE = [
  { titel: "Anfragen", text: "Schule, Klassen und Fächer nennen. Wir melden uns und klären gemeinsam, was ihr braucht." },
  { titel: "Einrichten", text: "Wir legen die Klassen an. Schülerinnen und Schüler registrieren sich mit einem Klassen-Code, ohne E-Mail." },
  { titel: "Lernen", text: "Stoff und Prüfungstermine kommen hinein, die Checkliste füllt sich, und alle lernen auf dieselbe Prüfung hin." },
];

const BALD = [
  "Lehrkräfte laden ihren Stoff hoch (Foto, PDF, Word) und die KI schlägt Lernseiten vor, die sie im Baukasten anpassen",
  "Abgaben: erledigte Beispiele abhaken, Fristen, 80-%-Regel und eine Übersicht für die Lehrkraft",
  "Anmeldung über das Bildungsportal und Übernahme von Klassen und Terminen aus WebUntis",
];

const FRAGEN = [
  {
    f: "Was kostet Prepped?",
    a: "Das hängt davon ab, wie viele Klassen mitmachen und wie viel der KI-Tutor genutzt wird. Schreib uns über das Formular, dann besprechen wir das passend zu eurer Schule.",
  },
  {
    f: "Brauchen wir dafür Microsoft, Google oder eine App?",
    a: "Nein. Prepped läuft im Browser, am Handy wie am Laptop. Schülerinnen und Schüler brauchen nur einen Benutzernamen und ein Passwort, keine E-Mail-Adresse.",
  },
  {
    f: "Ab welchem Alter geht das?",
    a: "Die Lernseiten für alle Schulstufen. Den KI-Tutor nutzt man ab 14 Jahren selbst, jüngere nur mit Einverständnis der Eltern. Vor der ersten Frage wird immer nachgefragt.",
  },
  {
    f: "Was passiert mit den Daten?",
    a: "Server in der EU, keine Werbung, kein Tracking. Lernfortschritt bleibt im Browser. Tutor-Gespräche sieht nur die Person selbst, und sie werden automatisch gelöscht. Jede und jeder kann die eigenen Daten herunterladen und das Konto löschen.",
  },
  {
    f: "Ersetzt Prepped den Unterricht oder bewertet es Leistungen?",
    a: "Nein. Prepped ist zum Üben und Wiederholen. Noten vergibt die Lehrkraft. Die KI bewertet niemanden und kann sich auch irren.",
  },
];

export default function Landing() {
  return (
    <div className="lp">
      <header className="lp-kopf">
        <div className="lp-innen lp-kopf-innen">
          <Link href="/" className="logo" aria-label="Prepped Startseite">
            <Logo groesse={30} />
          </Link>
          <nav className="lp-nav" aria-label="Abschnitte">
            <a href="#funktionen">Funktionen</a>
            <a href="#schulen">Für Schulen</a>
            <a href="#datenschutz">Datenschutz</a>
            <a href="#fragen">Fragen</a>
          </nav>
          <FarbmodusWahl />
          <Link href="/login" className="knopf geist lp-anmelden">
            Anmelden
          </Link>
        </div>
      </header>

      <main>
        <section className="lp-innen lp-held">
          <div className="lp-held-text">
            <span className="tag">Lernplattform für Schulen</span>
            <h1>
              Alles für die nächste Prüfung.
              <br />
              <span className="lp-markiert">Abgehakt.</span>
            </h1>
            <p className="lead">
              Prepped macht aus dem Stoff eurer Klasse eine Checkliste: Lernseiten, Lernkarten, Übungen und Probetests zu genau dem, was drankommt,
              und ein KI-Tutor, der nur euren Stoff kennt.
            </p>
            <div className="reihe">
              <a href="#anfrage" className="knopf lp-knopf">
                Als Schule anfragen
              </a>
              <Link href="/login" className="knopf geist lp-knopf">
                Anmelden
              </Link>
            </div>
            <ul className="lp-fakten">
              <li>Für AHS und Mittelschulen</li>
              <li>Server in der EU</li>
              <li>Keine Werbung, kein Tracking</li>
            </ul>
          </div>

          <figure className="lp-vorschau" aria-label="Beispiel: die Checkliste vor einer Schularbeit">
            <div className="lp-vorschau-kopf">
              <div>
                <b>1. Schularbeit Latein</b>
                <span>in 3 Tagen</span>
              </div>
              <span className="lp-zahl">5/8</span>
            </div>
            <div className="lp-balken" aria-hidden="true">
              <i style={{ width: "62%" }} />
            </div>
            <ul>
              <li className="erledigt">Übersetzen: Tacitus</li>
              <li className="erledigt">Vokabeln: Christen-Texte</li>
              <li className="erledigt">Arbeitsblätter</li>
              <li className="naechstes">
                Übersetzen: Antwort Trajans <span className="prep-chip">als Nächstes</span>
              </li>
              <li>Probetest (100 Minuten)</li>
            </ul>
            <figcaption>Beispiel</figcaption>
          </figure>
        </section>

        <section id="funktionen" className="lp-innen lp-abschnitt">
          <div className="lp-abschnitt-kopf">
            <span className="tag">Funktionen</span>
            <h2>Was Schülerinnen und Schüler bekommen</h2>
          </div>
          <div className="lp-raster">
            {FUNKTIONEN.map((f) => (
              <article key={f.titel} className="lp-karte">
                <h3>{f.titel}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
          <p className="leise">Im Einsatz für Mathematik, Latein, Chemie und Biologie in der Oberstufe. Weitere Fächer kommen dazu.</p>
        </section>

        <section id="schulen" className="lp-band">
          <div className="lp-innen lp-abschnitt">
            <div className="lp-abschnitt-kopf">
              <span className="tag">Für Schulen</span>
              <h2>So kommt Prepped an eure Schule</h2>
            </div>
            <ol className="lp-schritte">
              {SCHRITTE.map((s, i) => (
                <li key={s.titel}>
                  <span className="lp-nr" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3>{s.titel}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="lp-bald">
              <h3>In Arbeit</h3>
              <ul>
                {BALD.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="datenschutz" className="lp-innen lp-abschnitt lp-zwei">
          <div className="lp-abschnitt-kopf">
            <span className="tag">Datenschutz</span>
            <h2>Gebaut für Schulen in Österreich</h2>
            <p className="leise">
              Datensparsam von Anfang an. Alle Details stehen in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
            </p>
          </div>
          <ul className="lp-haken">
            <li>Server in der EU, keine Schriften oder Skripte von Google oder anderen Diensten</li>
            <li>Keine Werbung, kein Tracking, nur technisch nötige Cookies</li>
            <li>Lernfortschritt bleibt im Browser und kommt nicht auf den Server</li>
            <li>KI-Tutor nur mit Einwilligung, mit Hinweis, dass man mit einer KI schreibt</li>
            <li>Tutor-Gespräche sieht nur die Person selbst; sie werden automatisch gelöscht</li>
            <li>Eigene Daten herunterladen und Konto löschen mit einem Klick</li>
          </ul>
        </section>

        <section id="fragen" className="lp-innen lp-abschnitt">
          <div className="lp-abschnitt-kopf">
            <span className="tag">Fragen</span>
            <h2>Häufige Fragen</h2>
          </div>
          <div className="lp-fragen">
            {FRAGEN.map((q) => (
              <details key={q.f}>
                <summary>{q.f}</summary>
                <p>{q.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="anfrage" className="lp-band">
          <div className="lp-innen lp-abschnitt lp-zwei">
            <div className="lp-abschnitt-kopf">
              <span className="tag">Anfrage</span>
              <h2>Prepped an eure Schule holen</h2>
              <p className="leise">
                Ihr seid Lehrkraft, Schulleitung oder in der IT einer Schule? Schreibt uns. Du bist Schülerin oder Schüler? Erzähl deiner Lehrkraft
                davon, oder schreib selbst, dann melden wir uns bei euch.
              </p>
              <p className="leise klein">
                Schon einen Zugang? <Link href="/login">Hier anmelden</Link>.
              </p>
            </div>
            <AnfrageFormular />
          </div>
        </section>
      </main>
    </div>
  );
}
