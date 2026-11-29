import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { basis, gesperrt, hostAus } from "@/lib/suchmaschinen";

/** Öffentliche Seiten, die in Suchmaschinen auftauchen dürfen (die tragen „index“, siehe lib/suchmaschinen.ts) */
const SEITEN: { pfad: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number }[] = [
  { pfad: "/", changeFrequency: "weekly", priority: 1 },
  { pfad: "/demo", changeFrequency: "monthly", priority: 0.8 },
  { pfad: "/demo/rundgang", changeFrequency: "monthly", priority: 0.7 },
  { pfad: "/hilfe", changeFrequency: "weekly", priority: 0.6 },
  { pfad: "/datenschutz", changeFrequency: "yearly", priority: 0.2 },
  { pfad: "/impressum", changeFrequency: "yearly", priority: 0.2 },
];

/** /sitemap.xml – auf gesperrten Adressen leer */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (gesperrt(hostAus(await headers()))) return [];
  return SEITEN.map((s) => ({ url: basis() + (s.pfad === "/" ? "" : s.pfad), changeFrequency: s.changeFrequency, priority: s.priority }));
}
