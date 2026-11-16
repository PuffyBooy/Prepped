"use client";
import { useState, useTransition } from "react";
import { kalenderLinkAus, kalenderLinkNeu } from "./aktionen";

/** Prüfungen und Abgabefristen im eigenen Kalender (iPhone, Android, Outlook …) */
export default function KalenderAbo({ start }: { start: string | null }) {
  const [url, setUrl] = useState(start);
  const [kopiert, setKopiert] = useState(false);
  const [laeuft, starten] = useTransition();
  const webcal = url?.replace(/^https?:/, "webcal:");
  return (
    <section id="kalender" className="panel stapel" style={{ gap: 10 }}>
      <h2>Kalender-Abo</h2>
      <p className="leise klein">
        Deine Prüfungen und Abgabefristen erscheinen automatisch in deinem Kalender am Handy oder Computer und bleiben aktuell. Der Link ist geheim – gib ihn nicht weiter.
      </p>
      {url ? (
        <>
          <div className="reihe" style={{ gap: 8 }}>
            <a className="knopf" href={webcal}>
              📅 Im Kalender abonnieren
            </a>
            <button
              type="button"
              className="knopf geist"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setKopiert(true);
                } catch {}
              }}
            >
              {kopiert ? "Kopiert ✓" : "Link kopieren"}
            </button>
          </div>
          <input className="eingabe mono klein" readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Kalender-Link" />
          <details className="klein">
            <summary>So geht&apos;s</summary>
            <ul>
              <li>
                <b>iPhone/iPad, Mac:</b> „Im Kalender abonnieren“ antippen und bestätigen.
              </li>
              <li>
                <b>Android (Google Kalender):</b> Link kopieren, am Computer calendar.google.com öffnen → „Weitere Kalender“ (+) → „Per URL“ → Link
                einfügen. Danach erscheint er auch am Handy.
              </li>
              <li>
                <b>Outlook:</b> „Kalender hinzufügen“ → „Aus dem Internet abonnieren“ → Link einfügen.
              </li>
            </ul>
          </details>
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => confirm("Neuen Link erstellen? Der alte funktioniert dann nicht mehr.") && starten(async () => setUrl((await kalenderLinkNeu()).url))}>
              Neuen Link erstellen
            </button>
            <button
              type="button"
              className="knopf warn klein"
              disabled={laeuft}
              onClick={() =>
                starten(async () => {
                  await kalenderLinkAus();
                  setUrl(null);
                })
              }
            >
              Abo ausschalten
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setUrl((await kalenderLinkNeu()).url))}>
          Kalender-Link erstellen
        </button>
      )}
    </section>
  );
}
