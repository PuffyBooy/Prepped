import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";

/**
 * Angaben für Impressum und Datenschutzerklärung. Der Admin trägt sie im Admin-Bereich ein
 * (Admin → Einstellungen → Impressum & Datenschutz); gespeichert werden sie in der Datenbank.
 * Was dort fehlt, wird aus der .env genommen (BETREIBER_NAME usw.), sonst erscheint ein Platzhalter.
 */
export const PLATZHALTER = "[fehlt – bitte im Admin-Bereich eintragen]";
export const HOSTING_VORSCHLAG = "Oracle Cloud Infrastructure (Oracle Corporation), Rechenzentrum Frankfurt am Main, Deutschland";

export const RECHTLICHE_FELDER = {
  name: { schluessel: "betreiber_name", env: "BETREIBER_NAME" },
  adresse: { schluessel: "betreiber_adresse", env: "BETREIBER_ADRESSE" },
  email: { schluessel: "betreiber_email", env: "BETREIBER_EMAIL" },
  beschreibung: { schluessel: "betreiber_beschreibung", env: "BETREIBER_BESCHREIBUNG" },
  hosting: { schluessel: "hosting_anbieter", env: "HOSTING_ANBIETER" },
  kiRegion: { schluessel: "ki_region", env: "KI_REGION" },
} as const;
export type RechtlichesFeld = keyof typeof RECHTLICHE_FELDER;
export type Betreiber = Record<RechtlichesFeld, string | null>;

async function feld(f: RechtlichesFeld): Promise<string | null> {
  const { schluessel, env } = RECHTLICHE_FELDER[f];
  const ausDb = (await lesen(schluessel))?.trim();
  if (ausDb) return ausDb;
  const ausEnv = process.env[env]?.trim();
  return ausEnv ? ausEnv : null;
}

export async function betreiberLesen(): Promise<Betreiber> {
  const felder = Object.keys(RECHTLICHE_FELDER) as RechtlichesFeld[];
  const werte = await Promise.all(felder.map(feld));
  return Object.fromEntries(felder.map((f, i) => [f, werte[i]])) as Betreiber;
}

export async function betreiberSpeichern(werte: Betreiber) {
  for (const f of Object.keys(RECHTLICHE_FELDER) as RechtlichesFeld[]) {
    await schreiben(RECHTLICHE_FELDER[f].schluessel, werte[f]?.trim() ?? "");
  }
}

/** Welche Pflichtangaben fehlen noch? (für den Hinweis im Admin-Bereich) */
export async function fehlendeAngaben(): Promise<string[]> {
  const b = await betreiberLesen();
  const fehlt: string[] = [];
  if (!b.name) fehlt.push("Name");
  if (!b.adresse) fehlt.push("Adresse");
  if (!b.email) fehlt.push("E-Mail");
  if (!b.hosting) fehlt.push("Hosting");
  return fehlt;
}

/** Wohin die Tutor-Fragen gehen. Läuft die KI über einen Anbieter in der EU (z. B. AWS Bedrock), „eu“ einstellen. */
export async function kiAnbieterLesen() {
  const eu = (await feld("kiRegion"))?.toLowerCase() === "eu";
  return eu
    ? { name: "Anthropic (Claude) über einen Cloud-Anbieter mit Verarbeitung in der EU", usa: false }
    : { name: "Anthropic PBC, San Francisco, USA (KI-Modell „Claude“)", usa: true };
}

/** Stand der Datenschutzerklärung – bei Änderungen anpassen, dann sieht man, dass neu zugestimmt werden muss. */
export const DATENSCHUTZ_STAND = "2026-11-16";
