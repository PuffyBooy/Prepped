/**
 * Cookie-Einwilligung (läuft im Browser und am Server).
 * Cookie „prepped_cookies“, z. B. „2.s1.c0“: Version 2, Statistik ja, Schneller laden nein.
 * Version 2 (11.12.2026): „Statistik“ umfasst jetzt auch die Nutzungsmessung mit PostHog (lib/nutzung.ts). Wer in
 * Version 1 „Statistik ja“ gesagt hat, wird neu gefragt; ein „nein“ aus Version 1 gilt weiter.
 * Technisch nötige Cookies (Login, Hell/Dunkel) brauchen keine Einwilligung.
 */
export const COOKIE_WAHL = "prepped_cookies";
export const BESUCHER_COOKIE = "prepped_besucher";
export type CookieWahl = { statistik: boolean; cache: boolean };

export function wahlLesen(wert: string | undefined | null): CookieWahl | null {
  const m = /^([12])\.s([01])\.c([01])$/.exec(wert ?? "");
  if (!m) return null;
  // alte Einwilligung zu „Statistik“ deckt die neue Messung nicht ab → neu fragen
  if (m[1] === "1" && m[2] === "1") return null;
  return { statistik: m[2] === "1", cache: m[3] === "1" };
}

/** Ereignis im Browser, wenn die Wahl gespeichert wurde (detail: CookieWahl) – components/NutzungMessen.tsx hört zu */
export const COOKIE_GEAENDERT = "prepped-cookies-geaendert";

export function wahlText(w: CookieWahl) {
  return `2.s${w.statistik ? 1 : 0}.c${w.cache ? 1 : 0}`;
}
