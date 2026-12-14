import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";
import { BETREIBER_ANSCHRIFT, KONTAKT_MAIL } from "@/lib/kontakt";

/**
 * Angaben für Impressum und Datenschutzerklärung. Der Admin trägt sie im Admin-Bereich ein
 * (Admin → System → Impressum & Datenschutz); gespeichert werden sie in der Datenbank.
 * Bei den ersten Feldern wird für ältere Installationen noch die .env gelesen (BETREIBER_NAME usw.), die neuen gibt es
 * nur im Admin-Bereich. Fehlt eine Pflichtangabe, erscheint ein Platzhalter.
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
  // ab hier nur im Admin-Bereich
  /** privat | verein | unternehmen | schule – bestimmt, welche Angaben das Impressum braucht */
  art: { schluessel: "betreiber_art", env: null },
  telefon: { schluessel: "betreiber_telefon", env: null },
  /** wer vertritt: Obfrau/Obmann (Verein), Geschäftsführung (Unternehmen), Schulleitung (Schule) */
  vertretung: { schluessel: "betreiber_vertretung", env: null },
  /** Unternehmensgegenstand bzw. Zweck (§ 25 MedienG) */
  gegenstand: { schluessel: "betreiber_gegenstand", env: null },
  zvr: { schluessel: "betreiber_zvr", env: null },
  firmenbuch: { schluessel: "betreiber_firmenbuch", env: null },
  firmenbuchgericht: { schluessel: "betreiber_firmenbuchgericht", env: null },
  uid: { schluessel: "betreiber_uid", env: null },
  aufsicht: { schluessel: "betreiber_aufsicht", env: null },
  kammer: { schluessel: "betreiber_kammer", env: null },
  schulkennzahl: { schluessel: "betreiber_schulkennzahl", env: null },
  schulerhalter: { schluessel: "betreiber_schulerhalter", env: null },
  /** grundlegende Richtung (§ 25 Abs. 4 MedienG) – leer = Standardtext */
  blattlinie: { schluessel: "betreiber_blattlinie", env: null },
  /** Datenschutzbeauftragte:r (Name und Kontakt), falls bestellt – an Schulen meist bei der Bildungsdirektion */
  dsb: { schluessel: "betreiber_dsb", env: null },
} as const satisfies Record<string, { schluessel: string; env: string | null }>;

export const BETREIBER_ARTEN = { privat: "Privatperson", verein: "Verein", unternehmen: "Unternehmen", schule: "Schule" } as const;
export type BetreiberArt = keyof typeof BETREIBER_ARTEN;
export const STANDARD_BLATTLINIE =
  "Lernplattform für Schülerinnen, Schüler und Lehrkräfte: Lernstoff, Übungen und Organisation rund um den Unterricht. Keine Werbung, kein Verkauf von Daten.";
export type RechtlichesFeld = keyof typeof RECHTLICHE_FELDER;
export type Betreiber = Record<RechtlichesFeld, string | null>;

async function feld(f: RechtlichesFeld): Promise<string | null> {
  const { schluessel, env } = RECHTLICHE_FELDER[f];
  const ausDb = (await lesen(schluessel))?.trim();
  if (ausDb) return ausDb;
  const ausEnv = env ? process.env[env]?.trim() : undefined;
  return ausEnv ? ausEnv : null;
}

/** Steht eine Postleitzahl mit Ort in der Anschrift (z. B. „1070 Wien“)? */
export function mitPlzUndOrt(adresse: string | null | undefined): boolean {
  return /\b\d{4,5}\s+\p{L}/u.test(adresse ?? "");
}

/**
 * Betreiber als Privatperson: Anschrift und E-Mail kommen immer aus EINER Quelle (lib/kontakt.ts), damit prepped.at und
 * die Schul-Installationen dasselbe zeigen (früher: „Siebensterngasse 23“ ohne Tür, PLZ und Ort, dazu hallo@/hello@).
 * Was im Admin für Anschrift/E-Mail eingetragen ist, gilt nur für Vereine, Unternehmen und Schulen.
 */
function vereinheitlichen(b: Betreiber): Betreiber {
  if (betreiberArt(b) !== "privat") return b;
  return { ...b, adresse: BETREIBER_ANSCHRIFT, email: KONTAKT_MAIL };
}

export async function betreiberLesen(): Promise<Betreiber> {
  const felder = Object.keys(RECHTLICHE_FELDER) as RechtlichesFeld[];
  const werte = await Promise.all(felder.map(feld));
  return vereinheitlichen(Object.fromEntries(felder.map((f, i) => [f, werte[i]])) as Betreiber);
}

export async function betreiberSpeichern(werte: Betreiber) {
  for (const f of Object.keys(RECHTLICHE_FELDER) as RechtlichesFeld[]) {
    await schreiben(RECHTLICHE_FELDER[f].schluessel, werte[f]?.trim() ?? "");
  }
}

export function betreiberArt(b: Betreiber): BetreiberArt {
  return b.art && b.art in BETREIBER_ARTEN ? (b.art as BetreiberArt) : "privat";
}

/** Welche Pflichtangaben fehlen noch? (für den Hinweis im Admin-Bereich) – je nach Art des Betreibers */
export async function fehlendeAngaben(): Promise<string[]> {
  const b = await betreiberLesen();
  const fehlt: string[] = [];
  if (!b.name) fehlt.push("Name");
  if (!b.adresse) fehlt.push("Adresse");
  else if (!mitPlzUndOrt(b.adresse)) fehlt.push("Postleitzahl und Ort in der Adresse");
  if (!b.email) fehlt.push("E-Mail");
  if (!b.hosting) fehlt.push("Hosting");
  const art = betreiberArt(b);
  if (art === "verein") {
    if (!b.zvr) fehlt.push("ZVR-Zahl");
    if (!b.vertretung) fehlt.push("vertretungsbefugte Person");
  }
  if (art === "unternehmen") {
    if (!b.gegenstand) fehlt.push("Unternehmensgegenstand");
  }
  if (art === "schule") {
    if (!b.schulerhalter) fehlt.push("Schulerhalter");
    if (!b.vertretung) fehlt.push("Schulleitung");
  }
  return fehlt;
}

/**
 * Gibt es im Code einen Weg, die KI über einen Anbieter mit Verarbeitung in der EU aufzurufen (z. B. AWS Bedrock
 * eu-central-1, Google Vertex europe-west)? Heute nicht: alle KI-Funktionen rufen die Anthropic-API direkt auf
 * (new Anthropic({ apiKey: await kiApiKey() }) in lib/ki-bau.ts, lib/uebungen.ts …). Darum darf die Einstellung „KI-Region“ (ki_region,
 * Admin → Impressum & Datenschutz) nicht „EU“ behaupten – sie ist im Formular gesperrt und wird hier ignoriert.
 * Erst auf true stellen, wenn ein echter EU-Weg eingebaut ist (dann kiRegion „eu“ wieder auswerten).
 */
export const KI_EU_WEG = false;

/** Wohin die Tutor-Fragen gehen. Solange es keinen EU-Weg gibt (KI_EU_WEG), immer Anthropic direkt (USA). */
export async function kiAnbieterLesen(): Promise<{ name: string; usa: boolean }> {
  const eu = KI_EU_WEG && (await feld("kiRegion"))?.toLowerCase() === "eu";
  return eu
    ? { name: "Anthropic (Claude) über einen Cloud-Anbieter mit Verarbeitung in der EU", usa: false }
    : { name: "Anthropic PBC, San Francisco, USA (KI-Modell „Claude“)", usa: true };
}

/** Stand der Nutzungsbedingungen (wird oben auf der Seite angezeigt) */
export const NUTZUNGSBEDINGUNGEN_STAND = "2026-12-14";

/** Stand der Datenschutzerklärung (wird oben auf der Seite angezeigt) */
export const DATENSCHUTZ_STAND = "2026-12-14";

/**
 * Fassung der KI-Einwilligung. Nur ändern, wenn sich bei der KI etwas Wesentliches ändert (neuer Anbieter, neue
 * Daten, die an die KI gehen) – dann wird vor der nächsten KI-Frage erneut gefragt. Reine Textänderungen der
 * Datenschutzerklärung brauchen keine neue Einwilligung.
 */
export const EINWILLIGUNG_FASSUNG = "2026-12-03";
