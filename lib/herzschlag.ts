import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";

/**
 * Überwachung von außen (Admin → Server → Überwachung): Prepped meldet sich alle 5 Minuten bei einem Dienst wie
 * UptimeRobot oder Better Stack („Heartbeat“/„Cron-Monitor“). Bleibt die Meldung aus – Server aus, Datenbank weg,
 * Zeitplan hängt –, schickt DER Dienst eine Mail oder Push-Nachricht. Das kann Prepped selbst nicht, wenn es steht.
 * Zusätzlich sollte der Dienst https://<domain>/api/gesund abfragen (Seite erreichbar, Datenbank antwortet).
 * Es wird nur die Adresse aufgerufen, ohne Daten.
 */
const SCHLUESSEL = "herzschlag_url";

export async function herzschlagUrlLesen(): Promise<string> {
  return (await lesen(SCHLUESSEL)) ?? "";
}

/** Nur https-Adressen; leer = aus. Gibt einen Fehlertext zurück oder null. */
export async function herzschlagUrlSpeichern(roh: string): Promise<string | null> {
  const url = roh.trim();
  if (url) {
    let u: URL;
    try {
      u = new URL(url);
    } catch {
      return "Das ist keine gültige Adresse.";
    }
    if (u.protocol !== "https:") return "Die Adresse muss mit https:// beginnen.";
    if (url.length > 500) return "Die Adresse ist zu lang.";
  }
  await schreiben(SCHLUESSEL, url);
  return null;
}

/** Einmal melden. Gibt zurück, ob der Dienst geantwortet hat (null = keine Adresse eingetragen). */
export async function herzschlagSenden(): Promise<{ ok: boolean; status: number } | null> {
  const url = await herzschlagUrlLesen();
  if (!url) return null;
  try {
    const r = await fetch(url, { method: "GET", cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(10_000) });
    return { ok: r.ok, status: r.status };
  } catch {
    return { ok: false, status: 0 };
  }
}
