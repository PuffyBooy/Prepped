import { createHash } from "node:crypto";
import http from "node:http";
import { sammlungAbholen, serverSuchen } from "./messen-node";

/**
 * Takt für den Node.js-Server: ruft alle 5 Minuten /api/zeitplan auf (wartende Mails, Erinnerungen vor
 * Prüfungen und Abgaben, Aufräumen) – auch wenn gerade niemand die Seite benutzt. Gestartet von instrumentation.ts.
 * Dazu alle 15 Sekunden /api/zeitplan?nur=jobs: die Warteschlange (Wiederholungen, Jobs nach einem Neustart) – und
 * dabei die gemessenen Antwortzeiten abliefern (messen-node.ts → lib/messung.ts).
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
  const jobs = () => {
    serverSuchen();
    return fetch(`http://127.0.0.1:${port}/api/zeitplan?nur=jobs`, {
      method: "POST",
      headers: { "x-zeitplan": schluessel, "content-type": "application/json" },
      body: JSON.stringify(sammlungAbholen()),
    }).catch(() => {});
  };
  setTimeout(jobs, 10_000).unref?.();
  setInterval(jobs, 15_000).unref?.();
}

/**
 * Große Uploads (Videos bis 2 GB) brauchen bei langsamer Leitung länger als die 5 Minuten, die Node.js einer Anfrage
 * standardmäßig gibt (requestTimeout 300 s) – danach bräche der Upload mit 408 ab. Next.js legt seinen Server selbst an,
 * deshalb setzen wir die Grenze nachträglich (Node liest den Wert bei jeder Prüfung neu).
 */
export const UPLOAD_ZEIT_MS = 3 * 60 * 60_000;

export function langeUploadsErlauben() {
  let gemeldet = false;
  const setzen = () => {
    const griffe = (process as unknown as { _getActiveHandles?: () => unknown[] })._getActiveHandles?.() ?? [];
    for (const h of griffe) {
      if (h instanceof http.Server && h.requestTimeout !== 0 && h.requestTimeout < UPLOAD_ZEIT_MS) {
        h.requestTimeout = UPLOAD_ZEIT_MS;
        if (!gemeldet) console.log(`[upload] Zeitgrenze für Anfragen: ${UPLOAD_ZEIT_MS / 3_600_000} h (große Videos)`);
        gemeldet = true;
      }
    }
  };
  // der Server lauscht erst kurz nach dem Start – mehrmals versuchen
  for (const ms of [500, 3000, 15_000, 60_000]) setTimeout(setzen, ms).unref?.();
}
