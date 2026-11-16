import "server-only";

/**
 * Angaben für Impressum und Datenschutzerklärung. Sie kommen aus der .env, damit persönliche
 * Daten (Name, Adresse) nicht im Git landen. Fehlt etwas, zeigen die Seiten einen gut sichtbaren
 * Platzhalter – und der Admin sieht im Admin-Bereich einen Hinweis.
 */
export const PLATZHALTER = "[fehlt – bitte in der .env eintragen]";

function wert(name: string): string | null {
  const v = process.env[name]?.trim();
  return v ? v : null;
}

export function betreiberLesen() {
  return {
    name: wert("BETREIBER_NAME"),
    adresse: wert("BETREIBER_ADRESSE"),
    email: wert("BETREIBER_EMAIL"),
    // optional, z. B. "Schulprojekt der 8A" oder "Einzelunternehmen"
    beschreibung: wert("BETREIBER_BESCHREIBUNG"),
    hosting: wert("HOSTING_ANBIETER"),
  };
}

/** Welche Angaben fehlen noch? (für den Hinweis im Admin-Bereich) */
export function fehlendeAngaben(): string[] {
  const b = betreiberLesen();
  const fehlt: string[] = [];
  if (!b.name) fehlt.push("BETREIBER_NAME");
  if (!b.adresse) fehlt.push("BETREIBER_ADRESSE");
  if (!b.email) fehlt.push("BETREIBER_EMAIL");
  if (!b.hosting) fehlt.push("HOSTING_ANBIETER");
  return fehlt;
}

/** Wohin die Tutor-Fragen gehen. Läuft die KI über AWS Bedrock in der EU, ändert sich nur dieser Text. */
export function kiAnbieterLesen() {
  const eu = process.env.KI_REGION?.trim().toLowerCase() === "eu";
  return eu
    ? { name: "Anthropic (Claude) über einen Cloud-Anbieter mit Verarbeitung in der EU", usa: false }
    : { name: "Anthropic PBC, San Francisco, USA (KI-Modell „Claude“)", usa: true };
}

/** Stand der Datenschutzerklärung – bei Änderungen anpassen, dann sieht man, dass neu zugestimmt werden muss. */
export const DATENSCHUTZ_STAND = "2026-11-16";
