/**
 * Legt deinen Admin-Account an – oder macht einen bestehenden Account zum Admin
 * und setzt dessen Passwort neu (praktisch, falls du dein Admin-Passwort vergessen hast).
 *
 * Aufruf (normalerweise über scripts/create-admin.sh):
 *   ADMIN_BENUTZERNAME=... ADMIN_PASSWORT=... npm run admin:erstellen
 *
 * Die Einträge entsprechen genau dem, was Better Auth selbst beim Registrieren anlegt:
 * eine Zeile in "user" und eine Zeile in "account" (providerId "credential" mit dem Passwort-Hash).
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { account, user } from "../lib/db/schema";
import { BENUTZERNAME_MUSTER, benutzernameSchluessel, MIN_PASSWORT_LAENGE, passwortHashen, platzhalterEmail } from "../lib/passwort";

async function main() {
  const benutzername = (process.env.ADMIN_BENUTZERNAME ?? "").trim().toLowerCase();
  const passwort = process.env.ADMIN_PASSWORT ?? "";
  const emailEingabe = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (emailEingabe && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEingabe)) throw new Error("Die E-Mail-Adresse stimmt nicht.");

  if (!BENUTZERNAME_MUSTER.test(benutzername)) {
    throw new Error("Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.");
  }
  if (passwort.length < MIN_PASSWORT_LAENGE) {
    throw new Error(`Das Passwort braucht mindestens ${MIN_PASSWORT_LAENGE} Zeichen (besser 12+).`);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  const hash = await passwortHashen(passwort);
  const jetzt = new Date();

  await db.transaction(async (tx) => {
    const [vorhanden] = await tx.select().from(user).where(eq(user.username, benutzername));
    if (vorhanden) {
      await tx
        .update(user)
        .set({ role: "admin", banned: false, updatedAt: jetzt, ...(emailEingabe ? { email: emailEingabe } : {}) })
        .where(eq(user.id, vorhanden.id));
      const [konto] = await tx.select().from(account).where(eq(account.userId, vorhanden.id));
      if (konto) {
        await tx.update(account).set({ password: hash, updatedAt: jetzt }).where(eq(account.id, konto.id));
      } else {
        await tx.insert(account).values({
          id: randomUUID(),
          accountId: vorhanden.id,
          providerId: "credential",
          userId: vorhanden.id,
          password: hash,
        });
      }
      console.log(`✓ "${benutzername}" ist jetzt Admin, das Passwort wurde neu gesetzt.`);
      return;
    }

    const id = randomUUID();
    await tx.insert(user).values({
      id,
      name: benutzername,
      email: emailEingabe || platzhalterEmail(benutzername),
      emailVerified: false,
      username: benutzername,
      displayUsername: benutzername,
      benutzernameSchluessel: benutzernameSchluessel(benutzername),
      role: "admin",
    });
    await tx.insert(account).values({ id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash });
    console.log(`✓ Admin-Account "${benutzername}" angelegt. Du kannst dich jetzt einloggen.`);
  });

  await pool.end();
}

main().catch((fehler) => {
  console.error("✗ Fehler:", fehler instanceof Error ? fehler.message : fehler);
  process.exit(1);
});
