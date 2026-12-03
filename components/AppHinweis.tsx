"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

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
  return (
    <ol className="app-schritte">
      <li>
        In Safari unten auf <b>Teilen</b> <TeilenSymbol /> tippen
      </li>
      <li>
        <b>„Zum Home-Bildschirm“</b> wählen und <b>Hinzufügen</b>
      </li>
    </ol>
  );
}

function TeilenSymbol() {
  return (
    <svg className="app-teilen" viewBox="0 0 24 24" width="16" height="16" aria-label="(Kästchen mit Pfeil nach oben)" role="img">
      <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Dezenter Hinweis auf der Startseite (nur Android mit Knopf oder iPhone; einmal wegklickbar) */
export default function AppHinweis() {
  const { lage, installieren } = useInstallieren();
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
    <aside className="app-hinweis" aria-label="Prepped als App" data-app-hinweis={lage}>
      <Image src="/icon-192.png" alt="" width={44} height={44} className="app-hinweis-symbol" unoptimized />
      <div className="app-hinweis-text">
        <b>Prepped als App</b>
        {lage === "android" ? (
          <span className="klein leise">Leg Prepped auf deinen Startbildschirm – startet wie eine App, zuletzt geöffnete Lernseiten gehen auch offline.</span>
        ) : (
          <>
            <span className="klein leise">Leg Prepped auf deinen Home-Bildschirm – startet wie eine App:</span>
            <IphoneSchritte />
          </>
        )}
      </div>
      {lage === "android" && (
        <button type="button" className="knopf klein" onClick={() => void installieren()}>
          Installieren
        </button>
      )}
      <button type="button" className="app-hinweis-weg" onClick={wegklicken} aria-label="Hinweis ausblenden" title="Nicht mehr zeigen" data-test="app-hinweis-weg">
        ×
      </button>
    </aside>
  );
}

/** Konto → Darstellung und Hilfe: Abschnitt „Prepped als App“ (zeigt immer, wie es auf diesem Gerät geht) */
export function AppAbschnitt() {
  const { lage, installieren } = useInstallieren();
  return (
    <div className="stapel app-abschnitt" style={{ gap: 10 }} data-app-abschnitt={lage}>
      {lage === "app" ? (
        <p className="meldung ok">Du verwendest Prepped gerade als App.</p>
      ) : lage === "android" ? (
        <div className="reihe">
          <button type="button" className="knopf" onClick={() => void installieren()}>
            Prepped installieren
          </button>
        </div>
      ) : lage === "iphone" ? (
        <IphoneSchritte />
      ) : (
        <ul className="app-schritte">
          <li>
            <b>iPhone/iPad:</b> in Safari Teilen <TeilenSymbol /> → „Zum Home-Bildschirm“.
          </li>
          <li>
            <b>Android:</b> im Chrome-Menü (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“.
          </li>
          <li>
            <b>Computer:</b> in Chrome oder Edge rechts in der Adressleiste auf „Installieren“.
          </li>
        </ul>
      )}
      <p className="leise klein">
        Ohne Netz kannst du die Lernseiten lesen, die du zuletzt geöffnet hast. Sie liegen nur auf diesem Gerät und werden beim Abmelden
        gelöscht. <Link href="/hilfe#app">Mehr in der Hilfe</Link>
      </p>
    </div>
  );
}
