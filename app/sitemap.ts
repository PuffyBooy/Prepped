import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { demoAn } from "@/lib/oeffentlich";
import { sitemapEintraege } from "@/lib/sitemap-liste";
import { gesperrt, hostAus } from "@/lib/suchmaschinen";

/** /sitemap.xml – auf gesperrten Adressen leer. Die Liste steht in lib/sitemap-liste.ts (auch für IndexNow). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (gesperrt(hostAus(await headers()))) return [];
  return sitemapEintraege(await demoAn());
}
