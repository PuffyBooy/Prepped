import "server-only";

/**
 * Sehr einfache Bremse gegen Durchprobieren (z. B. des Klassen-Codes).
 * Merkt sich Versuche pro Schlüssel (meist die IP-Adresse) im Speicher des Servers.
 * Reicht für unsere kleine Seite, weil nur ein App-Container läuft.
 */
const versuche = new Map<string, number[]>();

export function versuchErlaubt(schluessel: string, max: number, fensterMinuten: number): boolean {
  const jetzt = Date.now();
  const grenze = jetzt - fensterMinuten * 60 * 1000;
  const liste = (versuche.get(schluessel) ?? []).filter((t) => t > grenze);
  if (liste.length >= max) {
    versuche.set(schluessel, liste);
    return false;
  }
  liste.push(jetzt);
  versuche.set(schluessel, liste);
  // Aufräumen, damit die Liste nicht endlos wächst
  if (versuche.size > 5000) for (const [k, v] of versuche) if (v.every((t) => t <= grenze)) versuche.delete(k);
  return true;
}

/** IP-Adresse der Anfrage (Caddy setzt X-Forwarded-For). */
export function ipAusHeadern(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unbekannt";
}
