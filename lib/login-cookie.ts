/**
 * Name des Login-Cookies (für lib/auth.ts, proxy.ts und app/konto/aktionen.ts – darum ohne "server-only").
 *
 * Eigenes Präfix „prepped“ statt des Better-Auth-Standards „better-auth“: Sacré Coeur lief bis zum Umschalten unter
 * prepped.at mit dem Standard-Namen, und sein neues Cookie „sc.…“ gilt für die ganze Domain (docs/plan-mega.md 5.4).
 * So verwechselt das neue Prepped nie ein Cookie von Sacré Coeur mit dem eigenen – und erkennt es (lib/sacre-coeur.ts).
 * Über HTTPS steht noch „__Secure-“ davor (Better Auth).
 */
export const COOKIE_PRAEFIX = "prepped";
