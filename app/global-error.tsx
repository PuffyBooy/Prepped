"use client";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { HEUTE_TEXTE } from "./heute-texte";
import { fehlerSenden } from "@/components/FehlerMelder";

/**
 * Letztes Netz: ein Fehler im Grundgerüst der Seite (Layout). Ersetzt die ganze Seite, darum mit eigenem <html>.
 * Keine Details – nur eine allgemeine Meldung und die Fehler-Nr.; alles andere steht im Server-Log (instrumentation.ts).
 */
export default function GlobalerFehler({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Kein Layout, kein SprachKontext: Sprache der Seite, die gerade da war (<html lang>), am Server Deutsch
  const sprache = useSyncExternalStore(
    () => () => {},
    () => (document.documentElement.lang === "en" ? "en" : "de"),
    () => "de" as const,
  );
  const t = HEUTE_TEXTE[sprache].fehler;
  // Fehler im Browser (ohne digest) an den Fehler-Sammler; Server-Fehler meldet der Server selbst
  useEffect(() => {
    if (!error.digest) fehlerSenden(error);
  }, [error]);
  return (
    <html lang={sprache}>
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f2f2ec", color: "#111111", margin: 0 }}>
        <main style={{ maxWidth: 520, margin: "15vh auto", padding: 24 }}>
          <h1 style={{ fontSize: 26 }}>{t.titel}</h1>
          <p>{t.globalText}</p>
          {error.digest && <p style={{ fontFamily: "monospace", fontSize: 13, opacity: 0.7 }}>{t.nr} {error.digest}</p>}
          <p style={{ display: "flex", gap: 12 }}>
            <button type="button" onClick={() => reset()} style={{ padding: "10px 16px", borderRadius: 10, border: 0, background: "#111111", color: "#c6f432", fontWeight: 700 }}>
              {t.nochmal}
            </button>
            <Link href="/" style={{ padding: "10px 16px", color: "inherit" }}>
              {t.startseite}
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
