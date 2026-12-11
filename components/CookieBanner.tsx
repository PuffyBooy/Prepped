"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { COOKIE_GEAENDERT, COOKIE_WAHL, type CookieWahl, wahlLesen, wahlText } from "@/lib/cookie-wahl";
import { dienstAnwenden } from "@/lib/app-dienst";

/** Öffnet das Banner wieder (Link „Cookies“ in der Fußzeile) */
export const COOKIE_EREIGNIS = "prepped-cookies-oeffnen";

function speichern(w: CookieWahl) {
  const sicher = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_WAHL}=${wahlText(w)}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${sicher}`;
}

/**
 * Cookie-Banner: „Alle erlauben“ und „Nur nötige“ gleich groß, Auswahl einzeln möglich.
 * Mit Einwilligung: anonyme Besucherstatistik (eigener Server) und „Schneller laden“.
 * `app` (Etappe 17, Schalter „app_installieren“): Offline-Speicher von „Prepped als App“ – meldet den Service Worker
 * auch ohne „Schneller laden“ an (lib/app-dienst.ts).
 */
export default function CookieBanner({ start, app = false }: { start: string | null; app?: boolean }) {
  const [wahl, setWahl] = useState<CookieWahl | null>(wahlLesen(start));
  const [offen, setOffen] = useState(!wahlLesen(start));
  const [einzeln, setEinzeln] = useState(false);
  const [entwurf, setEntwurf] = useState<CookieWahl>(wahlLesen(start) ?? { statistik: true, cache: true });
  const pfad = usePathname();

  useEffect(() => {
    const auf = () => {
      setEinzeln(true);
      setOffen(true);
    };
    window.addEventListener(COOKIE_EREIGNIS, auf);
    return () => window.removeEventListener(COOKIE_EREIGNIS, auf);
  }, []);

  useEffect(() => {
    void dienstAnwenden(wahl ? wahl.cache : null, app);
  }, [wahl, app]);

  // Besucherstatistik: ein Eintrag pro Seite
  useEffect(() => {
    if (!wahl?.statistik) return;
    const daten = JSON.stringify({ pfad, quelle: document.referrer });
    if (!navigator.sendBeacon?.("/api/besuch", daten)) void fetch("/api/besuch", { method: "POST", body: daten, keepalive: true }).catch(() => {});
  }, [pfad, wahl?.statistik]);

  function fertig(w: CookieWahl) {
    if (wahl?.statistik && !w.statistik) void fetch("/api/besuch", { method: "DELETE" }).catch(() => {});
    speichern(w);
    window.dispatchEvent(new CustomEvent(COOKIE_GEAENDERT, { detail: w }));
    setWahl(w);
    setEntwurf(w);
    setOffen(false);
    setEinzeln(false);
  }

  if (!offen) return null;
  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookies" aria-live="polite">
      <div className="stapel" style={{ gap: 6 }}>
        <b>Cookies</b>
        <p className="klein">
          Fürs Anmelden sind ein paar Cookies nötig. Mit deiner Erlaubnis messen wir außerdem, wie Prepped genutzt wird: Seiten, Klicks und
          Sitzungsaufzeichnungen mit verdeckten Texten (PostHog, Server in der EU, über unseren Server ohne deine IP). Und wir speichern Schriften
          und Programmteile auf deinem Gerät, damit Prepped schneller lädt. <b>Unter 14?</b> Dann bitte nur „Nur nötige“ – oder frag deine Eltern.{" "}
          <Link href="/datenschutz#cookies">Mehr dazu</Link>
        </p>
      </div>
      {einzeln && (
        <div className="stapel" style={{ gap: 6 }}>
          <label className="haken klein">
            <input type="checkbox" checked disabled /> <span>Nötig (Anmeldung, Hell/Dunkel)</span>
          </label>
          <label className="haken klein">
            <input type="checkbox" checked={entwurf.statistik} onChange={(e) => setEntwurf({ ...entwurf, statistik: e.target.checked })} />
            <span>Statistik – Nutzung messen: Seiten, Klicks, Aufzeichnungen mit verdeckten Texten (PostHog, EU)</span>
          </label>
          <label className="haken klein">
            <input type="checkbox" checked={entwurf.cache} onChange={(e) => setEntwurf({ ...entwurf, cache: e.target.checked })} />
            <span>Schneller laden – Dateien am Gerät zwischenspeichern</span>
          </label>
        </div>
      )}
      <div className="cookie-knoepfe">
        <button type="button" className="knopf" onClick={() => fertig({ statistik: true, cache: true })}>
          Alle erlauben
        </button>
        <button type="button" className="knopf" onClick={() => fertig({ statistik: false, cache: false })}>
          Nur nötige
        </button>
        {einzeln ? (
          <button type="button" className="knopf geist" onClick={() => fertig(entwurf)}>
            Auswahl speichern
          </button>
        ) : (
          <button type="button" className="knopf geist" onClick={() => setEinzeln(true)}>
            Auswählen
          </button>
        )}
      </div>
    </div>
  );
}
