import { ARTIKEL } from "@/lib/ratgeber";
import { basis } from "@/lib/suchmaschinen";

/**
 * Öffentliche Seiten, die in Suchmaschinen auftauchen dürfen (die tragen „index“, siehe lib/suchmaschinen.ts).
 * Eine Liste für app/sitemap.ts UND für IndexNow (lib/indexnow.ts) – so melden beide dieselben Adressen.
 * Ohne Datenbank und ohne Next.js-Anfrage: ob die Demo an ist, sagt der Aufrufer (lib/oeffentlich.ts demoAn).
 */
const SEITEN: { pfad: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number; nurMitDemo?: boolean }[] = [
  { pfad: "/", changeFrequency: "weekly", priority: 1 },
  { pfad: "/preise", changeFrequency: "monthly", priority: 0.9 },
  { pfad: "/funktionen", changeFrequency: "monthly", priority: 0.8 },
  { pfad: "/so-funktionierts", changeFrequency: "monthly", priority: 0.8 },
  { pfad: "/fuer-schulen", changeFrequency: "monthly", priority: 0.8 },
  { pfad: "/demo", changeFrequency: "monthly", priority: 0.8, nurMitDemo: true },
  { pfad: "/demo/rundgang", changeFrequency: "monthly", priority: 0.7, nurMitDemo: true },
  { pfad: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { pfad: "/ratgeber", changeFrequency: "weekly", priority: 0.7 },
  // Matura-Countdown (app/ratgeber/matura-countdown): Tageszahlen ändern sich täglich, Termine selten
  { pfad: "/ratgeber/matura-countdown", changeFrequency: "weekly", priority: 0.7 },
  { pfad: "/schulen", changeFrequency: "monthly", priority: 0.6 },
  { pfad: "/hilfe", changeFrequency: "weekly", priority: 0.6 },
  { pfad: "/kontakt", changeFrequency: "yearly", priority: 0.4 },
  { pfad: "/presse", changeFrequency: "yearly", priority: 0.3 },
  { pfad: "/datenschutz", changeFrequency: "yearly", priority: 0.2 },
  { pfad: "/impressum", changeFrequency: "yearly", priority: 0.2 },
  { pfad: "/nutzungsbedingungen", changeFrequency: "yearly", priority: 0.2 },
];

export type SitemapEintrag = {
  url: string;
  /** Datum der letzten inhaltlichen Änderung (JJJJ-MM-TT), nur wo bekannt (Ratgeber) */
  lastModified?: string;
  changeFrequency: "weekly" | "monthly" | "yearly";
  priority: number;
};

/** Alle öffentlichen Adressen mit voller URL (Basis aus BETTER_AUTH_URL); Demo-Seiten nur, wenn die Demo an ist */
export function sitemapEintraege(demo: boolean): SitemapEintrag[] {
  const seiten = SEITEN.filter((s) => demo || !s.nurMitDemo).map((s) => ({ url: basis() + (s.pfad === "/" ? "" : s.pfad), changeFrequency: s.changeFrequency, priority: s.priority }));
  // Ratgeber-Artikel (lib/ratgeber): Datum der letzten inhaltlichen Prüfung als lastModified
  const artikel = ARTIKEL.map((a) => ({ url: `${basis()}/ratgeber/${a.slug}`, lastModified: a.aktualisiert, changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...seiten, ...artikel];
}
