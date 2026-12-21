import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { hqSchluessel } from "@/lib/db/schema";

/**
 * Schlüssel des HQ (Admin → Sicherheit, docs/hq-schnittstelle.md).
 * - Klartext gibt es genau einmal beim Ausstellen. In der Datenbank steht nur der SHA-256-Hash.
 * - Prüfen: Hash des mitgeschickten Schlüssels gegen ALLE gespeicherten Hashes mit timingSafeEqual (keine Abkürzung,
 *   keine Datenbankabfrage mit dem Schlüssel als Suchwert). Ein gesperrter Schlüssel gilt sofort nicht mehr.
 * - Der Schlüssel steht nie im Protokoll und nie in einer Antwort.
 */

export const SCHLUESSEL_VORSILBE = "pphq_";
const NAME_MAX = 60;
/** „zuletzt benutzt“ höchstens einmal pro Minute schreiben (jede Anfrage soll keine Schreibabfrage auslösen) */
const BENUTZT_ABSTAND_MS = 60_000;

export const hashVon = (klartext: string) => createHash("sha256").update(klartext, "utf8").digest("hex");

export type SchluesselZeile = {
  id: number;
  name: string;
  praefix: string;
  erstelltAm: Date;
  gesperrtAm: Date | null;
  zuletztBenutztAm: Date | null;
};

/** Neuen Schlüssel ausstellen. Gibt den Klartext zurück – er wird nirgends gespeichert. */
export async function schluesselAusstellen(name: string, vonId: string | null): Promise<{ id: number; klartext: string; praefix: string }> {
  const sauber = name.trim().replace(/\s+/g, " ").slice(0, NAME_MAX);
  if (sauber.length < 2) throw new Error("Name zu kurz");
  const klartext = SCHLUESSEL_VORSILBE + randomBytes(32).toString("base64url");
  const praefix = klartext.slice(0, SCHLUESSEL_VORSILBE.length + 4);
  const [z] = await db
    .insert(hqSchluessel)
    .values({ name: sauber, praefix, hash: hashVon(klartext), erstelltVon: vonId })
    .returning({ id: hqSchluessel.id });
  return { id: z.id, klartext, praefix };
}

/** Sperren: wirkt bei der nächsten Anfrage (die Prüfung liest bei jedem Aufruf aus der Datenbank) */
export async function schluesselSperren(id: number, vonId: string | null): Promise<{ name: string; praefix: string } | null> {
  const [z] = await db
    .update(hqSchluessel)
    .set({ gesperrtAm: new Date(), gesperrtVon: vonId })
    .where(and(eq(hqSchluessel.id, id), isNull(hqSchluessel.gesperrtAm)))
    .returning({ name: hqSchluessel.name, praefix: hqSchluessel.praefix });
  return z ?? null;
}

export async function schluesselListe(): Promise<SchluesselZeile[]> {
  return db
    .select({ id: hqSchluessel.id, name: hqSchluessel.name, praefix: hqSchluessel.praefix, erstelltAm: hqSchluessel.erstelltAm, gesperrtAm: hqSchluessel.gesperrtAm, zuletztBenutztAm: hqSchluessel.zuletztBenutztAm })
    .from(hqSchluessel)
    .orderBy(asc(hqSchluessel.gesperrtAm), asc(hqSchluessel.id));
}

/** `Authorization: Bearer <Schlüssel>` → der Schlüssel, oder null */
export function schluesselAusKopf(autorisierung: string | null): string | null {
  const m = /^Bearer\s+(\S{10,200})$/i.exec((autorisierung ?? "").trim());
  return m ? m[1] : null;
}

/** Gültiger, nicht gesperrter Schlüssel? Gibt Id und Name zurück (nur für das Protokoll), sonst null. */
export async function schluesselPruefen(klartext: string | null): Promise<{ id: number; name: string } | null> {
  const gesendet = Buffer.from(hashVon(klartext ?? ""), "hex");
  const alle = await db.select({ id: hqSchluessel.id, name: hqSchluessel.name, hash: hqSchluessel.hash, gesperrtAm: hqSchluessel.gesperrtAm, benutzt: hqSchluessel.zuletztBenutztAm }).from(hqSchluessel);
  let treffer: (typeof alle)[number] | null = null;
  // alle durchgehen, nie früher aufhören: gleiche Arbeit, egal welcher Schlüssel passt
  for (const z of alle) {
    const soll = Buffer.from(z.hash, "hex");
    if (soll.length === gesendet.length && timingSafeEqual(soll, gesendet) && klartext) treffer = z;
  }
  if (!treffer || treffer.gesperrtAm) return null;
  if (!treffer.benutzt || Date.now() - treffer.benutzt.getTime() > BENUTZT_ABSTAND_MS) {
    await db.update(hqSchluessel).set({ zuletztBenutztAm: new Date() }).where(eq(hqSchluessel.id, treffer.id));
  }
  return { id: treffer.id, name: treffer.name };
}
