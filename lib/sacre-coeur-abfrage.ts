import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { BESUCHER_IP_KOPF, GEHEIMNIS_KOPF, internGeheimnis } from "@/lib/intern";
import { scAdresse, scBasis } from "@/lib/sacre-coeur";
import { bremse } from "@/lib/versuchsbremse";

/**
 * Gibt es bei Sacré Coeur ein Konto mit diesem Benutzernamen bzw. dieser E-Mail? (gemeinsamer Login, lib/auth.ts)
 *
 * Fragt nur der Server, nie der Browser: über das Docker-Netz „prepped-intern“ direkt an die App von Sacré Coeur
 * (SC_INTERN_URL, z. B. http://sacrelernen-app-1:3000), mit dem gemeinsamen Geheimnis (INTERN_GEHEIMNIS).
 * Mitgeschickt wird nur der Name und die IP der Person (für die Bremse dort) – nie das Passwort.
 *
 * Jeder Fehler (Sacré Coeur nicht erreichbar, länger als 2 s, falsche Antwort, gebremst) zählt als „nein“: Dann geht
 * die Anmeldung ganz normal weiter („Benutzername/E-Mail oder Passwort stimmt nicht“).
 */

const ZEITLIMIT_MS = 2000;

/** an, wenn SC_INTERN_URL, SC_DOMAIN (wohin danach) und ein Geheimnis (mind. 32 Zeichen) eingetragen sind */
export function scAbfrageAn(): boolean {
  return Boolean(scInternUrl() && scBasis() && internGeheimnis());
}

function scInternUrl(): URL | null {
  const roh = (process.env.SC_INTERN_URL ?? "").trim();
  if (!roh) return null;
  try {
    const u = new URL("/api/intern/konto-da", roh);
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

export async function kontoBeiSacreCoeur(name: string, ip: string): Promise<boolean> {
  const url = scInternUrl();
  const geheimnis = internGeheimnis();
  if (!url || !geheimnis) return false;
  // eigene Bremse vor der Anfrage (Sacré Coeur bremst zusätzlich selbst): gegen Abtasten vieler Namen
  if (bremse("scAbfrageIp", ip) || bremse("scAbfrageGesamt", "alle")) return false;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", [GEHEIMNIS_KOPF]: geheimnis, [BESUCHER_IP_KOPF]: ip },
      body: JSON.stringify({ name }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(ZEITLIMIT_MS),
    });
    if (!r.ok) return false;
    const j = (await r.json()) as { da?: unknown };
    return j?.da === true;
  } catch {
    return false;
  }
}

/**
 * Alter Link aus einer Sacré-Coeur-Mail, den es hier nicht gibt (Einladung, Passwort, E-Mail bestätigen): mit gleichem
 * Pfad und gleicher Query dorthin (lib/sacre-coeur.ts). Den Pfad setzt proxy.ts (x-prepped-pfad), nie der Browser.
 * Nur, wenn SC_DOMAIN gesetzt ist – sonst kehrt die Funktion zurück, und die Seite zeigt ihre normale Meldung.
 */
export async function zuSacreCoeurWennAn(): Promise<void> {
  const pfad = (await headers()).get("x-prepped-pfad");
  const ziel = pfad?.startsWith("/") ? scAdresse(pfad) : null;
  if (ziel) redirect(ziel);
}

/**
 * Stammt der Link zum Bestätigen der E-Mail von einer anderen Installation? Better Auth signiert ihn als JWT (HS256)
 * mit BETTER_AUTH_SECRET – passt die Unterschrift nicht zu unserem Geheimnis, kommt er nicht von hier. (Ein
 * abgelaufener eigener Link hat eine gültige Unterschrift und bleibt hier.)
 */
export function fremderBestaetigungsLink(token: string): boolean {
  const teile = token.split(".");
  const geheimnis = process.env.BETTER_AUTH_SECRET;
  if (teile.length !== 3 || !geheimnis) return false;
  const soll = createHmac("sha256", geheimnis).update(`${teile[0]}.${teile[1]}`).digest();
  const ist = Buffer.from(teile[2], "base64url");
  return ist.length !== soll.length || !timingSafeEqual(ist, soll);
}
