/**
 * Cookie-Einwilligung (läuft im Browser und am Server).
 * Cookie „prepped_cookies“, z. B. „3.s1.c0“: Version 3, Statistik ja, Schneller laden nein.
 * Version 2 (11.12.2026): „Statistik“ umfasst jetzt auch die Nutzungsmessung mit PostHog (lib/nutzung.ts).
 * Version 3 (14.12.2026): „Statistik“ umfasst auch Sitzungen und Ladezeiten beim Fehler-Dienst im Browser
 * (lib/sentry-browser.ts; ohne Einwilligung gehen nur Fehlerberichte raus).
 * Wer in einer älteren Version „Statistik ja“ gesagt hat, wird neu gefragt; ein „nein“ gilt weiter.
 * Technisch nötige Cookies (Login, Hell/Dunkel) brauchen keine Einwilligung.
 */
export const COOKIE_WAHL = "prepped_cookies";
export const BESUCHER_COOKIE = "prepped_besucher";
export type CookieWahl = { statistik: boolean; cache: boolean };
/** Aktuelle Fassung der Einwilligung (siehe oben) */
const WAHL_VERSION = "3";

export function wahlLesen(wert: string | undefined | null): CookieWahl | null {
  const m = /^([123])\.s([01])\.c([01])$/.exec(wert ?? "");
  if (!m) return null;
  // alte Einwilligung zu „Statistik“ deckt die neue Messung nicht ab → neu fragen
  if (m[1] !== WAHL_VERSION && m[2] === "1") return null;
  return { statistik: m[2] === "1", cache: m[3] === "1" };
}

/** Ereignis im Browser, wenn die Wahl gespeichert wurde (detail: CookieWahl) – components/NutzungMessen.tsx hört zu */
export const COOKIE_GEAENDERT = "prepped-cookies-geaendert";

export function wahlText(w: CookieWahl) {
  return `${WAHL_VERSION}.s${w.statistik ? 1 : 0}.c${w.cache ? 1 : 0}`;
}
