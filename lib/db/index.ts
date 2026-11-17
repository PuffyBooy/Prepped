/**
 * Verbindung zur PostgreSQL-Datenbank.
 * Die Adresse steht in der Umgebungsvariable DATABASE_URL (siehe .env.example).
 * „server-only“: Würde eine Browser-Komponente diese Datei (und damit DATABASE_URL) importieren, bricht der Build ab.
 */
import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Im Entwicklungsmodus lädt Next.js Dateien neu. Damit dabei nicht jedes Mal
// eine neue Verbindung aufgemacht wird, merken wir uns den Pool global.
const globalFuerDb = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalFuerDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") globalFuerDb.pgPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
