/**
 * Cookie-Einwilligung (läuft im Browser und am Server).
 * Cookie „prepped_cookies“, z. B. „1.s1.c0“: Version 1, Statistik ja, Schneller laden nein.
 * Technisch nötige Cookies (Login, Hell/Dunkel) brauchen keine Einwilligung.
 */
export const COOKIE_WAHL = "prepped_cookies";
export const BESUCHER_COOKIE = "prepped_besucher";
export type CookieWahl = { statistik: boolean; cache: boolean };

export function wahlLesen(wert: string | undefined | null): CookieWahl | null {
  const m = /^1\.s([01])\.c([01])$/.exec(wert ?? "");
  return m ? { statistik: m[1] === "1", cache: m[2] === "1" } : null;
}

export function wahlText(w: CookieWahl) {
  return `1.s${w.statistik ? 1 : 0}.c${w.cache ? 1 : 0}`;
}
