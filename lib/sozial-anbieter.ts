import "server-only";

/**
 * Etappe 9 · Anmelden mit Google und Apple (Better Auth socialProviders, lib/auth.ts).
 * Ein Anbieter ist nur da, wenn seine Zugangsdaten in der Umgebung stehen – sonst gibt es ihn technisch nicht
 * (kein Knopf, kein Weg über /api/auth). Sichtbar wird der Knopf zusätzlich nur über den Schalter
 * google_login bzw. apple_login (lib/sozial-login.ts).
 *
 *   Google: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
 *           Weiterleitungs-URI in der Google Cloud Console: <BETTER_AUTH_URL>/api/auth/callback/google
 *   Apple:  APPLE_CLIENT_ID (Services ID), APPLE_CLIENT_SECRET (signiertes JWT aus dem Schlüssel),
 *           optional APPLE_APP_BUNDLE_IDENTIFIER. Return-URL bei Apple: <BETTER_AUTH_URL>/api/auth/callback/apple
 *
 * Ohne Imports, damit lib/auth.ts das ohne Kreis laden kann.
 */

export const SOZIAL_ANBIETER = ["google", "apple"] as const;
export type SozialAnbieter = (typeof SOZIAL_ANBIETER)[number];

export const ANBIETER_NAME: Record<SozialAnbieter, string> = { google: "Google", apple: "Apple" };

export function istSozialAnbieter(s: unknown): s is SozialAnbieter {
  return typeof s === "string" && (SOZIAL_ANBIETER as readonly string[]).includes(s);
}

/** Stehen die Zugangsdaten für den Anbieter in der Umgebung? */
export function anbieterKonfiguriert(a: SozialAnbieter): boolean {
  if (a === "google") return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
  return Boolean(process.env.APPLE_CLIENT_ID?.trim() && process.env.APPLE_CLIENT_SECRET?.trim());
}

/** Vor- und Nachname aus dem Profil des Anbieters (Google liefert given_name/family_name) */
function namenAus(p: { given_name?: unknown; family_name?: unknown; name?: unknown }) {
  const sauber = (s: unknown) =>
    String(s ?? "")
      .replace(/[^\p{L}\p{M} .'-]/gu, "")
      .trim()
      .slice(0, 60);
  let vorname = sauber(p.given_name);
  let nachname = sauber(p.family_name);
  if (!vorname && !nachname && typeof p.name === "string") {
    const teile = sauber(p.name).split(/\s+/);
    vorname = teile.shift() ?? "";
    nachname = teile.join(" ");
  }
  return { vorname, nachname };
}

/** Die socialProviders für Better Auth – nur die konfigurierten */
export function sozialProviders() {
  const p: Record<string, unknown> = {};
  if (anbieterKonfiguriert("google")) {
    p.google = {
      clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      // immer das Google-Konto wählen lassen (Schul-Handys, Familien-PCs)
      prompt: "select_account",
      mapProfileToUser: (profil: { given_name?: string; family_name?: string; name?: string }) => namenAus(profil),
    };
  }
  if (anbieterKonfiguriert("apple")) {
    p.apple = {
      clientId: process.env.APPLE_CLIENT_ID!.trim(),
      clientSecret: process.env.APPLE_CLIENT_SECRET!.trim(),
      ...(process.env.APPLE_APP_BUNDLE_IDENTIFIER?.trim() ? { appBundleIdentifier: process.env.APPLE_APP_BUNDLE_IDENTIFIER.trim() } : {}),
      mapProfileToUser: (profil: { name?: unknown }) => namenAus(profil as { name?: unknown }),
    };
  }
  return p;
}
