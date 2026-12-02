"use client";
import { useEffect } from "react";

/**
 * Meldet unerwartete Fehler im Browser an /api/fehler (→ Fehler-Sammler, lib/fehler-sammler.ts). Nur aktiv, wenn im
 * Admin ein Fehler-Sammler eingetragen ist. Schickt nur Art, Meldung, Stacktrace und Pfad – keine Eingaben.
 */
export function fehlerSenden(e: unknown, nummer?: string) {
  try {
    const f = e instanceof Error ? e : new Error(String(e));
    const daten = JSON.stringify({ art: f.name, text: f.message, stack: f.stack, pfad: location.pathname, nummer });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/fehler", new Blob([daten], { type: "application/json" }));
    else void fetch("/api/fehler", { method: "POST", body: daten, keepalive: true, headers: { "content-type": "application/json" } });
  } catch {
    /* Melden darf nie selbst stören */
  }
}

export default function FehlerMelder({ an }: { an: boolean }) {
  useEffect(() => {
    if (!an) return;
    let gesendet = 0;
    const melden = (e: unknown) => {
      if (++gesendet > 10) return; // höchstens 10 pro Seite
      fehlerSenden(e);
    };
    const fehler = (ev: ErrorEvent) => {
      // Fehler aus fremden Skripten (Browser-Erweiterungen) haben keine Details – weglassen
      if (!ev.error && (!ev.filename || ev.message === "Script error.")) return;
      melden(ev.error ?? new Error(ev.message));
    };
    const ablehnung = (ev: PromiseRejectionEvent) => melden(ev.reason);
    window.addEventListener("error", fehler);
    window.addEventListener("unhandledrejection", ablehnung);
    (window as unknown as { __fehlerSammler?: boolean }).__fehlerSammler = true;
    return () => {
      window.removeEventListener("error", fehler);
      window.removeEventListener("unhandledrejection", ablehnung);
    };
  }, [an]);
  return null;
}
