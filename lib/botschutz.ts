import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Bot-Schutz für öffentliche Formulare (Registrieren, Login, Passwort vergessen, Anfrage, Demo) – ohne fremde Dienste.
 *
 * Proof-of-Work wie bei ALTCHA: Der Server stellt eine signierte Aufgabe (zufälliges Salz, Schwierigkeit, Ablaufzeit).
 * Der Browser sucht eine Zahl n, sodass SHA-256(„salz:n“) mit SCHWIERIGKEIT Null-Bits beginnt – für einen Menschen
 * ein kurzer Moment beim Absenden, für einen Bot, der tausende Formulare schicken will, teure Rechenzeit.
 * Geprüft wird am Server, bevor das Formular verarbeitet wird: Signatur, Ablauf, Lösung und dass jede Aufgabe nur
 * einmal benutzt wird. Dazu ein verstecktes Feld („Honigtopf“), das Menschen nicht sehen und Bots gern ausfüllen.
 *
 * Kein Cookie, keine Daten an Dritte, kein Schlüssel zum Eintragen (signiert mit einem Schlüssel aus BETTER_AUTH_SECRET).
 */

/** Null-Bits am Anfang des Hashes: 17 ≈ 130 000 Versuche im Schnitt (Computer < 0,5 s, Handy ~1 s). */
export const SCHWIERIGKEIT = 17;
const GUELTIG_MS = 20 * 60 * 1000;

function schluessel() {
  const geheim = process.env.BETTER_AUTH_SECRET;
  if (!geheim) throw new Error("BETTER_AUTH_SECRET fehlt");
  return createHash("sha256").update(`prepped-botschutz:${geheim}`).digest();
}

const signatur = (daten: string) => createHmac("sha256", schluessel()).update(daten).digest("base64url");

/** Neue Aufgabe: „salz.bits.ablauf.signatur“ */
export function aufgabeErstellen(): string {
  const daten = `${randomBytes(12).toString("hex")}.${SCHWIERIGKEIT}.${Date.now() + GUELTIG_MS}`;
  return `${daten}.${signatur(daten)}`;
}

function nullBits(hash: Buffer) {
  let n = 0;
  for (const byte of hash) {
    if (byte === 0) {
      n += 8;
      continue;
    }
    n += Math.clz32(byte) - 24;
    break;
  }
  return n;
}

// schon benutzte Aufgaben (ein App-Container – Speicher reicht; nach Ablauf vergessen)
const benutzt = new Map<string, number>();

/** null = in Ordnung, sonst ein Text für die Oberfläche. Markiert die Aufgabe als benutzt. */
export function botPruefen(eingabe: { aufgabe?: unknown; loesung?: unknown; honigtopf?: unknown }): string | null {
  const fehler = "Die Sicherheitsprüfung hat nicht geklappt. Bitte lade die Seite neu und versuch es nochmal.";
  // Honigtopf: für Menschen unsichtbar
  if (typeof eingabe.honigtopf === "string" && eingabe.honigtopf.trim() !== "") return fehler;
  const aufgabe = typeof eingabe.aufgabe === "string" ? eingabe.aufgabe : "";
  const loesung = typeof eingabe.loesung === "string" ? eingabe.loesung : "";
  const teile = aufgabe.split(".");
  if (teile.length !== 4 || !/^\d{1,12}$/.test(loesung)) return fehler;
  const [salz, bits, ablauf, sig] = teile;
  const erwartet = Buffer.from(signatur(`${salz}.${bits}.${ablauf}`));
  const bekommen = Buffer.from(sig);
  if (bekommen.length !== erwartet.length || !timingSafeEqual(bekommen, erwartet)) return fehler;
  const jetzt = Date.now();
  if (Number(ablauf) < jetzt) return "Die Seite war zu lange offen. Bitte nochmal absenden.";
  if (Number(bits) < SCHWIERIGKEIT) return fehler;
  if (nullBits(createHash("sha256").update(`${salz}:${loesung}`).digest()) < Number(bits)) return fehler;
  if (benutzt.has(salz)) return fehler;
  benutzt.set(salz, Number(ablauf));
  if (benutzt.size > 2000) for (const [s, a] of benutzt) if (a < jetzt) benutzt.delete(s);
  return null;
}

/** Aus einem Formular (Felder bot_aufgabe, bot_loesung, webseite) */
export function botPruefenFormular(f: FormData): string | null {
  return botPruefen({ aufgabe: f.get("bot_aufgabe"), loesung: f.get("bot_loesung"), honigtopf: f.get("webseite") });
}
