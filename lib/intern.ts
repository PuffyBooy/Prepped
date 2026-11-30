import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Schnittstellen nur für den Server selbst bzw. die andere Prepped-Installation auf demselben Server
 * (app/api/intern/*, siehe docs/server-zwei-installationen.md). Von außen gibt es darauf immer 404.
 *
 * Zwei Schutzschichten: Der gemeinsame Eingang (eingang/Caddyfile) sperrt /api/intern/ für Anfragen aus dem
 * Internet, und die Route selbst prüft, dass kein öffentlicher Absender in X-Forwarded-For / X-Real-IP steht.
 * Was über das Docker-Netz „prepped-intern“ direkt an die App geht, hat keinen solchen Eintrag.
 */

/** Header mit dem gemeinsamen Geheimnis (INTERN_GEHEIMNIS in beiden .env, legt scripts/zweite-installation.sh an) */
export const GEHEIMNIS_KOPF = "x-prepped-geheimnis";
/** IP der Person, die sich anmelden will (vom anderen Server weitergegeben, gilt nur mit richtigem Geheimnis) */
export const BESUCHER_IP_KOPF = "x-prepped-besucher-ip";

/** private oder lokale Adresse (Server selbst, Docker-Netz)? */
export function interneAdresse(ip: string) {
  const a = ip.trim().toLowerCase().replace(/^::ffff:/, "");
  if (a === "::1" || a === "localhost") return true;
  if (/^(fc|fd)[0-9a-f]{2}:/.test(a) || a.startsWith("fe80:")) return true;
  const z = a.split(".").map(Number);
  if (z.length !== 4 || z.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return z[0] === 127 || z[0] === 10 || (z[0] === 172 && z[1] >= 16 && z[1] <= 31) || (z[0] === 192 && z[1] === 168);
}

/** Kam die Anfrage vom Server selbst? Alle weitergereichten Absender müssen intern sein (keine Angabe = direkt). */
export function vomServer(kopf: Headers) {
  const absender = [kopf.get("x-real-ip") ?? "", ...(kopf.get("x-forwarded-for") ?? "").split(",")].map((s) => s.trim()).filter(Boolean);
  return absender.every(interneAdresse);
}

/** Das gemeinsame Geheimnis, oder null, wenn keins (bzw. ein zu kurzes) eingetragen ist – dann ist alles aus. */
export function internGeheimnis(): string | null {
  const g = process.env.INTERN_GEHEIMNIS?.trim() ?? "";
  return g.length >= 32 ? g : null;
}

/**
 * Stimmt das mitgeschickte Geheimnis? Zeitkonstant: Beide Seiten werden vorher auf dieselbe Länge gebracht (HMAC),
 * so verrät weder die Antwortzeit noch die Länge etwas über das richtige Geheimnis.
 */
export function geheimnisStimmt(gesendet: string | null): boolean {
  const soll = internGeheimnis();
  if (!soll || !gesendet) return false;
  const a = createHmac("sha256", "prepped-intern").update(gesendet).digest();
  const b = createHmac("sha256", "prepped-intern").update(soll).digest();
  return timingSafeEqual(a, b);
}

/** Kurzer, nicht umkehrbarer Kennwert für das Protokoll (gleicher Name = gleicher Wert, ohne Geheimnis nicht zu raten). */
export function kennwert(text: string) {
  return createHmac("sha256", internGeheimnis() ?? "prepped").update(text).digest("hex").slice(0, 8);
}

/** 404 wie für eine Adresse, die es nicht gibt */
export function nichtGefunden() {
  return new Response("Nicht gefunden", { status: 404, headers: { "cache-control": "no-store" } });
}

/** Wartet, bis seit `beginn` mindestens `ms` Millisekunden vergangen sind (gleiche Antwortzeit für ja und nein). */
export async function mindestensWarten(beginn: number, ms: number) {
  const rest = beginn + ms - Date.now();
  if (rest > 0) await new Promise((r) => setTimeout(r, rest));
}
