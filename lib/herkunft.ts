import { readFileSync } from "node:fs";
import path from "node:path";
import { type CountryResponse, Reader } from "mmdb-lib";

/**
 * Herkunftsland für die Nutzungsmessung (lib/nutzung.ts, PostHog): Der Proxy /api/nutzung gibt die IP-Adresse der
 * Besucher absichtlich NICHT an PostHog weiter – PostHog würde sonst nur den Standort unseres Servers sehen (Deutschland).
 * Darum bestimmt unser Server das Land selbst, mit einer lokalen Datei (DB-IP „IP to Country Lite“, CC BY 4.0,
 * https://db-ip.com – wird beim Bauen des Images geholt, scripts/geoip-laden.mjs). Es gibt keine Anfrage an fremde
 * Dienste; die IP wird nur im Speicher nachgeschlagen, nirgends gespeichert und nie weitergegeben. Heraus kommt nur
 * das Land (und der Kontinent) – keine Stadt, keine Region.
 *
 * Datei: GEOIP_DATEI (Pfad) oder Standard geoip/land.mmdb im App-Ordner. Fehlt sie: kein Land (alles läuft weiter).
 */

export type Herkunft = {
  /** ISO-Code, z. B. „AT“ */
  land: string;
  /** englischer Name wie bei PostHog, z. B. „Austria“ */
  landName: string;
  /** Kontinent-Code, z. B. „EU“ */
  kontinent: string | null;
  kontinentName: string | null;
};

/** Merkmale für PostHog: dieselben Namen wie PostHogs eigene GeoIP-Auswertung, damit „Web Analytics“ sie zeigt */
export type HerkunftMerkmale = {
  $geoip_disable: true;
  $geoip_country_code?: string;
  $geoip_country_name?: string;
  $geoip_continent_code?: string;
  $geoip_continent_name?: string;
};

/** Private, lokale und sonst nicht öffentliche Adressen haben kein Land */
export function oeffentlicheIp(ip: string): boolean {
  const roh = ip.trim().replace(/^\[|\]$/g, "").replace(/^::ffff:/i, "");
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(roh);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if ([a, b, Number(v4[3]), Number(v4[4])].some((n) => n > 255)) return false;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // Carrier-NAT
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    return true;
  }
  if (!roh.includes(":") || !/^[0-9a-f:]+$/i.test(roh)) return false;
  const k = roh.toLowerCase();
  if (k === "::" || k === "::1") return false;
  // fc00::/7 (privat), fe80::/10 (lokal), ff00::/8 (Multicast)
  if (/^f[cd]/.test(k) || /^fe[89ab]/.test(k) || /^ff/.test(k)) return false;
  return true;
}

/** Eintrag aus der Datenbank → Herkunft (nur Land und Kontinent) */
export function herkunftAusEintrag(e: Partial<CountryResponse> | null | undefined): Herkunft | null {
  const land = e?.country ?? e?.registered_country;
  const code = land?.iso_code?.toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "ZZ") return null;
  const k = e?.continent;
  return {
    land: code,
    landName: land?.names?.en || code,
    kontinent: k?.code ?? null,
    kontinentName: k?.names?.en ?? null,
  };
}

/** Für PostHog: $geoip_disable immer (sonst „Deutschland“ = unser Server), dazu das Land, wenn bekannt */
export function herkunftMerkmale(h: Herkunft | null): HerkunftMerkmale {
  if (!h) return { $geoip_disable: true };
  return {
    $geoip_disable: true,
    $geoip_country_code: h.land,
    $geoip_country_name: h.landName,
    ...(h.kontinent ? { $geoip_continent_code: h.kontinent } : {}),
    ...(h.kontinentName ? { $geoip_continent_name: h.kontinentName } : {}),
  };
}

type Leser = { get(ip: string): CountryResponse | null };
let leser: Leser | null | undefined;

function leserLaden(): Leser | null {
  if (leser !== undefined) return leser;
  const datei = (process.env.GEOIP_DATEI ?? "").trim() || path.join(process.cwd(), "geoip", "land.mmdb");
  try {
    const inhalt = readFileSync(datei);
    leser = new Reader<CountryResponse>(inhalt);
  } catch {
    leser = null;
  }
  return leser;
}

/** Land zu einer IP-Adresse (null: unbekannt, privat oder keine Datei) */
export function herkunftAusIp(ip: string | null | undefined): Herkunft | null {
  if (!ip || !oeffentlicheIp(ip)) return null;
  const l = leserLaden();
  if (!l) return null;
  try {
    return herkunftAusEintrag(l.get(ip.trim().replace(/^\[|\]$/g, "").replace(/^::ffff:/i, "")));
  } catch {
    return null;
  }
}

/** Nur für Tests: anderen Leser setzen bzw. zurücksetzen */
export function herkunftLeserSetzen(l: Leser | null | undefined) {
  leser = l;
}
