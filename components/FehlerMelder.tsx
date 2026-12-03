"use client";
import { useEffect } from "react";

/** Fehler, die nicht von Prepped kommen: Code, den In-App-Browser (Snapchat, Instagram, TikTok, Facebook) oder
 *  Erweiterungen in die Seite spritzen – die landeten sonst als Lärm im Fehler-Sammler. */
const FREMD = /SCDynimacBridge|WebViewJavascriptBridge|__gCrWeb|_AutofillCallbackHandler|instantSearchSDKJSBridge|zaloJSV2|ucapi|webkit\.messageHandlers|TTJSBridge|FBNav|IABMobile|Can't find variable: (gmo|_pcmBridgeCallbackHandler)/;

/**
 * Meldet unerwartete Fehler im Browser an /api/fehler (→ Fehler-Sammler, lib/fehler-sammler.ts). Nur aktiv, wenn im
 * Admin ein Fehler-Sammler eingetragen ist. Schickt nur Art, Meldung, Stacktrace und Pfad – keine Eingaben.
 */
export function fehlerSenden(e: unknown, nummer?: string) {
  try {
    const f = e instanceof Error ? e : new Error(String(e));
    if (FREMD.test(`${f.message}\n${f.stack ?? ""}`)) return;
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
      // eingespritzter Code läuft „in der Seite“ (Datei = Seiten-Adresse, Zeile 1) statt aus /_next/ – auch weglassen
      if (ev.filename && !ev.filename.includes("/_next/") && ev.lineno <= 1 && !String(ev.error?.stack ?? "").includes("/_next/")) return;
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
