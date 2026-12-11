import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { demoAn } from "@/lib/oeffentlich";
import { ARTIKEL } from "@/lib/ratgeber";
import { basis, gesperrt, hostAus } from "@/lib/suchmaschinen";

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

/** /sitemap.xml – auf gesperrten Adressen leer */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (gesperrt(hostAus(await headers()))) return [];
  const demo = await demoAn();
  const seiten: MetadataRoute.Sitemap = SEITEN.filter((s) => demo || !s.nurMitDemo).map((s) => ({ url: basis() + (s.pfad === "/" ? "" : s.pfad), changeFrequency: s.changeFrequency, priority: s.priority }));
  // Ratgeber-Artikel (lib/ratgeber): Datum der letzten inhaltlichen Prüfung als lastModified
  const artikel: MetadataRoute.Sitemap = ARTIKEL.map((a) => ({ url: `${basis()}/ratgeber/${a.slug}`, lastModified: a.aktualisiert, changeFrequency: "monthly", priority: 0.6 }));
  return [...seiten, ...artikel];
}
