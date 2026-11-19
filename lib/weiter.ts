/**
 * Wohin nach dem Login? Nur eigene Seiten (z. B. „/abgaben/12“ aus einer Teams-Aufgabe) – nie eine fremde Adresse
 * („//boese.example“, „https://…“), sonst könnte ein Link Leute nach dem Login auf eine fremde Seite schicken.
 */
export function sichererPfad(p: unknown): string | null {
  if (typeof p !== "string" || p.length > 500) return null;
  if (!p.startsWith("/") || p.startsWith("//") || p.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(p)) return null;
  if (/^\/(login|registrieren|api|passwort-|email-bestaetigen)/.test(p)) return null;
  return p;
}
