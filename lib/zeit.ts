/** Hilfsfunktionen für Datum und Uhrzeit in österreichischer Zeit. */

export const ZEITZONE = "Europe/Vienna";

/** Heutiges Datum in Wien als "JJJJ-MM-TT" (damit das Tageslimit um Mitternacht bei uns zurückspringt). */
export function heuteInWien(jetzt: Date = new Date()): string {
  // "sv-SE" liefert praktischerweise genau das Format JJJJ-MM-TT
  return jetzt.toLocaleDateString("sv-SE", { timeZone: ZEITZONE });
}

/** Der 1. des nächsten Monats (Wiener Zeit), ausgeschrieben, z. B. „1. Jänner“ – wann monatliche Grenzen neu starten. */
export function ersterNaechsterMonat(intl = "de-AT", jetzt: Date = new Date()): string {
  const [j, m] = heuteInWien(jetzt).split("-").map(Number);
  return new Date(Date.UTC(j, m, 1, 12)).toLocaleDateString(intl, { day: "numeric", month: "long", timeZone: "UTC" });
}

/**
 * Kalendertage von heute bis zum Tag von `ziel` in Wiener Zeit (0 = heute, 1 = morgen, negativ = vorbei).
 * Verglichen werden die Kalendertage, nicht der 24-Stunden-Abstand: Frist 1.1. 21:03 ist am 30.12. um 21:05 „übermorgen“
 * (2), obwohl nur 47 Stunden dazwischen liegen. Über Jahreswechsel und Zeitumstellung stabil, weil nur Daten zählen.
 */
export function kalendertageBis(ziel: Date, jetzt: Date = new Date()): number {
  const tag = (d: Date) => Date.parse(`${heuteInWien(d)}T00:00:00Z`);
  return Math.round((tag(ziel) - tag(jetzt)) / 86_400_000);
}

/** Datum schön auf Deutsch, z. B. "5. Nov. 2026". */
export function datumKurz(wert: Date | string | null | undefined): string {
  if (!wert) return "–";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString("de-AT", { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
}

/** Datum mit Uhrzeit, z. B. "5. Nov. 2026, 14:03". */
export function datumMitZeit(wert: Date | string | null | undefined): string {
  if (!wert) return "nie";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  return d.toLocaleString("de-AT", {
    timeZone: ZEITZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Versatz der Wiener Zeit gegenüber UTC zu einem Zeitpunkt (in ms, z. B. +1 h im Winter). */
function wienVersatz(ms: number) {
  const s = new Date(ms).toLocaleString("sv-SE", { timeZone: ZEITZONE }).replace(" ", "T");
  return Date.parse(`${s}Z`) - ms;
}

/** Eingabe aus <input type="datetime-local"> ("2026-11-20T23:59", gemeint in Wien) → Date. */
export function wienZuDate(lokal: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(lokal);
  if (!m) return null;
  const alsUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // zweimal, damit es auch an den Tagen der Zeitumstellung stimmt
  const t = alsUtc - wienVersatz(alsUtc - wienVersatz(alsUtc));
  return Number.isNaN(t) ? null : new Date(t);
}

/** Date → Wert für <input type="datetime-local"> in Wiener Zeit. */
export function dateZuWienEingabe(d: Date | null | undefined): string {
  if (!d) return "";
  return d.toLocaleString("sv-SE", { timeZone: ZEITZONE }).replace(" ", "T").slice(0, 16);
}
