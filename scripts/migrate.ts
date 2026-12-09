/**
 * Führt alle noch nicht ausgeführten Datenbank-Migrationen aus dem Ordner drizzle/ aus.
 * Wird von deploy.sh im App-Container gestartet: `npm run db:migrate`
 *
 * Davor: Brücke für die alte Datenbank von Sacré Coeur und Vorab-Prüfung (scripts/migrate-bruecke.ts).
 * Danach, nur mit SCHUL_INSTALLATION: Schule einrichten (scripts/schul-einrichtung.ts). Siehe docs/sacre-coeur-umzug.md.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { brueckeVorMigration, vorabPruefung } from "./migrate-bruecke";
import { schuleEinrichten, schulSlug } from "./schul-einrichtung";

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  await brueckeVorMigration(pool, "./drizzle");
  await vorabPruefung(pool);
  console.log("Führe Migrationen aus …");
  // Scheitert hier etwas (z. B. ganz selten eine doppelte Kurz-ID in 0054), rollt Drizzle alles zurück und die alte
  // Version läuft weiter – ein zweiter Deploy versucht es einfach noch einmal.
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrationen fertig.");

  const slug = schulSlug();
  if (slug) {
    const e = await schuleEinrichten(pool, slug);
    console.log(
      `Schul-Installation „${slug}“ (Schule ${e.schuleId}${e.neu ? ", neu angelegt" : ""}): ` +
        `${e.mitglieder} Personen neu zugeordnet, ${e.hauptSchule} Haupt-Schulen gesetzt, ${e.klassen} Klassen, ${e.kurse} Kurse` +
        `${e.plan ? ", Schul-Plan zugewiesen" : ""}.`,
    );
  } else if ((process.env.SCHUL_INSTALLATION ?? "").trim()) {
    console.warn(`Warnung: SCHUL_INSTALLATION „${process.env.SCHUL_INSTALLATION}“ ist kein gültiger Slug – nichts eingerichtet.`);
  }
  await pool.end();
}

main().catch((fehler) => {
  console.error("Migration fehlgeschlagen:", fehler);
  process.exit(1);
});
