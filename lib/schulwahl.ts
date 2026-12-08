import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { schuleZuId, type Schule } from "@/lib/schulen";
import { istSchulInstallation } from "@/lib/schul-installation";

/**
 * Schulwahl beim Registrieren und im Konto (Etappe 2): kleine Hilfen rund um lib/schulen.ts.
 */

/* ---------- Offene Registrierung ---------- */

const OFFEN_SCHLUESSEL = "registrierung_offen";

/**
 * Darf man sich ohne Code registrieren? (Admin-Schalter „Offene Registrierung (ohne Code)“, Vorgabe: ja).
 * In einer Schul-Installation (lib/schul-installation.ts) ist die Vorgabe nein – wie bisher bei Sacré Coeur nur mit
 * Code von der Lehrkraft. Der Admin kann es dort trotzdem einschalten.
 */
export async function offeneRegistrierungLesen(): Promise<boolean> {
  return ((await lesen(OFFEN_SCHLUESSEL)) ?? (istSchulInstallation() ? "nein" : "ja")) !== "nein";
}

export async function offeneRegistrierungSetzen(an: boolean) {
  await schreiben(OFFEN_SCHLUESSEL, an ? "ja" : "nein");
}

/* ---------- Eingaben ---------- */

/** Schul-Id aus einem Formularfeld („“ = ohne Schule → null; Unsinn → null) */
export function schulIdAusFormular(wert: FormDataEntryValue | null): number | null {
  const t = typeof wert === "string" ? wert.trim() : "";
  if (!/^\d{1,9}$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? n : null;
}

/** Schul-Code aus einem Formularfeld (klein, ohne Leerzeichen; höchstens 40 Zeichen) */
export function schulCodeAusFormular(wert: FormDataEntryValue | null): string {
  return (typeof wert === "string" ? wert : "").trim().toLowerCase().replace(/\s+/g, "").slice(0, 40);
}

/**
 * Vorab prüfen (ohne etwas zu speichern), ob man der Schule beitreten kann und ob der Schul-Code stimmt –
 * beim Registrieren, bevor der Account angelegt wird. Gibt die Schule oder einen Fehlertext zurück.
 */
export async function schulWahlPruefen(schuleId: number, code: string): Promise<{ ok: true; schule: Schule } | { ok: false; fehler: string }> {
  const s = await schuleZuId(schuleId);
  if (!s) return { ok: false, fehler: "Diese Schule gibt es nicht. Bitte wähle sie nochmal aus der Liste." };
  if (s.aufgelassenAm) return { ok: false, fehler: "Diese Schule gibt es laut Schulverzeichnis nicht mehr." };
  if (code && (!s.code || code !== s.code.toLowerCase())) return { ok: false, fehler: "Der Schul-Code stimmt nicht." };
  return { ok: true, schule: s };
}

/** Schule einer Klasse (null = Klasse ohne Schule) */
export async function schuleDerKlasse(klasseId: number): Promise<number | null> {
  const [k] = await db.select({ schuleId: klasse.schuleId }).from(klasse).where(eq(klasse.id, klasseId));
  return k?.schuleId ?? null;
}
