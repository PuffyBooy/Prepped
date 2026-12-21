/**
 * Suchmaschinen: Basis-Adresse, Sperre und die Angaben für öffentliche Seiten.
 *
 * Gesperrt (nichts darf in Google & Co. auftauchen) ist eine Installation, wenn
 *   - in der .env SUCHMASCHINEN=aus steht, oder
 *   - es eine Schul-Installation ist (SCHUL_INSTALLATION, lib/schul-installation.ts), oder
 *   - die Adresse mit sacrecoeur., test. oder test-sc. beginnt (Schul-Installation, Testsysteme).
 * Geprüft wird die aufgerufene Adresse (X-Forwarded-Host, sonst Host) und die aus BETTER_AUTH_URL.
 * Dann setzt proxy.ts auf jede Antwort „X-Robots-Tag: noindex, nofollow“ und robots.txt sperrt alles.
 *
 * Ohne Node-Module, weil proxy.ts das auch verwendet.
 */
import type { Metadata } from "next";
import { istSchulInstallation } from "@/lib/schul-installation";
import { fassungen as alleFassungen, pfadFuer, SPRACHEN, STANDARD_SPRACHE, type Sprache } from "@/lib/sprache";
import { SOCIAL } from "@/lib/social";

/** Adresse der Installation, z. B. https://prepped.at (aus BETTER_AUTH_URL, lokal http://localhost:3000) */
export function basisUrl(): URL {
  try {
    return new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

/** Basis-Adresse ohne Schrägstrich am Ende, zum Zusammensetzen (`${basis()}/hilfe`) */
export function basis() {
  return basisUrl().origin;
}

/** aufgerufene Adresse, wie Caddy/nginx sie melden (erst X-Forwarded-Host, dann Host) – ohne Port, klein */
export function hostAus(kopf: Headers) {
  const host = kopf.get("x-forwarded-host")?.split(",")[0] ?? kopf.get("host") ?? "";
  return host.trim().toLowerCase().replace(/:\d+$/, "");
}

const GESPERRT_VORNE = ["sacrecoeur.", "test.", "test-sc."];

/** Darf diese Adresse nicht in Suchmaschinen? (localhost nicht – die Tests sollen das normale Verhalten sehen) */
export function gesperrt(host: string) {
  if (process.env.SUCHMASCHINEN?.trim().toLowerCase() === "aus" || istSchulInstallation()) return true;
  return [host, basisUrl().hostname].some((h) => GESPERRT_VORNE.some((v) => h.toLowerCase().startsWith(v)));
}

/**
 * Kurzbeschreibung von Prepped – Standard für Seiten ohne eigene Beschreibung, für das App-Manifest und die
 * strukturierten Daten (app/StrukturDaten.tsx). Unter ~160 Zeichen, weil Google nicht mehr zeigt.
 */
export const BESCHREIBUNG =
  "Lernplattform für Schulen in Österreich: Lernseiten, Lernkarten, Übungen, Probetest mit Note und KI-Tutor. Für Schularbeit, Test und Matura.";

/**
 * Offizielle Profile von Prepped außerhalb der Website (LinkedIn, Instagram …). Stehen als „sameAs“ in den
 * strukturierten Daten (app/StrukturDaten.tsx): So erkennt Google, dass sie zur selben Marke gehören (Knowledge Panel).
 * Nur Profile eintragen, die es wirklich gibt und die öffentlich erreichbar sind.
 */
export const PROFILE: string[] = SOCIAL.map((s) => s.href);

/** Gemeinsame Open-Graph-Angaben (Seiten, die openGraph setzen, ersetzen die aus dem Layout ganz – darum hier) */
export const OG_STANDARD = { siteName: "Prepped", locale: "de_AT", type: "website" } as const;

/**
 * Vorschaubild für Links (app/opengraph-image.tsx, app/twitter-image.tsx). Ausdrücklich angeben: Setzt eine Seite
 * unterhalb von app/ selbst openGraph, fällt das Bild aus dem Layout sonst weg.
 */
const BILD = { width: 1200, height: 630, alt: "Prepped – Lernplattform für Schulen. Be prepared." };

/**
 * Metadaten einer öffentlichen Seite: indexierbar, mit fester Adresse (canonical) und Vorschau für Links.
 * Mehrsprachig (lib/sprache.ts): `pfad` ist immer der deutsche Pfad der Seite, `sprache` die Sprache dieser Fassung.
 * Dazu kommen die hreflang-Angaben für alle Fassungen (Google zeigt so jedem die passende Sprache) – Standard aus
 * lib/sprache.ts SEITEN; Seiten wie Ratgeber-Artikel, die nicht in jeder Sprache dasselbe sind, geben `fassungen` selbst an.
 */
export function oeffentlicheSeite({
  titel,
  beschreibung,
  pfad,
  sprache = STANDARD_SPRACHE,
  fassungen,
}: {
  titel: string;
  beschreibung: string;
  pfad: string;
  sprache?: Sprache;
  fassungen?: Partial<Record<Sprache, string>>;
}): Metadata {
  const adresse = pfadFuer(sprache, pfad) ?? pfad;
  return {
    title: { absolute: titel },
    description: beschreibung,
    robots: { index: true, follow: true },
    alternates: { canonical: adresse, languages: hreflang(fassungen ?? alleFassungen(pfad)) },
    openGraph: { ...OG_STANDARD, locale: SPRACHEN[sprache].og, title: titel, description: beschreibung, url: adresse, images: [{ url: "/opengraph-image", ...BILD }] },
    twitter: { card: "summary_large_image", title: titel, description: beschreibung, images: [{ url: "/twitter-image", ...BILD }] },
  };
}

/** hreflang-Liste (de-AT, en, x-default = Deutsch) – nur wenn es mehr als eine Fassung gibt */
export function hreflang(f: Partial<Record<Sprache, string>>): Record<string, string> | undefined {
  const eintraege = Object.entries(f) as [Sprache, string][];
  if (eintraege.length < 2) return undefined;
  const aus: Record<string, string> = {};
  for (const [s, p] of eintraege) aus[SPRACHEN[s].hreflang] = p;
  if (f.de) aus["x-default"] = f.de;
  return aus;
}
