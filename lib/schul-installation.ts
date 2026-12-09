/**
 * Schul-Installation: eine eigene Installation nur für EINE Schule (z. B. sacrecoeur.prepped.at), mit eigener
 * Datenbank. In der .env steht SCHUL_INSTALLATION=<slug der Schule>. Dann:
 * - „/“ ohne Login führt zum Login (keine öffentliche Startseite),
 * - die öffentlichen Seiten von Prepped (Preise, Demo, Schulseiten …) leben auf der Basis-Domain (proxy.ts),
 * - Login, Registrieren und Layout zeigen Logo, Name und Farbe der Schule,
 * - wer sich registriert, kommt gleich zu dieser Schule (app/registrieren/aktionen.ts),
 * - nichts davon in Suchmaschinen (lib/suchmaschinen.ts).
 * Leer = normales Prepped für alle Schulen. Die Schule selbst liest installationsSchule() in lib/schulen.ts.
 *
 * Ohne "server-only", weil proxy.ts das auch braucht.
 */

/** Slug der Schule dieser Installation, oder null = normales Prepped */
export function schulInstallation(): string | null {
  const slug = (process.env.SCHUL_INSTALLATION ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{1,120}$/.test(slug) ? slug : null;
}

export function istSchulInstallation(): boolean {
  return schulInstallation() !== null;
}
