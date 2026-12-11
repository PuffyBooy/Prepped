import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { demoAn } from "@/lib/oeffentlich";
import { ARTIKEL, ARTIKEL_EN, artikelFassungen } from "@/lib/ratgeber";
import { fassungen, SPRACH_CODES, type Sprache } from "@/lib/sprache";
import { basis, gesperrt, hostAus, hreflang } from "@/lib/suchmaschinen";

/** Öffentliche Seiten, die in Suchmaschinen auftauchen dürfen (die tragen „index“, siehe lib/suchmaschinen.ts) */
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
  { pfad: "/schulen", changeFrequency: "monthly", priority: 0.6 },
  { pfad: "/hilfe", changeFrequency: "weekly", priority: 0.6 },
  { pfad: "/kontakt", changeFrequency: "yearly", priority: 0.4 },
  { pfad: "/presse", changeFrequency: "yearly", priority: 0.3 },
  { pfad: "/datenschutz", changeFrequency: "yearly", priority: 0.2 },
  { pfad: "/impressum", changeFrequency: "yearly", priority: 0.2 },
  { pfad: "/nutzungsbedingungen", changeFrequency: "yearly", priority: 0.2 },
];

/** volle Adresse; die Startseite ohne Schrägstrich am Ende (wie bisher) */
function voll(pfad: string) {
  return basis() + (pfad === "/" ? "" : pfad);
}

/** hreflang-Angaben (de-AT, en, x-default) mit vollen Adressen – nur für Seiten, die es in mehreren Sprachen gibt */
function sprachen(f: Partial<Record<Sprache, string>>): { alternates: { languages: Record<string, string> } } | Record<string, never> {
  const liste = hreflang(f);
  if (!liste) return {};
  return { alternates: { languages: Object.fromEntries(Object.entries(liste).map(([k, p]) => [k, voll(p)])) } };
}

/**
 * /sitemap.xml – auf gesperrten Adressen leer. Mehrsprachig (lib/sprache.ts): jede Fassung einer Seite ist ein eigener
 * Eintrag, Seiten in mehreren Sprachen tragen alle Fassungen als hreflang (alternates.languages).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (gesperrt(hostAus(await headers()))) return [];
  const demo = await demoAn();
  const sichtbar = SEITEN.filter((s) => demo || !s.nurMitDemo);
  // Deutsch zuerst (Reihenfolge wie bisher), dann die anderen Sprachen der übersetzten Seiten (lib/sprache.ts SEITEN)
  const seiten: MetadataRoute.Sitemap = SPRACH_CODES.flatMap((sprache) =>
    sichtbar.flatMap((s) => {
      const f = fassungen(s.pfad);
      const pfad = sprache === "de" ? s.pfad : f[sprache];
      if (!pfad) return [];
      return [{ url: voll(pfad), changeFrequency: s.changeFrequency, priority: s.priority, ...sprachen(f) }];
    }),
  );
  // Ratgeber-Artikel (lib/ratgeber, pro Sprache eigene Artikel): Datum der letzten inhaltlichen Prüfung als lastModified
  const artikel: MetadataRoute.Sitemap = [...ARTIKEL, ...ARTIKEL_EN].map((a) => {
    const f = artikelFassungen(a);
    const eigen = ARTIKEL.includes(a) ? f.de : f.en;
    return { url: voll(eigen ?? `/ratgeber/${a.slug}`), lastModified: a.aktualisiert, changeFrequency: "monthly" as const, priority: 0.6, ...sprachen(f) };
  });
  return [...seiten, ...artikel];
}
