/** Hilfsfunktionen für Datum und Uhrzeit in österreichischer Zeit. */

export const ZEITZONE = "Europe/Vienna";

/** Heutiges Datum in Wien als "JJJJ-MM-TT" (damit das Tageslimit um Mitternacht bei uns zurückspringt). */
export function heuteInWien(jetzt: Date = new Date()): string {
  // "sv-SE" liefert praktischerweise genau das Format JJJJ-MM-TT
  return jetzt.toLocaleDateString("sv-SE", { timeZone: ZEITZONE });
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
