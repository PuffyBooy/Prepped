/**
 * Regeln für Benutzernamen und Passwörter + Passwort-Hashing.
 * (Ohne "server-only", damit auch das Skript scripts/create-admin.ts es benutzen kann.)
 */
import { randomInt } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

/** Benutzernamen: 3–30 Zeichen, nur Buchstaben a–z, Ziffern, Punkt, Unterstrich, Bindestrich. */
export const BENUTZERNAME_MUSTER = /^[a-z0-9._-]{3,30}$/;
/**
 * Etappe 8: Schlüssel gegen Verwechsler – klein und ohne Punkt, Unterstrich, Bindestrich (lena.maier = lena_maier = lenamaier).
 * Steht in user.benutzername_schluessel (eindeutig). Regeln und Prüfungen: lib/benutzername.ts.
 */
export function benutzernameSchluessel(name: string): string {
  return name.trim().toLowerCase().replace(/[._-]/g, "");
}
export const MIN_PASSWORT_LAENGE = 8;
/** Gültigkeit des 6-stelligen Codes per Mail (Anmelden und E-Mail bestätigen), lib/auth.ts */
export const CODE_MINUTEN = 10;

/** Aus dem Benutzernamen wird eine Platzhalter-Adresse (".invalid" ist eine reservierte Endung, die es nie gibt). */
export function platzhalterEmail(benutzername: string) {
  return `${benutzername.toLowerCase()}@nutzer.sacrelernen.invalid`;
}

// argon2id-Einstellungen nach OWASP-Empfehlung (19 MiB Speicher, 2 Durchläufe).
// algorithm 2 = Argon2id (ist auch der Standard der Bibliothek).
const ARGON_OPTIONEN = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function passwortHashen(passwort: string): Promise<string> {
  return hash(passwort, ARGON_OPTIONEN);
}

export function passwortPruefen(gespeicherterHash: string, passwort: string): Promise<boolean> {
  return verify(gespeicherterHash, passwort);
}

/** Ein gut abtippbares Zufallspasswort, z. B. "kemo-tafu-rila-47". */
export function lesbaresPasswort() {
  const k = "bdfghkmnprstvz";
  const v = "aeiou";
  const silbe = () => k[randomInt(k.length)] + v[randomInt(v.length)];
  const wort = () => silbe() + silbe();
  return `${wort()}-${wort()}-${wort()}-${randomInt(10, 100)}`;
}

/** Hat der Account nur die Platzhalter-Adresse (also noch keine echte E-Mail)? */
export function istPlatzhalterEmail(email: string | null | undefined) {
  return !email || email.endsWith("@nutzer.sacrelernen.invalid");
}
