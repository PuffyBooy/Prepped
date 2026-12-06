/**
 * Läuft im Browser vor dem Start der App. Fehler-Sammler (Sentry): Ist im Admin ein DSN eingetragen, steht die
 * Einstellung im <meta name="prepped-fehler"> (app/layout.tsx) – dann wird das SDK nachgeladen (lib/sentry-browser.ts).
 * Ohne DSN bleibt es bei diesen paar Zeilen: kein Sentry-Code im Browser.
 */
type Laden = typeof import("./lib/sentry-browser");
let sdk: Promise<Laden> | null = null;
let routerStart: ((href: string, art: string) => void) | null = null;

function starten() {
  try {
    const roh = document.querySelector('meta[name="prepped-fehler"]')?.getAttribute("content");
    if (!roh || sdk) return Boolean(roh);
    const konfig = JSON.parse(roh);
    sdk = import("./lib/sentry-browser");
    void sdk.then((m) => {
      m.starten(konfig);
      routerStart = m.navigationStart;
    });
    return true;
  } catch {
    return true;
  }
}

if (typeof document !== "undefined" && !starten() && document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => starten(), { once: true });
}

/** Navigationen in der App (für Leistungsdaten: wie lange der Seitenwechsel dauert) */
export function onRouterTransitionStart(href: string, art: string) {
  routerStart?.(href, art);
}
