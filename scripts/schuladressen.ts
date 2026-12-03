/**
 * Schuladressen aus dem BEV-Adressregister ergänzen (lib/schul-adressen.ts): Straße, Hausnummer und PLZ für alle
 * Schulen aus dem Verzeichnis, deren Adresse nicht von Hand gepflegt ist.
 *
 *   npm run schulen:adressen                                     neueste ZIP vom BEV + Verzeichnis von Statistik Austria
 *   npm run schulen:adressen -- --trocken                        nur zählen
 *   npm run schulen:adressen -- --zip adressen.zip --stichtag 2026-10-01   aus einer heruntergeladenen ZIP
 *   npm run schulen:adressen -- --csv schulen.csv                Schulverzeichnis (mit geom in WGS84) aus einer Datei
 *
 * Am Server (Docker): docker compose run --rm --no-deps app npm run -s schulen:adressen
 * Einfacher: Admin → Schulen → „Adressen ergänzen“.
 */
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { stichtagAusName } from "../lib/bev-adressen";
import { adressenImportieren, bevZipHolen, zipWeg } from "../lib/schul-adressen";
import { quelleHolen } from "../lib/schulverzeichnis";

function wert(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const trocken = process.argv.includes("--trocken");
  const csvDatei = wert("--csv");
  let zip = wert("--zip");
  let stichtag = wert("--stichtag") ?? (zip ? stichtagAusName(zip) : null);
  if (zip && !stichtag) throw new Error("Stichtag fehlt (--stichtag JJJJ-MM-TT), er steht nicht im Dateinamen.");
  const csv = csvDatei ? readFileSync(csvDatei, "utf8") : (console.log("Hole das Schulverzeichnis von Statistik Austria …"), (await quelleHolen(undefined, true)).csv);
  let weg = false;
  if (!zip) {
    console.log("Hole das Adressregister vom BEV (über 100 MB) …");
    const z = await bevZipHolen();
    zip = z.datei;
    stichtag = z.stichtag;
    weg = true;
    console.log(`Stichtag ${z.stichtag}: ${z.url}`);
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const e = await adressenImportieren(client, { zipDatei: zip, stichtag: stichtag!, csv, trocken });
    console.log(`${trocken ? "Trockenlauf – nichts geschrieben. " : ""}Gefunden: ${e.gefunden} · geändert: ${e.geaendert} · ohne Adresse: ${e.ohne} · von Hand: ${e.vonHand}`);
    console.log(e.hinweis);
  } finally {
    await client.end();
    if (weg) await zipWeg(zip);
  }
}

main().catch((e) => {
  console.error("Fehler:", e instanceof Error ? e.message : e);
  process.exit(1);
});
