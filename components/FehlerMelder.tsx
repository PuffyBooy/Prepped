"use client";
import { useEffect } from "react";

/**
 * Fehler-Sammler im Browser – nur der kleine Teil, der in jeder Seite steckt. Das Sentry-SDK selbst lädt
 * instrumentation-client.ts nach (lib/sentry-browser.ts), wenn ein DSN eingetragen ist.
 */

type Fenster = Window & {
  __preppedFehler?: { melden: (e: unknown, nummer?: string) => void; nutzer: (kennung: string | null, rolle?: string) => void };
  __preppedFehlerWarte?: { e: unknown; nummer?: string }[];
  __preppedFehlerNutzer?: { kennung: string | null; rolle?: string };
};

/** Fehler melden (z. B. von der Fehlerseite app/error.tsx). Ist das SDK noch nicht geladen, wartet die Meldung kurz. */
export function fehlerSenden(e: unknown, nummer?: string) {
  try {
    const w = window as Fenster;
    if (w.__preppedFehler) w.__preppedFehler.melden(e, nummer);
    else if (document.querySelector('meta[name="prepped-fehler"]')) (w.__preppedFehlerWarte ??= []).push({ e, nummer });
  } catch {
    /* Melden darf nie selbst stören */
  }
}

/** Wer gerade angemeldet ist – nur als undurchsichtige Kennung (lib/fehler-sammler.ts nutzerKennung) und Rolle */
export default function FehlerMelder({ kennung, rolle }: { kennung: string | null; rolle?: string }) {
  useEffect(() => {
    const w = window as Fenster;
    w.__preppedFehlerNutzer = { kennung, rolle };
    w.__preppedFehler?.nutzer(kennung, rolle);
  }, [kennung, rolle]);
  return null;
}
