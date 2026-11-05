/**
 * Führt alle noch nicht ausgeführten Datenbank-Migrationen aus dem Ordner drizzle/ aus.
 * Wird von deploy.sh im App-Container gestartet: `npm run db:migrate`
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  console.log("Führe Migrationen aus …");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrationen fertig.");
  await pool.end();
}

main().catch((fehler) => {
  console.error("Migration fehlgeschlagen:", fehler);
  process.exit(1);
});
