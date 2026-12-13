import * as Sentry from "@sentry/nextjs";
import { wahlLesen, COOKIE_WAHL } from "@/lib/cookie-wahl";
import type { BrowserKonfig } from "@/lib/fehler-sammler";
import { DATEN_SAMMELN, IGNORIEREN, istLaerm } from "@/lib/sentry-filter";

/**
 * Fehler-Sammler im Browser (Sentry-SDK). Wird von instrumentation-client.ts NUR nachgeladen, wenn ein DSN eingetragen ist –
 * sonst kostet es keinen Code. Alles geht über den Tunnel /api/fehler (eigene Adresse; der Server säubert und reicht weiter).
 *
 *  - Fehler: unbehandelte Fehler und Promise-Ablehnungen, Fehlerseiten (app/error.tsx über fehlerSenden) – immer
 *    (berechtigtes Interesse), aber OHNE Sitzung: ohne Einwilligung kein Session-Tracking (Release Health).
 *  - NUR mit Einwilligung „Statistik“ (Cookie-Banner, § 165 Abs. 3 TKG):
 *    - Sitzungen (Release Health, Integration „BrowserSession“)
 *    - Leistungsdaten (Anteil im Admin, Standard 10 %): Seitenladen und Navigationen mit Web Vitals (LCP, INP, CLS, TTFB)
 *    - Session-Replay, alle Texte und Eingaben maskiert, Bilder/Videos blockiert, keine Netzwerk-Inhalte. Der Replay-Code
 *      wird erst geladen, wenn diese Sitzung aufgenommen werden könnte.
 *    Entscheidend ist die Wahl beim Laden der Seite; wird „Statistik“ später zurückgezogen, gehen ab sofort keine
 *    Leistungsdaten mehr raus (beforeSendTransaction), Sitzung und Replay enden mit dem nächsten Seitenaufruf.
 */

type Fenster = Window & {
  __preppedFehler?: { melden: (e: unknown, nummer?: string) => void; nutzer: (kennung: string | null, rolle?: string) => void };
  __preppedFehlerWarte?: { e: unknown; nummer?: string }[];
  __preppedFehlerNutzer?: { kennung: string | null; rolle?: string };
  __fehlerSammler?: boolean;
};

export function starten(k: BrowserKonfig) {
  const w = window as Fenster;
  if (w.__preppedFehler) return;
  let gesendet = 0;
  const statistik = statistikErlaubt();
  const replay = replayModus(k);
  Sentry.init({
    dsn: k.dsn,
    tunnel: "/api/fehler",
    environment: k.umgebung,
    release: k.release,
    dataCollection: DATEN_SAMMELN,
    sendClientReports: false,
    // Ladezeiten nur mit Einwilligung „Statistik“
    tracesSampleRate: statistik ? k.leistung / 100 : 0,
    // Replay ist schon ausgewürfelt (replayModus); greift nur, wenn unten die Replay-Integration dazukommt
    replaysSessionSampleRate: replay === "ganz" ? 1 : 0,
    replaysOnErrorSampleRate: replay === "fehler" ? 1 : 0,
    ignoreErrors: IGNORIEREN,
    // nur Fehler aus Prepped-Code (eigene Adresse), nicht aus fremden Skripten
    allowUrls: [location.origin, /^\/_next\//],
    // Ohne Einwilligung „Statistik“: weder Sitzungen (BrowserSession) noch Ladezeiten (BrowserTracing) – nur Fehler
    integrations: (standard) => [
      ...standard.filter((i) => i.name !== "BrowserTracing" && (statistik || i.name !== "BrowserSession")),
      ...(statistik
        ? [
            Sentry.browserTracingIntegration({
              // Ressourcen (Bilder, Schriften) einzeln wären viel Lärm; Ladezeit der Seite und Web Vitals reichen
              ignoreResourceSpans: ["resource.img", "resource.other", "resource.link"],
              enableLongAnimationFrame: true,
              enableInp: true,
            }),
          ]
        : []),
    ],
    initialScope: { tags: { quelle: "browser" } },
    beforeBreadcrumb: (b) => (b.category === "console" && b.level !== "error" && b.level !== "warning" ? null : b),
    // Einwilligung inzwischen zurückgezogen: keine Leistungsdaten mehr
    beforeSendTransaction: (e) => (statistikErlaubt() ? e : null),
    beforeSend: (e) => {
      if (istLaerm(e, typeof navigator !== "undefined" && navigator.onLine === false)) return null;
      // höchstens 20 Fehler pro Seite (Endlosschleifen)
      if (++gesendet > 20) return null;
      e.tags = { ...e.tags, seite: location.pathname };
      return e;
    },
  });
  w.__preppedFehler = {
    melden: (e, nummer) => Sentry.withScope((s) => (nummer && s.setTag("fehler_nr", nummer), Sentry.captureException(e))),
    nutzer: (kennung, rolle) => {
      Sentry.setUser(kennung ? { id: kennung } : null);
      Sentry.setTag("rolle", rolle ?? "gast");
    },
  };
  if (w.__preppedFehlerNutzer) w.__preppedFehler.nutzer(w.__preppedFehlerNutzer.kennung, w.__preppedFehlerNutzer.rolle);
  for (const x of w.__preppedFehlerWarte?.splice(0) ?? []) w.__preppedFehler.melden(x.e, x.nummer);
  w.__fehlerSammler = true;
  // Replay-Code (~größter Teil des SDK) erst jetzt und nur für ausgewürfelte Sitzungen laden
  if (replay !== "nein") void import("@/lib/sentry-replay").then((m) => m.replayDazu()).catch(() => {});
}

/** Einwilligung „Statistik“ im Cookie-Banner (lib/cookie-wahl.ts) */
function statistikErlaubt(): boolean {
  return Boolean(wahlLesen(document.cookie.split("; ").find((c) => c.startsWith(COOKIE_WAHL + "="))?.slice(COOKIE_WAHL.length + 1))?.statistik);
}

/**
 * Session-Replay: nur mit Einwilligung „Statistik“; pro Browser-Sitzung einmal ausgewürfelt (sessionStorage):
 * „ganz“ (ganze Sitzung), „fehler“ (nur die Zeit vor einem Fehler) oder „nein“.
 */
function replayModus(k: BrowserKonfig): "ganz" | "fehler" | "nein" {
  if (!statistikErlaubt() || (k.replay <= 0 && k.replayFehler <= 0)) return "nein";
  let modus: string | null = null;
  try {
    modus = sessionStorage.getItem("prepped_replay");
  } catch {
    /* privat: jedes Mal neu würfeln */
  }
  if (modus !== "ganz" && modus !== "fehler" && modus !== "nein") {
    const z = Math.random() * 100;
    modus = z < k.replay ? "ganz" : z < k.replay + k.replayFehler ? "fehler" : "nein";
    try {
      sessionStorage.setItem("prepped_replay", modus);
    } catch {
      /* egal */
    }
  }
  return modus as "ganz" | "fehler" | "nein";
}

/** aus instrumentation-client.ts: Beginn einer Navigation in der App */
export function navigationStart(href: string, art: string) {
  Sentry.captureRouterTransitionStart(href, art);
}
