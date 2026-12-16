"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import { useSprache } from "@/components/SprachKontext";
import { link } from "@/lib/sprache";
import { TEXTE } from "./texte";

/**
 * Demo: kurzes Lade-Intro, dann eine Geschichte zum Scrollen.
 * Breit: links der Text, rechts ein Gerät, das die passende Ansicht zeigt.
 * Schmal: jede Ansicht direkt unter ihrem Text.
 */

type Tour = (typeof TEXTE)["de"]["tour"];
type SchrittId = keyof Tour["schritte"];

/** Reihenfolge der Schritte; Texte aus ./texte.ts (tour.schritte) */
const SCHRITT_IDS: SchrittId[] = ["termin", "liste", "seite", "karten", "ueben", "tutor", "bau", "abgaben"];

function Szene({ id, t }: { id: string; t: Tour }) {
  switch (id) {
    case "termin":
      return (
        <div className="dm-szene dm-termin">
          <div className="dm-datei">
            <span>📷</span>{` ${t.termin.datei}`}
          </div>
          <div className="dm-kal">
            {t.termin.termine.map(([d, titel, k]) => (
              <div key={d} className="dm-eintrag">
                <b className="mono">{d}</b>
                <span>
                  {titel}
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
            <b>{t.liste.kopf}</b>
            <span className="dm-chip">{t.liste.wann}</span>
          </div>
          <div className="dm-balken">
            <i />
          </div>
          {t.liste.punkte.map((p, i) => (
            <div key={p} className="dm-punkt" style={{ "--i": i } as React.CSSProperties}>
              <span className="dm-kaestchen" />
              {p}
            </div>
          ))}
        </div>
      );
    case "seite":
      return (
        <div className="dm-szene dm-seite">
          <small className="leise">{t.seite.label}</small>
          <h3>{t.seite.titel}</h3>
          <p>{t.seite.text}</p>
          <div className="dm-formel">y = k · x + d</div>
          <svg className="dm-graph" viewBox="0 0 200 110" aria-hidden>
            <path d="M10 100 H190 M20 105 V5" />
            <path className="dm-linie" d="M20 92 L180 20" />
          </svg>
          <div className="dm-merke">
            <b>{t.seite.merke}</b>
            {t.seite.merkeText}
          </div>
        </div>
      );
    case "karten":
      return (
        <div className="dm-szene dm-karten">
          <div className="dm-stapel">
            <div className="dm-karte">
              <div className="dm-vorne">{t.karten.vorne}</div>
              <div className="dm-hinten">{t.karten.hinten}</div>
            </div>
          </div>
          <div className="dm-knoepfe">
            <span>{t.karten.umdrehen}</span>
            <span className="an">{t.karten.weiter}</span>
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
          <small className="leise">{t.ueben.aufgabe}</small>
          <b className="dm-aufgabe">3x + 5 = 20</b>
          {t.ueben.antworten.map((a, i) => (
            <div key={a} className={`dm-antwort${i === 1 ? " richtig" : ""}`}>
              {a}
            </div>
          ))}
          <div className="dm-note">
            <span>{t.ueben.probetest}</span>
            <b>{t.ueben.note}</b>
            <small>{t.ueben.punkte}</small>
          </div>
        </div>
      );
    case "tutor":
      return (
        <div className="dm-szene dm-tutor">
          <div className="dm-blase ich">{t.tutor[0]}</div>
          <div className="dm-blase ki">{t.tutor[1]}</div>
          <div className="dm-blase ich">{t.tutor[2]}</div>
          <div className="dm-blase ki">{t.tutor[3]}</div>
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
            <span>🖼</span>{` ${t.bau.datei}`}
          </div>
          <div className="dm-fortschritt">
            <span>{t.bau.baut}</span>
            <i />
          </div>
          {t.bau.bloecke.map((b, i) => (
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
            <b>{t.abgaben.kopf}</b>
            <span className="dm-chip">{t.abgaben.frist}</span>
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
  const sprache = useSprache();
  const t = TEXTE[sprache].tour;
  const SCHRITTE = SCHRITT_IDS.map((id) => ({ id, ...t.schritte[id] }));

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
            <Logo hoehe={60} />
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
            <Link href={link(sprache, "/")} className="logo" aria-label={t.startseite}>
              <Logo hoehe={30} />
            </Link>
            <nav className="lp-nav" aria-label="Demo">
              <span className="leise">{t.soFunktionierts}</span>
            </nav>
            <Link href="/demo" className="knopf klein">
              {t.ausprobieren}
            </Link>
          </div>
        </header>
      )}

      <section className="lp-innen dm-held">
        <span className="tag lp-auf lp-v1">{t.held.tag}</span>
        <h1 className="lp-titel">
          <span className="lp-auf lp-v2">{t.held.zeile1}</span>
          <span className="lp-auf lp-v3">
            {t.held.zeile2}
            <span className="lp-markiert">{t.held.markiert}</span>
          </span>
        </h1>
        <p className="lp-unter lp-auf lp-v4">{t.held.unter}</p>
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
                <Szene id={s.id} t={t} />
              </div>
            </article>
          ))}
        </div>
        <div className="dm-buehne dm-nur-breit">
          <div className="dm-geraet aktiv" key={SCHRITTE[aktiv].id}>
            <Szene id={SCHRITTE[aktiv].id} t={t} />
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
        <p className="lp-unter">{t.schluss.unter}</p>
        <div className="reihe" style={{ justifyContent: "center" }}>
          <Link href="/demo" className="knopf lp-knopf">
            {t.schluss.demo}
          </Link>
          <Link href={link(sprache, "/#anfrage")} className="knopf geist lp-knopf">
            {t.schluss.schule}
          </Link>
        </div>
      </section>
    </div>
  );
}
