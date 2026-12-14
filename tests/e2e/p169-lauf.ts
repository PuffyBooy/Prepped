/**
 * Hilfe für tests/e2e/p169.js (läuft mit `npx tsx --conditions react-server`, gegen DATABASE_URL der Tests):
 *   lauf                  ein Durchgang der Löschfrist für inaktive Konten (lib/inaktive-konten.ts), Vorwarnungen sofort,
 *                         danach die Mail-Warteschlange abarbeiten
 *   schulbezug <id> …     hatSchulbezug (lib/nutzung.ts) für diese Konten als JSON
 */
import { alsSystem } from "@/lib/db/rls";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { inArray } from "drizzle-orm";
import { inaktiveKontenLauf } from "@/lib/inaktive-konten";
import { mailsVerschicken } from "@/lib/mail";
import { hatSchulbezug } from "@/lib/nutzung";

async function main() {
  const [befehl, ...ids] = process.argv.slice(2);
  if (befehl === "lauf") {
    await inaktiveKontenLauf({ sofort: true });
    await new Promise((r) => setTimeout(r, 500));
    await alsSystem(() => mailsVerschicken());
    console.log("fertig");
  } else if (befehl === "schulbezug") {
    const zeilen = await alsSystem(() => db.select({ id: user.id, rolle: user.role }).from(user).where(inArray(user.id, ids)));
    const aus: Record<string, boolean> = {};
    for (const z of zeilen) aus[z.id] = await alsSystem(() => hatSchulbezug(z.id, z.rolle));
    console.log(JSON.stringify(aus));
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
