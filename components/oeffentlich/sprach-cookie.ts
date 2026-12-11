import { SPRACH_COOKIE, type Sprache } from "@/lib/sprache";

/** Sprachwahl merken (ein Jahr). Nur nach ausdrücklicher Wahl – eine Vorliebe, kein Tracking (lib/sprache.ts). */
export function spracheMerken(s: Sprache) {
  const sicher = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SPRACH_COOKIE}=${s}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${sicher}`;
}

/** Gemerkte Sprachwahl lesen (oder null) */
export function gemerkteSprache(): string | null {
  const m = new RegExp(`(?:^|; )${SPRACH_COOKIE}=([^;]*)`).exec(document.cookie);
  return m ? m[1] : null;
}
