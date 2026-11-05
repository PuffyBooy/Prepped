import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { einstellung } from "@/lib/db/schema";

/**
 * Einstellungen, die du im Admin-Bereich änderst. Sie liegen in der Datenbank,
 * damit man dafür nichts am Code oder an der .env ändern muss.
 */
const SCHLUESSEL = {
  klassenCode: "klassen_code",
  tutorTageslimit: "tutor_tageslimit",
} as const;

export const STANDARD_TAGESLIMIT = 20;

async function lesen(schluessel: string): Promise<string | null> {
  const zeile = await db.query.einstellung.findFirst({ where: eq(einstellung.schluessel, schluessel) });
  return zeile?.wert ?? null;
}

async function schreiben(schluessel: string, wert: string) {
  await db
    .insert(einstellung)
    .values({ schluessel, wert })
    .onConflictDoUpdate({ target: einstellung.schluessel, set: { wert, aktualisiertAm: new Date() } });
}

/** Der aktuelle Klassen-Code, oder null, wenn noch keiner festgelegt ist (dann ist Registrieren gesperrt). */
export async function klassenCodeLesen(): Promise<string | null> {
  const wert = await lesen(SCHLUESSEL.klassenCode);
  return wert && wert.trim() !== "" ? wert : null;
}

export async function klassenCodeSetzen(code: string) {
  await schreiben(SCHLUESSEL.klassenCode, code.trim());
}

export async function tageslimitLesen(): Promise<number> {
  const wert = await lesen(SCHLUESSEL.tutorTageslimit);
  const zahl = wert === null ? NaN : Number.parseInt(wert, 10);
  return Number.isFinite(zahl) && zahl >= 0 ? zahl : STANDARD_TAGESLIMIT;
}

export async function tageslimitSetzen(limit: number) {
  await schreiben(SCHLUESSEL.tutorTageslimit, String(limit));
}
