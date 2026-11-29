import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { basis, gesperrt, hostAus } from "@/lib/suchmaschinen";

/**
 * /robots.txt – je nach aufgerufener Adresse (darum bei jedem Aufruf neu).
 * Gesperrt (Schul-Installation, Testsysteme, SUCHMASCHINEN=aus): alles verboten, keine Sitemap.
 * Sonst alles erlaubt außer API und Admin. Login & Co. bleiben erlaubt: die tragen selbst „noindex“,
 * und das sieht eine Suchmaschine nur, wenn sie die Seite lesen darf.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (gesperrt(hostAus(await headers()))) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] },
    sitemap: `${basis()}/sitemap.xml`,
    host: basis(),
  };
}
