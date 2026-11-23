import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";

/**
 * Lückenlose Sicherung aus Sicht der App (die Arbeit macht scripts/sicherung.sh am Server):
 * Aufträge für den Server liegen als Dateien im Upload-Ordner, server-pflege.sh holt sie alle 2 Minuten ab.
 */

const ZURUECK = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".zurueck-auftrag");
const RESTIC_JETZT = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".restic-jetzt");

/** „2026-11-23 13:31:00+00“ – so liest es scripts/sicherung.sh (und PostgreSQL als recovery_target_time) */
export function zeitpunktText(d: Date) {
  return `${d.toISOString().slice(0, 19).replace("T", " ")}+00`;
}

/** Datenbank auf einen Zeitpunkt zurücksetzen lassen (der Server macht vorher eine Sicherheitskopie) */
export async function zurueckAnfordern(d: Date) {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(ZURUECK, zeitpunktText(d));
}

export async function zurueckAngefordert(): Promise<{ zeit: string; seit: Date } | null> {
  try {
    const [text, info] = await Promise.all([fs.readFile(ZURUECK, "utf8"), fs.stat(ZURUECK)]);
    return { zeit: text.trim(), seit: info.mtime };
  } catch {
    return null;
  }
}

export async function zurueckAbbrechen() {
  await fs.rm(ZURUECK, { force: true });
}

/** Verschlüsselte Sicherung beim nächsten Lauf (statt erst nach einer Stunde) */
export async function resticJetzt() {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(RESTIC_JETZT, new Date().toISOString());
}

export async function resticAngefordert() {
  return fs
    .stat(RESTIC_JETZT)
    .then((s) => s.mtime)
    .catch(() => null);
}

/**
 * Datum + Uhrzeit aus dem Formular (österreichische Zeit, „2026-11-23T14:31“) → Date.
 * Sommer-/Winterzeit wird über Intl richtig berücksichtigt.
 */
export function wienerZeitLesen(text: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const [j, mo, t, h, mi] = m.slice(1).map(Number);
  // erst als UTC annehmen, dann um den Wiener Versatz zu diesem Zeitpunkt verschieben
  const alsUtc = Date.UTC(j, mo - 1, t, h, mi);
  const teile = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(alsUtc));
  const w = (typ: string) => Number(teile.find((x) => x.type === typ)?.value);
  const wienAlsUtc = Date.UTC(w("year"), w("month") - 1, w("day"), w("hour"), w("minute"));
  const d = new Date(alsUtc - (wienAlsUtc - alsUtc));
  return Number.isNaN(d.getTime()) ? null : d;
}
