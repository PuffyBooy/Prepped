import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";
import type { JobArt } from "@/lib/jobs";

/**
 * Hintergrund-Arbeit: wer sie macht und wie viel davon (Admin → Einstellungen → Hintergrund).
 *
 * Rolle des Prozesses (Umgebungsvariable PREPPED_ROLLE, docker-compose.yml):
 * - „web“: zeigt nur die Seite. Jobs werden eingereiht (und der Worker geweckt), aber nicht hier abgearbeitet;
 *   auch der 5-Minuten-Zeitplan (Mails, Erinnerungen, Aufräumen, Alarme) läuft nicht hier.
 * - „worker“: eigener Container ohne Port – arbeitet die Jobs ab und führt den Zeitplan aus.
 * - leer: alles in einem Prozess (lokale Entwicklung, Tests, Testsystem).
 * So hängt die Seite nicht, wenn ein großes PDF oder Video verarbeitet wird, und der Zeitplan läuft genau an einer Stelle.
 */
export type ProzessRolle = "web" | "worker" | "";

export function prozessRolle(): ProzessRolle {
  const r = (process.env.PREPPED_ROLLE ?? "").trim().toLowerCase();
  return r === "web" || r === "worker" ? r : "";
}

/** Gesamtzahl gleichzeitiger Jobs. Auf dem Worker standardmäßig 2: ein langer Job (Video, großes PDF) blockiert so nicht den KI-Seitenbau – die CPU-Grenze des Workers (docker-compose) gilt für beide zusammen */
export const GESAMT = { min: 1, max: 4 } as const;
/** Zeitlimit je Job in Minuten */
export const MINUTEN = { min: 1, max: 24 * 60 } as const;

/** Zeitlimit je Art: 20 Minuten, lange Videos (Transkript, Verkleinern) dürfen 4 Stunden brauchen */
export const STANDARD_MINUTEN: Record<JobArt, number> = {
  ki_seite: 20,
  stoff_bau: 20,
  stoff_chat: 10,
  mitschrift_text: 20,
  gleich_dazu: 20,
  transkript: 240,
  pdf_auszug: 60,
  podcast: 60,
  bedeutung: 20,
  verkleinern: 240,
};

export type JobEinstellungen = { gesamt: number; minuten: Record<JobArt, number> };

const SCHLUESSEL = "job_konfig";
const LEBENSZEICHEN = "worker_lebenszeichen";
let cache: { zeit: number; e: JobEinstellungen } | null = null;

/** Vorgabe für „gleichzeitig“: mit eigenem Worker 2 (die Seite zeigt den Wert des Workers an), im Ein-Prozess-Betrieb wie bisher 4 */
export function standardGesamt() {
  return prozessRolle() === "" ? GESAMT.max : 2;
}

const begrenzen = (x: unknown, min: number, max: number, standard: number) =>
  typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : standard;

export async function jobEinstellungenLesen(): Promise<JobEinstellungen> {
  // kurz zwischengespeichert: wird bei jedem Abarbeiten gelesen; Änderungen im Admin gelten nach ≤ 5 s
  if (cache && Date.now() - cache.zeit < 5_000) return cache.e;
  let c: { gesamt?: unknown; minuten?: Record<string, unknown> } = {};
  try {
    const roh = await lesen(SCHLUESSEL);
    c = roh ? JSON.parse(roh) : {};
  } catch {}
  const minuten = Object.fromEntries(
    (Object.keys(STANDARD_MINUTEN) as JobArt[]).map((a) => [a, begrenzen(c.minuten?.[a], MINUTEN.min, MINUTEN.max, STANDARD_MINUTEN[a])]),
  ) as Record<JobArt, number>;
  const e: JobEinstellungen = { gesamt: begrenzen(c.gesamt, GESAMT.min, GESAMT.max, standardGesamt()), minuten };
  cache = { zeit: Date.now(), e };
  return e;
}

/** Speichern; `gesamt: null` = wieder die Vorgabe */
export async function jobEinstellungenSpeichern(e: { gesamt: number | null; minuten: Partial<Record<JobArt, number>> }) {
  const minuten = Object.fromEntries(
    (Object.keys(STANDARD_MINUTEN) as JobArt[]).map((a) => [a, begrenzen(e.minuten[a], MINUTEN.min, MINUTEN.max, STANDARD_MINUTEN[a])]),
  );
  await schreiben(SCHLUESSEL, JSON.stringify({ ...(e.gesamt === null ? {} : { gesamt: begrenzen(e.gesamt, GESAMT.min, GESAMT.max, standardGesamt()) }), minuten }));
  cache = null;
}

/** Wie lange ein Job dieser Art höchstens laufen darf (ms) */
export async function jobZeitlimitMs(art: JobArt) {
  try {
    return (await jobEinstellungenLesen()).minuten[art] * 60_000;
  } catch {
    return STANDARD_MINUTEN[art] * 60_000;
  }
}

/* ------------------------------ Lebenszeichen des Workers ------------------------------ */

let geschrieben = 0;
/** Worker (Takt alle 15 s): höchstens alle 30 Sekunden einen Zeitstempel in die Datenbank */
export async function lebenszeichenSchreiben() {
  if (Date.now() - geschrieben < 29_000) return;
  geschrieben = Date.now();
  await schreiben(LEBENSZEICHEN, new Date().toISOString());
}

/** ab so langer Stille gilt der Worker als ausgefallen */
export const STILL_MS = 5 * 60_000;

export type WorkerZustand = { rolle: ProzessRolle; zuletzt: Date | null; still: boolean; text: string };

/** Läuft der Worker? (Admin → Hintergrund, Hinweis im Admin, Alarm) */
export async function workerZustand(): Promise<WorkerZustand> {
  const rolle = prozessRolle();
  const roh = await lesen(LEBENSZEICHEN).catch(() => null);
  const zuletzt = roh && !Number.isNaN(Date.parse(roh)) ? new Date(roh) : null;
  const her = zuletzt ? Date.now() - zuletzt.getTime() : Infinity;
  // nur, wenn diese Seite wirklich einen Worker erwartet; frisch gestartet: dem Worker 5 Minuten Zeit geben
  const still = rolle === "web" && her > STILL_MS && (zuletzt !== null || process.uptime() * 1000 > STILL_MS);
  const min = Math.round(her / 60_000);
  const text =
    rolle === "" ? "Alles läuft in einem Prozess (PREPPED_ROLLE leer) – kein eigener Worker."
    : rolle === "worker" ? "Diese Seite läuft im Worker."
    : !zuletzt ? still ? "Der Worker hat sich noch nie gemeldet." : "Warte auf das erste Lebenszeichen des Workers …"
    : still ? `Seit ${min} min kein Lebenszeichen vom Worker.`
    : `Worker läuft (letztes Lebenszeichen vor ${Math.max(1, Math.round(her / 1000))} s).`;
  return { rolle, zuletzt, still, text };
}
