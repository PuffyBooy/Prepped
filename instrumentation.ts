/**
 * Läuft einmal beim Start des Servers und startet den Takt für regelmäßige Arbeiten (siehe instrumentation-node.ts).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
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
  anfrage: { path: string; method: string },
  kontext: { routerKind: string; routePath: string; routeType: string },
) {
  const digest = (fehler as { digest?: string } | null)?.digest ?? "-";
  // Pfad ohne Abfrage-Teil: darin könnten Tokens stehen (z. B. Passwort-Links)
  console.error(`[fehler ${digest}] ${anfrage.method} ${anfrage.path.split("?")[0]} (${kontext.routeType} ${kontext.routePath}):`, fehler);
  // auch ins Admin-Protokoll, damit der Admin die Fehler-Nr. dort findet
  if (process.env.NEXT_RUNTIME === "nodejs" && digest !== "-") {
    void import("./lib/fehler")
      .then(({ fehlerProtokollieren }) => fehlerProtokollieren(digest, `${anfrage.method} ${kontext.routePath}`, fehler))
      .catch(() => {});
  }
}
