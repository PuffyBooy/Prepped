"use client";
import { useState, useTransition } from "react";
import { kalenderLinkAus, kalenderLinkNeu } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { funktionGenutzt } from "@/lib/browser/nutzung";

/** Prüfungen und Abgabefristen im eigenen Kalender (iPhone, Android, Outlook …) */
export default function KalenderAbo({ start }: { start: string | null }) {
  const tt = TEXTE[useSprache()];
  const t = tt.kalender;
  const [url, setUrl] = useState(start);
  const [kopiert, setKopiert] = useState(false);
  const [laeuft, starten] = useTransition();
  const webcal = url?.replace(/^https?:/, "webcal:");
  return (
    <section id="kalender" className="panel stapel" style={{ gap: 10 }}>
      <h2>{t.titel}</h2>
      <p className="leise klein">{t.text}</p>
      {url ? (
        <>
          <div className="reihe" style={{ gap: 8 }}>
            <a className="knopf" href={webcal} onClick={() => funktionGenutzt("kalender")}>
              {t.abonnieren}
            </a>
            <button
              type="button"
              className="knopf geist"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setKopiert(true);
                  funktionGenutzt("kalender");
                } catch {}
              }}
            >
              {kopiert ? tt.kopieren.kopiert : tt.kopieren.linkKopieren}
            </button>
          </div>
          <input className="eingabe mono klein" readOnly value={url} onFocus={(e) => e.target.select()} aria-label={t.link} />
          <details className="klein">
            <summary>{t.soGehts}</summary>
            <ul>
              <li>
                <b>{t.apple}</b>
                {t.appleText}
              </li>
              <li>
<b>{t.android}</b>
                {t.androidText}
              </li>
              <li>
                <b>{t.outlook}</b>
                {t.outlookText}
              </li>
            </ul>
          </details>
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => confirm(t.neuFrage) && starten(async () => setUrl((await kalenderLinkNeu()).url))}>
              {t.neu}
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
              {t.aus}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setUrl((await kalenderLinkNeu()).url))}>
          {t.erstellen}
        </button>
      )}
    </section>
  );
}
