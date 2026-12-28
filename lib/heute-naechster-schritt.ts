/**
 * Schalter „heute_ruhiger“: der EINE nächste Schritt auf „Heute“ (Schüler:innen). Reine Logik ohne Datenbank.
 * Reihenfolge: Abgabe heute/morgen fällig → Prüfung in höchstens 7 Tagen → heute fällige Fehler → Weiterlernen.
 * Nichts davon → null (dann steht keine Karte da; Erste Schritte und die drei Kacheln reichen).
 */
export type SchrittEingabe = {
  /** nächste offene Abgabe mit Frist (Tage bis zur Frist, negativ = überfällig) */
  abgabe?: { titel: string; href: string; tage: number } | null;
  /** nächste Prüfung */
  pruefung?: { titel: string; fach: string; href: string; tage: number } | null;
  fehlerDran: number;
  zuletzt?: { thema: string; fach: string; href: string } | null;
};

export type Schritt = { art: "abgabe" | "pruefung" | "fehler" | "weiter"; href: string; daten: Record<string, string | number> };

export function naechsterSchritt(e: SchrittEingabe): Schritt | null {
  if (e.abgabe && e.abgabe.tage <= 1) return { art: "abgabe", href: e.abgabe.href, daten: { titel: e.abgabe.titel, tage: e.abgabe.tage } };
  if (e.pruefung && e.pruefung.tage >= 0 && e.pruefung.tage <= 7) return { art: "pruefung", href: e.pruefung.href, daten: { titel: e.pruefung.titel, fach: e.pruefung.fach, tage: e.pruefung.tage } };
  if (e.fehlerDran > 0) return { art: "fehler", href: "/uebungen/fehlerheft/training", daten: { n: e.fehlerDran } };
  if (e.zuletzt) return { art: "weiter", href: e.zuletzt.href, daten: { thema: e.zuletzt.thema, fach: e.zuletzt.fach } };
  return null;
}
