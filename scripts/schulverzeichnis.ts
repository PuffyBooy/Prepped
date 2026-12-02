/**
 * Schulverzeichnis importieren bzw. aktualisieren (Etappe 2): AHS, BHS/BMS und Mittelschulen aus dem offenen
 * Datensatz „Schulen in Österreich“ von Statistik Austria (CC BY 4.0, siehe lib/schulverzeichnis.ts).
 * Neue Schulen kommen dazu, geänderte werden aktualisiert, fehlende als aufgelassen markiert – gelöscht wird nichts.
 *
 *   npm run schulen:import                         neueste Ebene von Statistik Austria holen und einspielen
 *   npm run schulen:import -- --trocken            nur zählen, was sich ändern würde
 *   npm run schulen:import -- --ebene SCHULEN_2024_25
 *   npm run schulen:import -- --datei schulen.csv  aus einer heruntergeladenen CSV-Datei
 *   npm run schulen:import -- --erzwingen          auch wenn die neue Liste viel kürzer ist
 *
 * Am Server (Docker): docker compose run --rm --no-deps app npm run -s schulen:import
 * Einfacher: Admin → Schulen → „Verzeichnis aktualisieren“.
 */
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { QUELLE_NAME, quelleHolen, standAusEbene, verzeichnisImportieren } from "../lib/schulverzeichnis";

function wert(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const trocken = process.argv.includes("--trocken");
  const erzwingen = process.argv.includes("--erzwingen");
  const datei = wert("--datei");
  let csv: string;
  let ebene: string | null = wert("--ebene") ?? null;
  if (datei) {
    csv = readFileSync(datei, "utf8");
  } else {
    console.log("Hole das Verzeichnis von Statistik Austria …");
    const q = await quelleHolen(ebene ?? undefined);
    csv = q.csv;
    ebene = q.ebene;
  }
  const stand = ebene ? standAusEbene(ebene) : null;
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const e = await verzeichnisImportieren(client, {
      csv,
      quelle: `${QUELLE_NAME}${ebene ? `, ${ebene}` : ""}${datei ? " (Datei)" : ""}`,
      stand,
      trocken,
      erzwingen,
    });
    console.log(
      `${trocken ? "Trockenlauf – nichts geschrieben. " : ""}Neu: ${e.neu} · geändert: ${e.geaendert} · aufgelassen: ${e.aufgelassen} · unverändert: ${e.unveraendert}`,
    );
    console.log(e.hinweis);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error("Fehler:", e instanceof Error ? e.message : e);
  process.exit(1);
});
