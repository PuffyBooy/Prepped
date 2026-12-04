/**
 * Wow-Momente (Schalter „wow_momente“) und „Bewegung reduzieren“ (Konto → Darstellung).
 * app/layout.tsx setzt an <html>:  data-wow="aus"        wenn der Schalter aus ist
 *                                  data-bewegung="ruhig"  wenn die Person im Konto „Ruhig“ gewählt hat
 *                                  data-bewegung="voll"   wenn sie „Voll“ gewählt hat (auch gegen die Geräte-Einstellung)
 * Ohne Wahl gilt die Einstellung des Geräts (prefers-reduced-motion).
 * Kein "use client": die Konstante braucht auch app/layout.tsx (Server). Die Funktionen nur im Browser aufrufen.
 */
export const BEWEGUNG_COOKIE = "bewegung";
export type BewegungWahl = "auto" | "voll" | "ruhig";

/** Sind die Wow-Momente eingeschaltet (Schalter)? Ohne Browser: nein. */
export function wowAn(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.wow !== "aus";
}

/** Darf sich etwas bewegen (Federn, Funken, Einblenden)? Schalter an UND weder Konto noch Gerät wollen Ruhe. */
export function bewegungAn(): boolean {
  if (!wowAn()) return false;
  const wahl = document.documentElement.dataset.bewegung;
  if (wahl === "ruhig") return false;
  if (wahl === "voll") return true;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function bewegungWahl(): BewegungWahl {
  if (typeof document === "undefined") return "auto";
  const w = document.documentElement.dataset.bewegung;
  return w === "ruhig" || w === "voll" ? w : "auto";
}

export function bewegungSetzen(neu: BewegungWahl) {
  const html = document.documentElement;
  if (neu === "auto") delete html.dataset.bewegung;
  else html.dataset.bewegung = neu;
  document.cookie = neu === "auto" ? `${BEWEGUNG_COOKIE}=; path=/; max-age=0; samesite=lax` : `${BEWEGUNG_COOKIE}=${neu}; path=/; max-age=31536000; samesite=lax`;
}
