/**
 * Läuft einmal beim Start des Servers und startet den Takt für regelmäßige Arbeiten (siehe instrumentation-node.ts).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { taktStarten } = await import("./instrumentation-node");
    taktStarten();
  }
}
