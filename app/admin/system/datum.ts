import { datumKurz, datumMitZeit, ZEITZONE } from "@/lib/zeit";
import { SPRACHEN, type Sprache } from "@/lib/sprache";

/** Wie datumMitZeit/datumKurz aus lib/zeit.ts, aber in der Sprache der Seite (Deutsch: genau wie dort). */
export function datumMitZeitIn(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de") return datumMitZeit(wert);
  if (!wert) return "never";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  return d.toLocaleString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function datumKurzIn(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de") return datumKurz(wert);
  if (!wert) return "–";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
}
