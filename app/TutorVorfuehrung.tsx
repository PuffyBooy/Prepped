"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/**
 * Startseite: Was der KI-Tutor kann. Links die Fähigkeiten als Tabs (am Handy eine Chip-Reihe),
 * rechts ein Beispielgespräch im Handy-Rahmen. Beim Wechsel spielen die Blasen neu ab
 * (nur ohne „weniger Bewegung“, siehe landing.css).
 */

type Blase = { von: "ich" | "ki" | "mia"; inhalt: ReactNode };

type Modus = {
  id: string;
  sym: string;
  titel: string;
  text: string;
  fach: string;
  verlauf: Blase[];
};

const MODI: Modus[] = [
  {
    id: "tipp",
    sym: "💡",
    titel: "Tipps statt Lösungen",
    text: "Erst ein Hinweis, die Lösung erst nach deinem Versuch.",
    fach: "Mathematik · Lineare Gleichungen",
    verlauf: [
      { von: "ich", inhalt: <>Wie löse ich <code>3x + 5 = 20</code>?</> },
      { von: "ki", inhalt: <>Gute Frage! Was steht noch neben dem <code>3x</code>? Überleg, wie du das auf die andere Seite bringst.</> },
      { von: "ich", inhalt: <>Minus 5 auf beiden Seiten, also <code>3x = 15</code></> },
      { von: "ki", inhalt: <>Genau so. 👍 Und jetzt fehlt nur noch ein Schritt, damit x alleine steht. Welcher?</> },
    ],
  },
  {
    id: "foto",
    sym: "📷",
    titel: "Foto aus dem Heft",
    text: "Rechnung fotografieren, er findet den Fehler.",
    fach: "Mathematik · Klammern auflösen",
    verlauf: [
      {
        von: "ich",
        inhalt: (
          <>
            <span className="lp-tv-foto" role="img" aria-label="Foto aus dem Heft: 2·(x − 3) = 10, dann 2x − 3 = 10 (durchgestrichen), x = 6,5">
              <span aria-hidden>
                2·(x − 3) = 10
                <br />
                2x <s>− 3</s> = 10
                <br />x = 6,5
              </span>
            </span>
            Wo ist mein Fehler?
          </>
        ),
      },
      { von: "ki", inhalt: <>Schau dir die zweite Zeile an. Beim Ausmultiplizieren muss die 2 mit <b>beiden</b> Zahlen in der Klammer mal genommen werden. Was ergibt <code>2 · 3</code>?</> },
      { von: "ich", inhalt: <>Ah, 6! Also <code>2x − 6 = 10</code></> },
      { von: "ki", inhalt: <>Richtig. Rechne von dort weiter, ich schau&apos;s mir dann an.</> },
    ],
  },
  {
    id: "quiz",
    sym: "🎯",
    titel: "Übungsfragen",
    text: "5 Fragen von leicht bis schwer, mit Auswertung.",
    fach: "Chemie · Kohlenwasserstoffe",
    verlauf: [
      { von: "ki", inhalt: <><small>Frage 4 von 5 · mittel</small>Welche allgemeine Formel haben die Alkane?</> },
      { von: "ich", inhalt: <>CnH2n+2</> },
      {
        von: "ki",
        inhalt: (
          <>
            Richtig! <code>CₙH₂ₙ₊₂</code>, zum Beispiel Propan C₃H₈.
            <span className="lp-tv-punkte" role="img" aria-label="3 von 4 richtig">
              <i />
              <i />
              <i className="n" />
              <i />
              <i className="n" />
            </span>
          </>
        ),
      },
      { von: "ki", inhalt: <><small>Frage 5 von 5 · schwer</small>Warum siedet Butan höher als Methan?</> },
    ],
  },
  {
    id: "muend",
    sym: "🎤",
    titel: "Mündlich prüfen",
    text: "Eine Frage nach der anderen, wie bei der Prüfung.",
    fach: "Latein · Plinius und Trajan",
    verlauf: [
      { von: "ki", inhalt: <><small>Mündliche Prüfung · Latein</small>Warum will Trajan nicht, dass man aktiv nach Christen sucht?</> },
      { von: "ich", inhalt: <>Weil anonyme Anzeigen nicht zu seiner Zeit passen?</> },
      { von: "ki", inhalt: <>Fast! Er schreibt, anonyme Anzeigen seien „nec nostri saeculi“. Was meint er damit genau? Sag&apos;s in einem Satz.</> },
    ],
  },
  {
    id: "mia",
    sym: "🗣️",
    titel: "Erklär's Mia",
    text: "Du erklärst, Mia fragt nach. Am Ende Feedback.",
    fach: "Mathematik · Lineare Funktionen",
    verlauf: [
      { von: "ich", inhalt: <>Bei <code>y = k·x + d</code> ist k die Steigung und d der Schnittpunkt mit der y-Achse.</> },
      { von: "mia", inhalt: <><small>Mia, Mitschülerin</small>Hmm, und woher weiß ich, wie steil das ist? Ist k = 2 steiler als k = −3?</> },
      { von: "ich", inhalt: <>Nein, −3 ist steiler, nur geht es nach unten.</> },
      { von: "mia", inhalt: <><small>Mia</small>Ahh, also zählt nur die Zahl ohne Minus? Kannst du mir ein Beispiel zeigen?</> },
    ],
  },
  {
    id: "plan",
    sym: "📅",
    titel: "Was kommt als Nächstes?",
    text: "Kennt eure Prüfungen und sagt, wo du anfängst.",
    fach: "Alle Fächer",
    verlauf: [
      { von: "ich", inhalt: <>Was kommt als Nächstes?</> },
      {
        von: "ki",
        inhalt: (
          <>
            In <b>3 Tagen</b> ist die 1. Schularbeit Latein. Drankommen: Vokabeln zu den Christen-Texten, Tacitus übersetzen, Antwort Trajans.
            <br />
            Ich würde mit den <b>Vokabeln</b> anfangen und morgen den Probetest machen.
          </>
        ),
      },
      { von: "ki", inhalt: <>Im Unterrichtsvideo erklärt eure Lehrerin die Konstruktion genau hier: <span className="lp-tv-quelle">▶ Video „Plinius-Brief“ · 8:15</span></> },
    ],
  },
];

export default function TutorVorfuehrung() {
  const basis = useId();
  const [aktiv, setAktiv] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const modus = MODI[aktiv];

  function waehle(i: number) {
    setAktiv(i);
    const tab = tabs.current[i];
    tab?.focus();
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    const n = MODI.length;
    let ziel: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") ziel = (aktiv + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") ziel = (aktiv - 1 + n) % n;
    else if (e.key === "Home") ziel = 0;
    else if (e.key === "End") ziel = n - 1;
    if (ziel === null) return;
    e.preventDefault();
    waehle(ziel);
  }

  return (
    <div className="lp-tv">
      <div className="lp-tv-modi" role="tablist" aria-label="Was der Tutor kann" onKeyDown={taste}>
        {MODI.map((m, i) => (
          <button
            key={m.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${basis}-tab-${m.id}`}
            aria-selected={i === aktiv}
            aria-controls={`${basis}-panel`}
            tabIndex={i === aktiv ? 0 : -1}
            className="lp-tv-modus"
            onClick={() => setAktiv(i)}
          >
            <span className="lp-tv-sym" aria-hidden>
              {m.sym}
            </span>
            <b>{m.titel}</b>
            <small>{m.text}</small>
          </button>
        ))}
      </div>

      <div className="lp-tv-telefon" role="tabpanel" id={`${basis}-panel`} aria-labelledby={`${basis}-tab-${modus.id}`} tabIndex={0}>
        <div className="lp-tv-kopf">
          <div>
            <b>Tutor</b>
            <br />
            <span>{modus.fach}</span>
          </div>
          <span className="lp-tv-chip">kennt euren Stoff</span>
        </div>
        {/* key: neu einhängen, damit die Blasen-Animation beim Wechsel erneut abläuft */}
        <div key={modus.id} className="lp-tv-verlauf">
          {modus.verlauf.map((b, i) => (
            <div key={i} className={`lp-tv-blase ${b.von === "ich" ? "ich" : "ki"}${b.von === "mia" ? " mia" : ""}`}>
              {b.inhalt}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
