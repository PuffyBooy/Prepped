/**
 * Name und Geltungsbereich des Login-Cookies (für lib/auth.ts, proxy.ts und app/konto/aktionen.ts – darum ohne "server-only").
 *
 * Eigenes Präfix „prepped“ statt des Better-Auth-Standards „better-auth“: Sacré Coeur lief bis zum Umschalten unter
 * prepped.at mit dem Standard-Namen, und sein neues Cookie „sc.…“ gilt für die ganze Domain.
 * So verwechselt das neue Prepped nie ein Cookie von Sacré Coeur mit dem eigenen – und erkennt es (lib/sacre-coeur.ts).
 * Über HTTPS steht noch „__Secure-“ davor (Better Auth).
 *
 * Für die Schul-Installation Sacré Coeur (lib/schul-installation.ts) – damit dort beim Wechsel niemand abgemeldet wird:
 *   COOKIE_DOMAIN leer          → wie bisher: Cookie nur für den eigenen Host (prepped.at: immer so).
 *   COOKIE_DOMAIN=prepped.at    → Cookie mit Domain=prepped.at (gilt auch für sacrecoeur.prepped.at) und Präfix „sc“
 *                                 – genau wie das Cookie, das Sacré Coeur bisher gesetzt hat.
 *   COOKIE_PRAEFIX              → anderes Präfix (z. B. falls das Cookie wieder nur für den eigenen Host gelten soll,
 *                                 aber nicht alle abgemeldet werden sollen).
 */

/** Basis-Domain für das Cookie (z. B. prepped.at), oder null = nur der eigene Host */
export function cookieDomain(): string | null {
  const d = (process.env.COOKIE_DOMAIN ?? "").trim().toLowerCase().replace(/^\./, "").replace(/\.$/, "");
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) ? d : null;
}

/** Präfix des Cookies: COOKIE_PRAEFIX, sonst „sc“ mit COOKIE_DOMAIN (wie Sacré Coeur), sonst „prepped“ */
export function cookiePraefix(): string {
  const eigen = (process.env.COOKIE_PRAEFIX ?? "").trim();
  if (/^[a-z][a-z0-9-]{0,30}$/.test(eigen)) return eigen;
  return cookieDomain() ? "sc" : "prepped";
}

/** einmal beim Start gelesen (die .env ändert sich nur mit einem Neustart) */
export const COOKIE_PRAEFIX = cookiePraefix();

/**
 * Basis-Domain der gemeinsamen Adressen (prepped.at): COOKIE_DOMAIN, sonst BASIS_DOMAIN, sonst der Host aus
 * BETTER_AUTH_URL ohne sacrecoeur./test-sc./test./www. vorne. null, wenn es keine richtige Domain ist (localhost in Tests).
 */
export function basisDomain(): string | null {
  let host = cookieDomain() ?? (process.env.BASIS_DOMAIN ?? "").trim().toLowerCase().replace(/\.$/, "");
  if (!host) {
    try {
      host = new URL(process.env.BETTER_AUTH_URL ?? "").hostname.toLowerCase();
    } catch {
      return null;
    }
    host = host.replace(/^(sacrecoeur|test-sc|test|www)\./, "");
  }
  return host.includes(".") && !/^[\d.]+$/.test(host) ? host : null;
}
