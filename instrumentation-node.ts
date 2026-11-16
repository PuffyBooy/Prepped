import { createHash } from "node:crypto";

/**
 * Takt für den Node.js-Server: ruft alle 5 Minuten /api/zeitplan auf (wartende Mails, Erinnerungen vor
 * Prüfungen und Abgaben, Aufräumen) – auch wenn gerade niemand die Seite benutzt. Gestartet von instrumentation.ts.
 */
export function taktStarten() {
  const schluessel = createHash("sha256").update(`prepped-zeitplan:${process.env.BETTER_AUTH_SECRET ?? ""}`).digest("hex");
  const port = process.env.PORT || "3000";
  const tick = () =>
    fetch(`http://127.0.0.1:${port}/api/zeitplan`, { headers: { "x-zeitplan": schluessel } }).catch(() => {
      /* Server noch nicht bereit – nächster Takt */
    });
  setTimeout(tick, 60_000).unref?.();
  setInterval(tick, 5 * 60_000).unref?.();
}
