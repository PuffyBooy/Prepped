/**
 * Lärm-Filter für den Fehler-Sammler (Sentry) – läuft im Browser (lib/sentry-browser.ts), im Tunnel (/api/fehler) und am
 * Server (lib/sentry-server.ts). Weg kommt, was nicht von Prepped stammt oder kein Fehler ist:
 *  - Code, den In-App-Browser (Snapchat, Instagram, TikTok, Facebook …) oder Browser-Erweiterungen in die Seite spritzen
 *  - „ResizeObserver loop …“ (harmlose Browser-Warnung), abgebrochene Anfragen/Navigationen (AbortError)
 *  - Netzwerk-Fehler, solange das Gerät offline ist (Prepped als App/PWA)
 *  - NEXT_REDIRECT / NEXT_NOT_FOUND / NEXT_HTTP_ERROR_FALLBACK: Weiterleitungen und 404 von Next.js, keine Fehler
 */

/** Spuren eingespritzten Codes (In-App-Browser, Erweiterungen) in Meldung oder Stacktrace */
export const FREMD =
  /SCDynimacBridge|WebViewJavascriptBridge|__gCrWeb|_AutofillCallbackHandler|instantSearchSDKJSBridge|zaloJSV2|ucapi|webkit\.messageHandlers|TTJSBridge|FBNav|IABMobile|Can't find variable: (gmo|_pcmBridgeCallbackHandler)|(?:chrome|moz|safari(?:-web)?|ms-browser)-extension:\/\/|webkit-masked-url:|__firefox__|\bgCrWeb\b|zaloJS|bytedance:\/\//;

/** an Sentry als ignoreErrors (Meldungstext, Teilstring oder Muster) */
export const IGNORIEREN: (string | RegExp)[] = [
  /ResizeObserver loop/,
  /^AbortError\b/,
  "The operation was aborted",
  "signal is aborted without reason",
  "The user aborted a request",
  "Fetch is aborted",
  /NEXT_REDIRECT/,
  /NEXT_NOT_FOUND/,
  /NEXT_HTTP_ERROR_FALLBACK/,
  "Script error.",
  /^Non-Error promise rejection captured with value: (undefined|null)$/,
];

const NETZ = /^(Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed|Network request failed|The Internet connection appears to be offline\.?|The network connection was lost\.?|Netzwerkverbindung|cancelled|Importing a module script failed\.?|Failed to fetch dynamically imported module.*|Loading chunk .* failed.*|ChunkLoadError.*)$/i;

type Rahmen = { filename?: string; abs_path?: string; function?: string };
type Wert = { type?: string; value?: string; stacktrace?: { frames?: Rahmen[] } };
type Ereignis = { message?: unknown; exception?: { values?: Wert[] } };

/** true = Lärm, nicht melden. `offline`: das Gerät hat gerade keine Verbindung (nur im Browser bekannt). */
export function istLaerm(e: Ereignis, offline = false): boolean {
  const werte = e.exception?.values ?? [];
  for (const w of werte) {
    const text = `${w.type ?? ""}: ${w.value ?? ""}`;
    if (FREMD.test(text)) return true;
    if (w.type === "AbortError") return true;
    if (offline && NETZ.test(w.value ?? "")) return true;
    for (const r of w.stacktrace?.frames ?? []) if (FREMD.test(`${r.filename ?? ""} ${r.abs_path ?? ""} ${r.function ?? ""}`)) return true;
  }
  if (typeof e.message === "string" && FREMD.test(e.message)) return true;
  return false;
}

/**
 * Was das SDK selbst sammeln darf (Browser und Server): fast nichts. Keine automatischen Personendaten (IP), keine
 * Cookies, keine Kopfzeilen außer dem Browser, keine Inhalte von Anfragen/Antworten, keine Abfrage-Teile von Adressen,
 * keine Werte aus Datenbank-Abfragen (nur die Abfrage mit Platzhaltern), keine Variablen aus dem Stacktrace.
 */
export const DATEN_SAMMELN = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: { allow: ["user-agent"] }, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
} satisfies NonNullable<NonNullable<Parameters<typeof import("@sentry/nextjs").init>[0]>["dataCollection"]>;
