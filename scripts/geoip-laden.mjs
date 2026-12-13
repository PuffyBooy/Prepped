/**
 * Holt die Länder-Datenbank für das Herkunftsland in der Nutzungsmessung (lib/herkunft.ts):
 * DB-IP „IP to Country Lite“ (https://db-ip.com, Lizenz CC BY 4.0, monatlich neu, ohne Konto).
 * Läuft beim Bauen des Images (Dockerfile). Klappt der Download nicht, bricht der Build NICHT ab –
 * dann gibt es eben kein Land (die Messung läuft sonst normal weiter).
 *
 *   node scripts/geoip-laden.mjs [Zielordner]     (Standard: geoip/ → geoip/land.mmdb)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const ordner = path.resolve(process.argv[2] ?? "geoip");
mkdirSync(ordner, { recursive: true });

/** Marker vor den Metadaten jeder MaxMind-DB-Datei */
const MARKER = Buffer.from([0xab, 0xcd, 0xef, ...Buffer.from("MaxMind.com")]);

function monat(versatz) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - versatz);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

for (const versatz of [0, 1, 2]) {
  const adresse = `https://download.db-ip.com/free/dbip-country-lite-${monat(versatz)}.mmdb.gz`;
  try {
    const r = await fetch(adresse, { signal: AbortSignal.timeout(90_000) });
    if (!r.ok) {
      console.warn(`[geoip] ${adresse}: ${r.status}`);
      continue;
    }
    const daten = gunzipSync(Buffer.from(await r.arrayBuffer()));
    if (daten.length < 1_000_000 || daten.lastIndexOf(MARKER) < 0) {
      console.warn(`[geoip] ${adresse}: keine gültige Datenbank`);
      continue;
    }
    writeFileSync(path.join(ordner, "land.mmdb"), daten);
    console.log(`[geoip] ${adresse} → ${path.join(ordner, "land.mmdb")} (${Math.round(daten.length / 1024 / 1024)} MB)`);
    process.exit(0);
  } catch (e) {
    console.warn(`[geoip] ${adresse}: ${e instanceof Error ? e.message : e}`);
  }
}
console.warn("[geoip] keine Länder-Datenbank geladen – Herkunftsland in der Nutzungsmessung bleibt leer");
