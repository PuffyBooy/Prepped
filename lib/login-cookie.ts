/**
 * Name und Geltungsbereich des Login-Cookies (für lib/auth.ts und proxy.ts – darum ohne "server-only").
 *
 * Umzug nach sacrecoeur.<basis> (docs/plan-mega.md 5.4, docs/server-zwei-installationen.md):
 *   COOKIE_DOMAIN leer          → wie bisher: Cookie „better-auth.session_token“, nur für den eigenen Host.
 *   COOKIE_DOMAIN=prepped.at    → Cookie „sc.session_token“ mit Domain=prepped.at: gilt für prepped.at UND
 *                                 sacrecoeur.prepped.at. Wer in der Übergangszeit die Seite öffnet, behält seine
 *                                 Sitzung beim Umschalten der Adresse. Das alte Cookie wird beim nächsten Aufruf
 *                                 einmal übernommen und gelöscht (proxy.ts, cookieUebergang).
 *   COOKIE_PRAEFIX              → nur falls das Präfix später anders heißen soll (z. B. wenn das Cookie wieder auf
 *                                 den eigenen Host beschränkt wird, aber nicht alle abgemeldet werden sollen).
 * Über HTTPS steht vor jedem Namen noch „__Secure-“ (von Better Auth, darf nur mit Secure gesetzt werden).
 */

/** Better-Auth-Standard – so hieß das Cookie bis zum Umzug */
export const ALTES_PRAEFIX = "better-auth";

/** Basis-Domain für das Cookie (z. B. prepped.at), oder null = nur der eigene Host wie bisher */
export function cookieDomain(): string | null {
  const d = (process.env.COOKIE_DOMAIN ?? "").trim().toLowerCase().replace(/^\./, "").replace(/\.$/, "");
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) ? d : null;
}

export function cookiePraefix(): string {
  const eigen = (process.env.COOKIE_PRAEFIX ?? "").trim();
  if (/^[a-z][a-z0-9-]{0,30}$/.test(eigen)) return eigen;
  return cookieDomain() ? "sc" : ALTES_PRAEFIX;
}

/** über HTTPS (am Server immer) – dann mit __Secure-Präfix, wie lib/auth.ts useSecureCookies */
export function sichereCookies() {
  return (process.env.BETTER_AUTH_URL ?? "").startsWith("https://");
}

/** voller Name des Sitzungs-Cookies, z. B. __Secure-sc.session_token */
export function sitzungsCookie(praefix = cookiePraefix()) {
  return `${sichereCookies() ? "__Secure-" : ""}${praefix}.session_token`;
}

/**
 * Basis-Domain der gemeinsamen Adressen (prepped.at): COOKIE_DOMAIN, sonst BASIS_DOMAIN, sonst der Host aus
 * BETTER_AUTH_URL ohne sacrecoeur./test-sc. vorne. null, wenn es keine richtige Domain ist (localhost in Tests).
 */
export function basisDomain(): string | null {
  const fest = cookieDomain() ?? (process.env.BASIS_DOMAIN ?? "").trim().toLowerCase().replace(/\.$/, "");
  let host = fest;
  if (!host) {
    try {
      host = new URL(process.env.BETTER_AUTH_URL ?? "").hostname.toLowerCase();
    } catch {
      return null;
    }
    host = host.replace(/^(sacrecoeur|test-sc)\./, "");
  }
  return host.includes(".") && !/^[\d.]+$/.test(host) ? host : null;
}
