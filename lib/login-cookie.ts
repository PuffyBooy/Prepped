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
 *   COOKIE_DOMAIN_ALT=prepped.at → Rückweg (Plan 5.4 Schritt 6): COOKIE_DOMAIN leer, COOKIE_PRAEFIX=sc, und das alte
 *                                 Cookie mit Domain=prepped.at wird beim nächsten Aufruf EINMAL auf den eigenen Host
 *                                 übernommen und für die Basis-Domain gelöscht (cookieAufHost, proxy.ts). Niemand wird
 *                                 abgemeldet, und das Cookie geht danach nicht mehr an andere Adressen unter prepped.at.
 */

/** Basis-Domain für das Cookie (z. B. prepped.at), oder null = nur der eigene Host */
export function cookieDomain(): string | null {
  const d = (process.env.COOKIE_DOMAIN ?? "").trim().toLowerCase().replace(/^\./, "").replace(/\.$/, "");
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) ? d : null;
}

/** Domain, für die das Cookie FRÜHER galt (COOKIE_DOMAIN_ALT) – nur solange COOKIE_DOMAIN leer ist, sonst null */
export function alteCookieDomain(): string | null {
  if (cookieDomain()) return null;
  const d = (process.env.COOKIE_DOMAIN_ALT ?? "").trim().toLowerCase().replace(/^\./, "").replace(/\.$/, "");
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) ? d : null;
}

/** Merker (nur für den eigenen Host): Der Übergang auf den eigenen Host ist in diesem Browser erledigt */
export const HOST_UEBERGANG_COOKIE = "prepped_cookie_host";

/**
 * Set-Cookie-Zeilen für den einmaligen Übergang vom Basis-Domain-Cookie zum Host-Cookie (Plan 5.4 Schritt 6).
 * Für jedes Cookie mit unserem Präfix („sc.session_token“, „sc.session_data“ …):
 *   - nur „session_token“ wird für den eigenen Host neu gesetzt (gleicher Wert, 14 Tage wie lib/auth.ts) –
 *     die übrigen (z. B. der Sitzungs-Zwischenspeicher) baut Better Auth bei Bedarf selbst neu;
 *   - jedes wird für die alte Basis-Domain gelöscht.
 * Dazu der Merker, damit das nur einmal passiert (sonst könnte ein altes Cookie später ein neueres überschreiben).
 * Rein (ohne Next.js), damit tests/einheit/cookie-host.ts es prüfen kann.
 */
export function hostUebergangZeilen(cookies: { name: string; value: string }[], praefix: string, alteDomain: string, sicher: boolean): string[] {
  const zeilen: string[] = [];
  const attr = (domain: string | null, maxAge: number) =>
    `; Path=/${domain ? `; Domain=${domain}` : ""}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${sicher ? "; Secure" : ""}`;
  for (const c of cookies) {
    const kern = c.name.replace(/^__Secure-/, "");
    if (!kern.startsWith(praefix + ".")) continue;
    const secure = c.name.startsWith("__Secure-");
    const a = (domain: string | null, maxAge: number) =>
      `; Path=/${domain ? `; Domain=${domain}` : ""}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
    if (kern === `${praefix}.session_token`) zeilen.push(`${c.name}=${encodeURIComponent(c.value)}${a(null, 60 * 60 * 24 * 14)}`);
    zeilen.push(`${c.name}=${a(alteDomain, 0)}`);
  }
  zeilen.push(`${HOST_UEBERGANG_COOKIE}=1${attr(null, 60 * 60 * 24 * 365)}`);
  return zeilen;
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
