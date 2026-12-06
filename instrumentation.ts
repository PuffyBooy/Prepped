/**
 * Läuft einmal beim Start des Servers und startet den Takt für regelmäßige Arbeiten (siehe instrumentation-node.ts).
 * Zuerst – vor allem anderen, damit es die Datenbank-Abfragen (pg) mitmessen kann – das Sentry-SDK, falls ein
 * Fehler-Sammler eingetragen ist (lib/sentry-server.ts).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { dsnBeimStart } = await import("./instrumentation-node");
    const dsn = await dsnBeimStart();
    if (dsn) {
      try {
        const { starten } = await import("./lib/sentry-server");
        starten(dsn);
      } catch (e) {
        console.error("[fehler-sammler] Sentry konnte nicht starten:", e);
      }
    }
    const { taktStarten, langeUploadsErlauben } = await import("./instrumentation-node");
    const { anfragenMessen, externMessen } = await import("./messen-node");
    taktStarten();
    langeUploadsErlauben();
    // Überwachung: Antwortzeiten messen (Admin → Überwachung)
    anfragenMessen();
    externMessen(process.env.PORT || "3000");
  }
}

/**
 * Jeder unbehandelte Fehler beim Anzeigen einer Seite, in einer Server-Funktion oder Route: vollständig ins Server-Log
 * (docker compose logs app), mit der „digest“-Nummer, die der Nutzer auf der Fehlerseite als Fehler-Nr. sieht.
 * Der Browser selbst bekommt in Produktion nie Meldung oder Stacktrace – nur diese Nummer.
 */
export function onRequestError(
  fehler: unknown,
  anfrage: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  kontext: { routerKind: "Pages Router" | "App Router"; routePath: string; routeType: "render" | "route" | "action" | "proxy"; renderSource?: "react-server-components" | "react-server-components-payload" | "server-rendering"; revalidateReason: "on-demand" | "stale" | undefined },
) {
  const digest = (fehler as { digest?: string } | null)?.digest ?? "-";
  // Pfad ohne Abfrage-Teil: darin könnten Tokens stehen (z. B. Passwort-Links)
  console.error(`[fehler ${digest}] ${anfrage.method} ${anfrage.path.split("?")[0]} (${kontext.routeType} ${kontext.routePath}):`, fehler);
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Läuft das Sentry-SDK, meldet es den Fehler mit Anfrage und Route (die Fehler-Nr. als Tag)
  const sdk = (globalThis as { __preppedSentryServer?: unknown }).__preppedSentryServer;
  if (sdk) {
    void import("./lib/sentry-server")
      .then(({ anfrageFehler }) => anfrageFehler(fehler, anfrage, kontext, digest))
      .catch(() => {});
  }
  // auch ins Admin-Protokoll, damit der Admin die Fehler-Nr. dort findet
  if (digest !== "-") {
    void import("./lib/fehler")
      .then(({ fehlerProtokollieren }) => fehlerProtokollieren(digest, `${anfrage.method} ${kontext.routePath}`, fehler, !sdk))
      .catch(() => {});
  }
}
