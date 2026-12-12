"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";

/**
 * Etappe 17 · „Prepped als App“ (Schalter „app_installieren“): Prepped auf den Startbildschirm legen.
 *   Android/Chrome: der Browser meldet „beforeinstallprompt“ – dann gibt es den Knopf „Installieren“.
 *   iPhone/iPad (Safari): kein solches Ereignis – kurze Anleitung Teilen → „Zum Home-Bildschirm“.
 *   Schon als App geöffnet (standalone): nichts.
 * AppHinweis (Startseite) lässt sich einmal wegklicken; das merkt sich das Gerät (localStorage).
 * AppAbschnitt steht im Konto unter Darstellung und Hilfe.
 */

type InstallEreignis = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Lage = "unbekannt" | "app" | "android" | "iphone" | "sonst";

const WEG = "prepped-app-hinweis";

function istIphone() {
  const ua = navigator.userAgent;
  // iPadOS meldet sich als Mac – mit Touch ist es ein iPad
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function istApp() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Wie lässt sich Prepped auf diesem Gerät installieren? */
function useInstallieren() {
  const [lage, setLage] = useState<Lage>("unbekannt");
  const [ereignis, setEreignis] = useState<InstallEreignis | null>(null);
  useEffect(() => {
    // erst nach dem Laden lesen (Browser-Fenster), sonst unterscheidet sich die erste Ansicht vom Server
    const start = setTimeout(() => setLage(istApp() ? "app" : istIphone() ? "iphone" : "sonst"), 0);
    const bereit = (e: Event) => {
      e.preventDefault();
      setEreignis(e as InstallEreignis);
      setLage("android");
    };
    const fertig = () => setLage("app");
    window.addEventListener("beforeinstallprompt", bereit);
    window.addEventListener("appinstalled", fertig);
    return () => {
      clearTimeout(start);
      window.removeEventListener("beforeinstallprompt", bereit);
      window.removeEventListener("appinstalled", fertig);
    };
  }, []);
  async function installieren() {
    if (!ereignis) return;
    await ereignis.prompt();
    const { outcome } = await ereignis.userChoice;
    setEreignis(null);
    if (outcome === "accepted") setLage("app");
  }
  return { lage, installieren };
}

function IphoneSchritte() {
  const t = HINWEIS_TEXTE[useSprache()].app;
  return (
    <ol className="app-schritte">
      <li>
        {t.schritt1[0]}<b>{t.schritt1[1]}</b>{t.schritt1[2]}<TeilenSymbol />{t.schritt1[3]}
      </li>
      <li>
        <b>{t.schritt2[0]}</b>{t.schritt2[1]}<b>{t.schritt2[2]}</b>
      </li>
    </ol>
  );
}

function TeilenSymbol() {
  const t = HINWEIS_TEXTE[useSprache()].app;
  return (
    <svg className="app-teilen" viewBox="0 0 24 24" width="16" height="16" aria-label={t.teilenSymbol} role="img">
      <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Dezenter Hinweis auf der Startseite (nur Android mit Knopf oder iPhone; einmal wegklickbar) */
export default function AppHinweis() {
  const { lage, installieren } = useInstallieren();
  const t = HINWEIS_TEXTE[useSprache()].app;
  const [weg, setWeg] = useState(true);
  useEffect(() => {
    let gemerkt = false;
    try {
      gemerkt = localStorage.getItem(WEG) === "1";
    } catch {}
    const t = setTimeout(() => setWeg(gemerkt), 0);
    return () => clearTimeout(t);
  }, []);

  if (weg || (lage !== "android" && lage !== "iphone")) return null;
  function wegklicken() {
    try {
      localStorage.setItem(WEG, "1");
    } catch {}
    setWeg(true);
  }
  return (
    <aside className="app-hinweis" aria-label={t.titel} data-app-hinweis={lage}>
      <Image src="/icon-192.png" alt="" width={44} height={44} className="app-hinweis-symbol" unoptimized />
      <div className="app-hinweis-text">
        <b>{t.titel}</b>
        {lage === "android" ? (
          <span className="klein leise">{t.android}</span>
        ) : (
          <>
            <span className="klein leise">{t.iphone}</span>
            <IphoneSchritte />
          </>
        )}
      </div>
      {lage === "android" && (
        <button type="button" className="knopf klein" onClick={() => void installieren()}>
          {t.installieren}
        </button>
      )}
      <button type="button" className="app-hinweis-weg" onClick={wegklicken} aria-label={t.ausblenden} title={t.nichtMehr} data-test="app-hinweis-weg">
        ×
      </button>
    </aside>
  );
}

/** Konto → Darstellung und Hilfe: Abschnitt „Prepped als App“ (zeigt immer, wie es auf diesem Gerät geht) */
export function AppAbschnitt() {
  const { lage, installieren } = useInstallieren();
  const t = HINWEIS_TEXTE[useSprache()].app;
  return (
    <div className="stapel app-abschnitt" style={{ gap: 10 }} data-app-abschnitt={lage}>
      {lage === "app" ? (
        <p className="meldung ok">{t.istApp}</p>
      ) : lage === "android" ? (
        <div className="reihe">
          <button type="button" className="knopf" onClick={() => void installieren()}>
            {t.installierenGross}
          </button>
        </div>
      ) : lage === "iphone" ? (
        <IphoneSchritte />
      ) : (
        <ul className="app-schritte">
          <li>
            <b>{t.iphoneKurz[0]}</b>{t.iphoneKurz[1]}<TeilenSymbol />{t.iphoneKurz[2]}
          </li>
          <li>
            <b>{t.androidKurz[0]}</b>{t.androidKurz[1]}
          </li>
          <li>
            <b>{t.computer[0]}</b>{t.computer[1]}
          </li>
        </ul>
      )}
      <p className="leise klein">
        {t.offline}<Link href="/hilfe#app">{t.mehrHilfe}</Link>
      </p>
    </div>
  );
}
