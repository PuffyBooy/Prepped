/**
 * Lebenszeichen für Updates ohne Ausfall (scripts/deploy.sh) und Überwachung von außen:
 * 200 „ok“, wenn die App läuft und die Datenbank antwortet, sonst 503. Verrät nichts über Inhalte.
 * In proxy.ts ausgenommen (kein Login nötig).
 */
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return new Response("ok", { headers: { "cache-control": "no-store" } });
  } catch {
    return new Response("Datenbank nicht erreichbar", { status: 503, headers: { "cache-control": "no-store" } });
  }
}
