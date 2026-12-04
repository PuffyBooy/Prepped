import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import http from "node:http";
import { sammlungAbholen, serverSuchen } from "./messen-node";

/**
 * Takt für den Node.js-Server: ruft alle 5 Minuten /api/zeitplan auf (wartende Mails, Erinnerungen vor
 * Prüfungen und Abgaben, Aufräumen) – auch wenn gerade niemand die Seite benutzt. Gestartet von instrumentation.ts.
 * Dazu alle 15 Sekunden /api/zeitplan?nur=jobs: die Warteschlange (Wiederholungen, Jobs nach einem Neustart) – und
 * dabei die gemessenen Antwortzeiten abliefern (messen-node.ts → lib/messung.ts).
 * Welche Arbeit der Takt anstößt, hängt von PREPPED_ROLLE ab (lib/job-einstellungen.ts): Auf der Seite (web) liefert er nur
 * Messwerte ab, im Worker arbeitet er Jobs und Zeitplan ab. Der Worker wird zusätzlich sofort geweckt (workerWecken).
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
  if ((process.env.PREPPED_ROLLE ?? "").trim().toLowerCase() === "worker") workerWecken(port, schluessel);
}

/**
 * Worker: lauscht mit einer eigenen Datenbank-Verbindung auf pg_notify('prepped_jobs') (lib/jobs.ts → anstossen) und
 * arbeitet dann sofort ab, statt bis zum nächsten 15-Sekunden-Takt zu warten. Bricht die Verbindung ab: nach 10 s neu.
 */
function workerWecken(port: string, schluessel: string) {
  let bald: ReturnType<typeof setTimeout> | null = null;
  const abarbeiten = () => {
    // mehrere Meldungen kurz hintereinander → einmal abarbeiten
    if (bald) return;
    bald = setTimeout(() => {
      bald = null;
      void fetch(`http://127.0.0.1:${port}/api/zeitplan?nur=jobs`, { headers: { "x-zeitplan": schluessel } }).catch(() => {});
    }, 300);
  };
  const verbinden = async () => {
    const { Client } = await import("pg");
    const c = new Client({ connectionString: process.env.DATABASE_URL });
    let weg = false;
    const neu = (e?: unknown) => {
      if (weg) return;
      weg = true;
      if (e) console.warn("[worker] Verbindung zum Wecken unterbrochen:", e instanceof Error ? e.message : e);
      void c.end().catch(() => {});
      setTimeout(() => void verbinden(), 10_000).unref?.();
    };
    c.on("error", neu);
    c.on("end", () => neu());
    c.on("notification", abarbeiten);
    try {
      await c.connect();
      await c.query("listen prepped_jobs");
      console.log("[worker] wartet auf neue Jobs (listen prepped_jobs)");
      abarbeiten();
    } catch (e) {
      neu(e);
    }
  };
  setTimeout(() => void verbinden(), 5_000).unref?.();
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

/**
 * DSN beim Start: SENTRY_DSN aus der Umgebung (SENTRY_DSN=aus = abgeschaltet), sonst der im Admin eingetragene.
 * Den aus der Datenbank liest ein kurzer eigener Prozess: lüde dieser Prozess das Datenbank-Modul (pg) schon vor dem
 * SDK, könnte Sentry die Abfragen nicht mehr messen. Klappt es nicht (Datenbank noch nicht da), startet das SDK nicht –
 * Fehler meldet dann lib/fehler-sammler.ts selbst, Leistungsdaten gibt es ab dem nächsten Start.
 */
export async function dsnBeimStart(): Promise<string> {
  const env = process.env.SENTRY_DSN?.trim();
  if (env) return /^(aus|off|false|0)$/i.test(env) ? "" : env;
  if (!process.env.DATABASE_URL) return "";
  const code =
    'const{Client}=require("pg");const c=new Client({connectionString:process.env.DATABASE_URL});' +
    "c.connect().then(()=>c.query(\"select wert from einstellung where schluessel='fehler_sammler_dsn'\"))" +
    '.then((r)=>{process.stdout.write(String(r.rows[0]?.wert??""));return c.end()}).catch(()=>process.exit(0))';
  return new Promise((fertig) => {
    execFile(process.execPath, ["-e", code], { timeout: 10_000, cwd: process.cwd(), env: { PATH: process.env.PATH, DATABASE_URL: process.env.DATABASE_URL } as unknown as NodeJS.ProcessEnv }, (fehler: Error | null, aus: string) =>
      fertig(fehler ? "" : String(aus).trim()),
    );
  });
}
