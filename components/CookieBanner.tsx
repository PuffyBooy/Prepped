"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { COOKIE_GEAENDERT, COOKIE_WAHL, type CookieWahl, wahlLesen, wahlText } from "@/lib/cookie-wahl";
import { dienstAnwenden } from "@/lib/app-dienst";
import { link, type Sprache } from "@/lib/sprache";
import { RAHMEN } from "@/lib/texte/rahmen";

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
 * `schulkonto`: angemeldet mit Schulbezug (lib/nutzung.ts hatSchulbezug) – dort misst PostHog nie, darum steht bei
 * „Statistik“ ausdrücklich „bei Schulkonten aus“ und PostHog wird nicht als Teil der Statistik angeboten.
 */
export default function CookieBanner({ start, app = false, sprache = "de", schulkonto = false }: { start: string | null; app?: boolean; sprache?: Sprache; schulkonto?: boolean }) {
  const t = RAHMEN[sprache].cookies;
  const [wahl, setWahl] = useState<CookieWahl | null>(wahlLesen(start));
  const [offen, setOffen] = useState(!wahlLesen(start));
  const [einzeln, setEinzeln] = useState(false);
  // „Auswählen“: ohne gespeicherte Wahl ist nichts Freiwilliges vorab angehakt (EuGH C-673/17 Planet49)
  const [entwurf, setEntwurf] = useState<CookieWahl>(wahlLesen(start) ?? { statistik: false, cache: false });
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
    <div className="cookie-banner" role="dialog" aria-label={t.titel} aria-live="polite">
      <div className="stapel" style={{ gap: 6 }}>
        <b>{t.titel}</b>
        <p className="klein">
          {t.text} <b>{t.unter14}</b> {t.unter14Text} <Link href={link(sprache, "/datenschutz") + "#cookies"}>{t.mehr}</Link>
        </p>
      </div>
      {einzeln && (
        <div className="stapel" style={{ gap: 6 }}>
          <label className="haken klein">
            <input type="checkbox" checked disabled /> <span>{t.noetig}</span>
          </label>
          <label className="haken klein">
            <input type="checkbox" checked={entwurf.statistik} onChange={(e) => setEntwurf({ ...entwurf, statistik: e.target.checked })} />
            <span>{schulkonto ? t.statistikSchule : t.statistik}</span>
          </label>
          <label className="haken klein">
            <input type="checkbox" checked={entwurf.cache} onChange={(e) => setEntwurf({ ...entwurf, cache: e.target.checked })} />
            <span>{t.cache}</span>
          </label>
        </div>
      )}
      <div className="cookie-knoepfe">
        <button type="button" className="knopf" onClick={() => fertig({ statistik: true, cache: true })}>
          {t.alle}
        </button>
        <button type="button" className="knopf" onClick={() => fertig({ statistik: false, cache: false })}>
          {t.noetige}
        </button>
        {einzeln ? (
          <button type="button" className="knopf geist" onClick={() => fertig(entwurf)}>
            {t.speichern}
          </button>
        ) : (
          <button type="button" className="knopf geist" onClick={() => setEinzeln(true)}>
            {t.auswaehlen}
          </button>
        )}
      </div>
    </div>
  );
}
