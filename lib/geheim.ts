import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Geheimnisse (SMTP-Passwort, KI-Key), die im Admin-Panel eingetragen werden, liegen VERSCHLÜSSELT in der Datenbank
 * (AES-256-GCM). Der Schlüssel wird aus BETTER_AUTH_SECRET abgeleitet, das nur in der .env am Server steht.
 * So steht in einem Datenbank-Backup kein Passwort im Klartext.
 */

function schluessel() {
  const geheim = process.env.BETTER_AUTH_SECRET;
  if (!geheim) throw new Error("BETTER_AUTH_SECRET fehlt – Geheimnisse können nicht verschlüsselt werden.");
  return createHash("sha256").update(`prepped-einstellungen:${geheim}`).digest();
}

export function verschluesseln(klartext: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", schluessel(), iv);
  const daten = Buffer.concat([c.update(klartext, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), daten.toString("base64")].join(":");
}

/** null, wenn leer oder nicht lesbar (z. B. nach einem neuen BETTER_AUTH_SECRET) */
export function entschluesseln(wert: string | null | undefined): string | null {
  if (!wert) return null;
  const [v, iv, tag, daten] = wert.split(":");
  if (v !== "v1" || !iv || !tag || daten === undefined) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", schluessel(), Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(daten, "base64")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** Schon mit verschluesseln() verschlüsselt? (Ältere Zeilen stehen noch im Klartext, bis der Aufräum-Job sie umstellt.) */
export function istVerschluesselt(wert: string | null | undefined): boolean {
  return typeof wert === "string" && wert.startsWith("v1:");
}

/** Zum Anzeigen/Verwenden: entschlüsselt – oder, bei alten Klartext-Zeilen, der Wert selbst. */
export function lesbar(wert: string): string;
export function lesbar(wert: string | null | undefined): string | null;
export function lesbar(wert: string | null | undefined): string | null {
  if (wert == null) return null;
  return istVerschluesselt(wert) ? entschluesseln(wert) : wert;
}

/**
 * Fingerabdruck eines Tokens zum Nachschlagen (SHA-256, hex). Tokens aus Links (Kalender-Abo, Einladung) sind lang
 * und zufällig – ein einfacher Hash reicht, ein Datenbank-Abzug verrät damit keinen gültigen Link.
 * In SQL dasselbe: encode(sha256(convert_to(token, 'UTF8')), 'hex').
 */
export function tokenHash(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
