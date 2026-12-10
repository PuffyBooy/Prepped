/**
 * Verbindung zur PostgreSQL-Datenbank.
 * Die Adresse steht in der Umgebungsvariable DATABASE_URL (siehe .env.example).
 * „server-only“: Würde eine Browser-Komponente diese Datei (und damit DATABASE_URL) importieren, bricht der Build ab.
 *
 * Row-Level-Security: Abfragen auf die persönlichen Tabellen (lib/db/rls.ts) laufen in einer kurzen Transaktion
 * mit der Rolle prepped_nutzer und der angemeldeten Person – dann gelten die Regeln aus drizzle/0023_rls_persoenlich.sql.
 */
import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient, type QueryConfig } from "pg";
import { betrifftRls, rlsBefehle, rlsKontext } from "./rls";
import * as schema from "./schema";

// Im Entwicklungsmodus lädt Next.js Dateien neu. Damit dabei nicht jedes Mal
// eine neue Verbindung aufgemacht wird, merken wir uns den Pool global.
const globalFuerDb = globalThis as unknown as { pgPool?: Pool };

/** Zahl aus der Umgebung (ganze Zahl > 0), sonst der Standard */
function zahlAusUmgebung(name: string, standard: number): number {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n > 0 ? n : standard;
}
const worker = (process.env.PREPPED_ROLLE ?? "").trim().toLowerCase() === "worker";

/**
 * Schutz, damit ein langsamer Bereich nicht die ganze App mitreißt:
 * - max: 20 Verbindungen für die Webseite (Worker 10). Schon ein voller Seitenaufruf stellt ~15 Abfragen gleichzeitig
 *   (app/layout.tsx); mit 10 mussten bei mehreren Personen gleichzeitig Abfragen anstehen. Postgres erlaubt 100.
 * - connectionTimeoutMillis: Sind alle Verbindungen belegt, wartet eine Anfrage höchstens 10 s auf eine freie und
 *   bekommt dann einen Fehler – statt ewig zu hängen, während sich dahinter alle anderen Seiten stauen.
 * - statement_timeout: Eine einzelne Abfrage darf auf der Seite höchstens 30 s laufen (im Worker 10 min, dort laufen
 *   Importe und große Jobs). Danach bricht Postgres sie ab und die Verbindung ist wieder frei.
 * - idle_in_transaction_session_timeout: Eine offene Transaktion, in der 60 s nichts passiert, wird beendet (hält
 *   sonst Sperren und eine Verbindung fest).
 * Einstellbar über DB_VERBINDUNGEN, DB_WARTEN_MS, DB_ABFRAGE_LIMIT_MS (.env.example).
 */
const pool =
  globalFuerDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: zahlAusUmgebung("DB_VERBINDUNGEN", worker ? 10 : 20),
    connectionTimeoutMillis: zahlAusUmgebung("DB_WARTEN_MS", 10_000),
    statement_timeout: zahlAusUmgebung("DB_ABFRAGE_LIMIT_MS", worker ? 10 * 60_000 : 30_000),
    idle_in_transaction_session_timeout: 60_000,
  });

if (process.env.NODE_ENV !== "production") globalFuerDb.pgPool = pool;

type Abfrage = string | QueryConfig;
const textVon = (a: Abfrage) => (typeof a === "string" ? a : a.text);

const rohQuery = Pool.prototype.query;
const rohConnect = Pool.prototype.connect;

/** Einzelne Abfrage: betrifft sie eine RLS-Tabelle, läuft sie in einer Transaktion mit Rolle und Person. */
async function abfrage(this: Pool, ...args: unknown[]) {
  const [a, werte, rueckruf] = args as [Abfrage, unknown[] | undefined, unknown];
  if (typeof werte === "function" || typeof rueckruf === "function" || !betrifftRls(textVon(a))) {
    return (rohQuery as (...x: unknown[]) => unknown).apply(this, args);
  }
  const k = await rlsKontext();
  if (k.art === "system") return (rohQuery as (...x: unknown[]) => unknown).apply(this, args);
  const c: PoolClient = await (rohConnect as () => Promise<PoolClient>).call(this);
  let kaputt = false;
  try {
    await c.query("begin");
    await c.query(rlsBefehle(k));
    const r = await c.query(a as QueryConfig, werte);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => (kaputt = true));
    throw e;
  } finally {
    c.release(kaputt);
  }
}

/** Transaktionen (db.transaction): direkt nach „begin“ auf Rolle und Person wechseln. */
function verbinden(this: Pool, ...args: unknown[]) {
  if (args.length) return (rohConnect as (...x: unknown[]) => unknown).apply(this, args);
  return (rohConnect as () => Promise<PoolClient>).call(this).then((c) => {
    const roh = c.query;
    const freigeben = c.release;
    c.query = async function (this: PoolClient, ...q: unknown[]) {
      const r = await (roh as (...x: unknown[]) => Promise<unknown>).apply(this, q);
      if (typeof q[0] !== "function" && /^\s*begin\b/i.test(textVon(q[0] as Abfrage))) {
        const k = await rlsKontext();
        if (k.art === "nutzer") await (roh as (q: QueryConfig) => Promise<unknown>).call(this, rlsBefehle(k));
      }
      return r;
    } as typeof c.query;
    c.release = function (this: PoolClient, ...r: unknown[]) {
      c.query = roh;
      c.release = freigeben;
      return (freigeben as (...x: unknown[]) => void).apply(this, r);
    } as typeof c.release;
    return c;
  });
}

pool.query = abfrage as typeof pool.query;
pool.connect = verbinden as typeof pool.connect;

export const db = drizzle(pool, { schema });
export { schema };
