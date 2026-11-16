"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";

/**
 * Demo: kurzes Lade-Intro, dann eine Geschichte zum Scrollen.
 * Breit: links der Text, rechts ein Gerät, das die passende Ansicht zeigt.
 * Schmal: jede Ansicht direkt unter ihrem Text.
 */

type Schritt = { id: string; tag: string; titel: string; text: string };

const SCHRITTE: Schritt[] = [
  { id: "termin", tag: "Lehrkraft", titel: "Prüfung eintragen.", text: "Einen Termin – oder gleich den ganzen Schularbeitsplan als Foto. Die KI liest ihn aus." },
  { id: "liste", tag: "Klasse", titel: "Die Checkliste steht.", text: "Alle sehen, was drankommt. Und was noch fehlt." },
  { id: "seite", tag: "Lernen", titel: "Der Stoff, kurz erklärt.", text: "Lernseiten mit Formeln, Beispielen und Merke-Kästen." },
  { id: "karten", tag: "Wiederholen", titel: "Was sitzt, kommt seltener.", text: "Lernkarten wie im Karteikasten. Auch für Vokabeln." },
  { id: "ueben", tag: "Üben", titel: "Jedes Mal neue Zahlen.", text: "Mit Tipp und Lösungsweg. Der Probetest zeigt die Note." },
  { id: "tutor", tag: "Fragen", titel: "Tipps statt Lösungen.", text: "Der KI-Tutor kennt euren Stoff und erklärt, bis es klick macht." },
  { id: "bau", tag: "Lehrkraft", titel: "Stoff rein. Seite raus.", text: "Tafelbild fotografieren, hochladen – die KI baut die Lernseite. Du prüfst und gibst frei." },
  { id: "abgaben", tag: "Abgaben", titel: "80 % im Blick.", text: "Beispiele abhaken, Fotos hochladen. Die Lehrkraft sieht den Stand der Klasse." },
];

function Szene({ id }: { id: string }) {
  switch (id) {
    case "termin":
      return (
        <div className="dm-szene dm-termin">
          <div className="dm-datei">
            <span>📷</span> schularbeitsplan.jpg
          </div>
          <div className="dm-kal">
            {[
              ["Di 24.11.", "1. Schularbeit", "Mathematik 7b"],
              ["Fr 27.11.", "Vokabeltest", "Latein 7b"],
              ["Mo 30.11.", "Test", "Chemie 7b"],
            ].map(([d, t, k]) => (
              <div key={d} className="dm-eintrag">
                <b className="mono">{d}</b>
                <span>
                  {t}
                  <small>{k}</small>
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    case "liste":
      return (
        <div className="dm-szene dm-liste">
          <div className="dm-kopf">
            <b>1. Schularbeit Mathematik</b>
            <span className="dm-chip">in 3 Tagen</span>
          </div>
          <div className="dm-balken">
            <i />
          </div>
          {["Lineare Funktionen", "Steigung k und d", "Lernkarten", "Übungen", "Probetest"].map((t, i) => (
            <div key={t} className="dm-punkt" style={{ "--i": i } as React.CSSProperties}>
              <span className="dm-kaestchen" />
              {t}
            </div>
          ))}
        </div>
      );
    case "seite":
      return (
        <div className="dm-szene dm-seite">
          <small className="leise">Mathematik · Lineare Funktionen</small>
          <h3>Die Steigung k</h3>
          <p>k sagt, wie steil die Gerade ist: Geht man 1 nach rechts, geht es k nach oben.</p>
          <div className="dm-formel">y = k · x + d</div>
          <svg className="dm-graph" viewBox="0 0 200 110" aria-hidden>
            <path d="M10 100 H190 M20 105 V5" />
            <path className="dm-linie" d="M20 92 L180 20" />
          </svg>
          <div className="dm-merke">
            <b>Merke</b> k &gt; 0: steigt · k &lt; 0: fällt
          </div>
        </div>
      );
    case "karten":
      return (
        <div className="dm-szene dm-karten">
          <div className="dm-stapel">
            <div className="dm-karte">
              <div className="dm-vorne">amicus</div>
              <div className="dm-hinten">der Freund</div>
            </div>
          </div>
          <div className="dm-knoepfe">
            <span>Nochmal</span>
            <span className="an">Wusste ich ✓</span>
          </div>
          <div className="dm-faecher">
            {[5, 3, 2, 1].map((n, i) => (
              <span key={i} style={{ "--h": n } as React.CSSProperties}>
                <i />
              </span>
            ))}
          </div>
        </div>
      );
    case "ueben":
      return (
        <div className="dm-szene dm-ueben">
          <small className="leise">Aufgabe 3 von 10</small>
          <b className="dm-aufgabe">3x + 5 = 20</b>
          {["x = 3", "x = 5", "x = 8,3"].map((a, i) => (
            <div key={a} className={`dm-antwort${i === 1 ? " richtig" : ""}`}>
              {a}
            </div>
          ))}
          <div className="dm-note">
            <span>Probetest</span>
            <b>Note 1</b>
            <small>46 / 48 Punkte</small>
          </div>
        </div>
      );
    case "tutor":
      return (
        <div className="dm-szene dm-tutor">
          <div className="dm-blase ich">Warum ist k hier negativ?</div>
          <div className="dm-blase ki">Schau dir die Gerade an: Geht sie nach rechts rauf oder runter?</div>
          <div className="dm-blase ich">Runter.</div>
          <div className="dm-blase ki">Genau. Dann ist k kleiner als 0. 🎯</div>
          <div className="dm-tippt">
            <i />
            <i />
            <i />
          </div>
        </div>
      );
    case "bau":
      return (
        <div className="dm-szene dm-bau">
          <div className="dm-datei">
            <span>🖼</span> tafelbild.jpg
          </div>
          <div className="dm-fortschritt">
            <span>KI baut die Seite …</span>
            <i />
          </div>
          {["Überschrift", "Text mit Formeln", "Merke-Kasten", "8 Lernkarten", "Quiz · 5 Fragen"].map((b, i) => (
            <div key={b} className="dm-block" style={{ "--i": i } as React.CSSProperties}>
              {b}
            </div>
          ))}
        </div>
      );
    case "abgaben":
      return (
        <div className="dm-szene dm-abgaben">
          <div className="dm-kopf">
            <b>HÜ 12 · Gleichungen</b>
            <span className="dm-chip">bis Fr 8:00</span>
          </div>
          <div className="dm-raster">
            {["2.14a", "2.14b", "2.15", "2.16a", "2.16b", "2.17", "2.18", "2.19", "2.20", "2.21"].map((b, i) => (
              <span key={b} className={i < 8 ? "an" : ""} style={{ "--i": i } as React.CSSProperties}>
                {b}
              </span>
            ))}
          </div>
          <div className="dm-ring">
            <svg viewBox="0 0 36 36" aria-hidden>
              <circle cx="18" cy="18" r="15" />
              <circle cx="18" cy="18" r="15" className="wert" />
            </svg>
            <b>80 %</b>
          </div>
        </div>
      );
    default:
      return null;
  }
}

export default function Rundgang({ angemeldet }: { angemeldet: boolean }) {
  const [intro, setIntro] = useState(true);
  const [aktiv, setAktiv] = useState(0);
  const texte = useRef<(HTMLElement | null)[]>([]);

  // Lade-Intro: gut 2 Sekunden, Klick überspringt (bei „weniger Bewegung“ blendet CSS es aus)
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 2300);
    return () => clearTimeout(t);
  }, []);

  // Welcher Schritt ist gerade in der Mitte des Bildschirms?
  useEffect(() => {
    const beob = new IntersectionObserver(
      (eintraege) => {
        for (const e of eintraege) if (e.isIntersecting) setAktiv(Number((e.target as HTMLElement).dataset.nr));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    texte.current.forEach((el) => el && beob.observe(el));
    return () => beob.disconnect();
  }, []);

  return (
    <div className="lp dm">
      {intro && (
        <div className="dm-intro" onClick={() => setIntro(false)} role="presentation">
          <div className="dm-intro-logo">
            <Logo groesse={64} />
          </div>
          <div className="dm-intro-balken">
            <i />
          </div>
          <p className="dm-intro-spruch">Be prepared.</p>
        </div>
      )}

      {!angemeldet && (
        <header className="lp-kopf">
          <div className="lp-innen lp-kopf-innen">
            <Link href="/" className="logo" aria-label="Prepped Startseite">
              <Logo groesse={30} />
            </Link>
            <nav className="lp-nav" aria-label="Demo">
              <span className="leise">So funktioniert Prepped</span>
            </nav>
            <Link href="/demo" className="knopf klein">
              Ausprobieren
            </Link>
          </div>
        </header>
      )}

      <section className="lp-innen dm-held">
        <span className="tag lp-auf lp-v1">Demo</span>
        <h1 className="lp-titel">
          <span className="lp-auf lp-v2">Von „Was kommt?“</span>
          <span className="lp-auf lp-v3">
            bis <span className="lp-markiert">vorbereitet.</span>
          </span>
        </h1>
        <p className="lp-unter lp-auf lp-v4">Einmal durch Prepped – in acht Schritten. Einfach scrollen.</p>
        <span className="dm-pfeil lp-auf lp-v5" aria-hidden>
          ↓
        </span>
      </section>

      <section className="lp-innen dm-geschichte">
        <div className="dm-texte">
          {SCHRITTE.map((s, i) => (
            <article
              key={s.id}
              ref={(el) => {
                texte.current[i] = el;
              }}
              data-nr={i}
              className={`dm-schritt${aktiv === i ? " aktiv" : ""}`}
            >
              <span className="tag">
                {String(i + 1).padStart(2, "0")} · {s.tag}
              </span>
              <h2>{s.titel}</h2>
              <p>{s.text}</p>
              <div className={`dm-geraet dm-nur-schmal${aktiv === i ? " aktiv" : ""}`}>
                <Szene id={s.id} />
              </div>
            </article>
          ))}
        </div>
        <div className="dm-buehne dm-nur-breit">
          <div className="dm-geraet aktiv" key={SCHRITTE[aktiv].id}>
            <Szene id={SCHRITTE[aktiv].id} />
          </div>
          <ol className="dm-punkte" aria-hidden>
            {SCHRITTE.map((s, i) => (
              <li key={s.id} className={aktiv === i ? "an" : ""} />
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-innen lp-schluss">
        <h2>
          Be <span className="lp-markiert">prepared.</span>
        </h2>
        <p className="lp-unter">Jetzt selbst ausprobieren – ohne Anmeldung.</p>
        <div className="reihe" style={{ justifyContent: "center" }}>
          <Link href="/demo" className="knopf lp-knopf">
            Demo ausprobieren
          </Link>
          <Link href="/#anfrage" className="knopf geist lp-knopf">
            Schule anfragen
          </Link>
        </div>
      </section>
    </div>
  );
}
