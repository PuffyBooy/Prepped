import { ARTIKEL, ARTIKEL_EN, artikelFassungen } from "@/lib/ratgeber";
import { fassungen, SPRACH_CODES, type Sprache } from "@/lib/sprache";
import { basis, hreflang } from "@/lib/suchmaschinen";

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
  { pfad: "/fuer-eltern", changeFrequency: "monthly", priority: 0.7 },
  { pfad: "/demo", changeFrequency: "monthly", priority: 0.8, nurMitDemo: true },
  { pfad: "/demo/rundgang", changeFrequency: "monthly", priority: 0.7, nurMitDemo: true },
  { pfad: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { pfad: "/ratgeber", changeFrequency: "weekly", priority: 0.7 },
  // Matura-Countdown (app/ratgeber/matura-countdown): Tageszahlen ändern sich täglich, Termine selten
  { pfad: "/ratgeber/matura-countdown", changeFrequency: "weekly", priority: 0.7 },
  { pfad: "/notenrechner", changeFrequency: "monthly", priority: 0.6 },
  { pfad: "/schulen", changeFrequency: "monthly", priority: 0.6 },
  { pfad: "/hilfe", changeFrequency: "weekly", priority: 0.6 },
  { pfad: "/ueber-uns", changeFrequency: "monthly", priority: 0.5 },
  { pfad: "/kooperationen", changeFrequency: "monthly", priority: 0.4 },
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
  /** Fassungen in anderen Sprachen (hreflang → volle Adresse), nur für Seiten in mehreren Sprachen (lib/sprache.ts) */
  alternates?: { languages: Record<string, string> };
};

/** volle Adresse; die Startseite ohne Schrägstrich am Ende (wie bisher) */
function voll(pfad: string) {
  return basis() + (pfad === "/" ? "" : pfad);
}

/** hreflang-Angaben (de-AT, en, x-default) mit vollen Adressen – nur für Seiten, die es in mehreren Sprachen gibt */
function sprachen(f: Partial<Record<Sprache, string>>): Pick<SitemapEintrag, "alternates"> {
  const liste = hreflang(f);
  if (!liste) return {};
  return { alternates: { languages: Object.fromEntries(Object.entries(liste).map(([k, p]) => [k, voll(p)])) } };
}

/**
 * Alle öffentlichen Adressen mit voller URL (Basis aus BETTER_AUTH_URL); Demo-Seiten nur, wenn die Demo an ist.
 * Mehrsprachig (lib/sprache.ts): jede Fassung einer Seite ist ein eigener Eintrag (Deutsch zuerst, Reihenfolge wie
 * bisher), Seiten in mehreren Sprachen tragen alle Fassungen als hreflang.
 */
export function sitemapEintraege(demo: boolean): SitemapEintrag[] {
  const sichtbar = SEITEN.filter((s) => demo || !s.nurMitDemo);
  const seiten: SitemapEintrag[] = SPRACH_CODES.flatMap((sprache) =>
    sichtbar.flatMap((s) => {
      const f = fassungen(s.pfad);
      const pfad = sprache === "de" ? s.pfad : f[sprache];
      if (!pfad) return [];
      return [{ url: voll(pfad), changeFrequency: s.changeFrequency, priority: s.priority, ...sprachen(f) }];
    }),
  );
  // Ratgeber-Artikel (lib/ratgeber, pro Sprache eigene Artikel): Datum der letzten inhaltlichen Prüfung als lastModified
  const artikel: SitemapEintrag[] = [...ARTIKEL, ...ARTIKEL_EN].map((a) => {
    const f = artikelFassungen(a);
    const eigen = ARTIKEL.includes(a) ? f.de : f.en;
    return { url: voll(eigen ?? `/ratgeber/${a.slug}`), lastModified: a.aktualisiert, changeFrequency: "monthly" as const, priority: 0.6, ...sprachen(f) };
  });
  return [...seiten, ...artikel];
}
