/**
 * Herkunfts-Kennzeichen (UTM) für Links, die WIR nach außen geben: Mails, Signatur, Social-Posts, Ratgeber.
 * PostHog liest utm_source/utm_medium/utm_campaign beim ersten Seitenaufruf (components/NutzungMessen.tsx lässt im Browser
 * von der Adresse nur den Pfad und utm_* übrig) – so sieht man, woher Besucher und Registrierungen kommen.
 * Regeln (docs/posthog.md → „Links kennzeichnen“): nur kurze feste Wörter, nie Namen, E-Mails oder Kennungen von Personen.
 * NICHT an Einmal-Links mit Token (Passwort setzen, E-Mail bestätigen, Einladung, Eltern-Zustimmung): dort wirft der
 * Browser die Abfrage ohnehin weg (NUR_PFAD), und der Link soll genau so bleiben, wie er erzeugt wurde.
 * Rein (kein Server, kein Browser) – geprüft in tests/einheit/kennzeichen.ts.
 */

export type Kennzeichen = {
  /** utm_source: woher (email, instagram, tiktok, linkedin, …) */
  quelle: string;
  /** utm_medium: welche Art (einladung, erinnerung, signatur, social, ratgeber, outreach, …) */
  medium: string;
  /** utm_campaign: frei, kurz (z. B. pruefung_bald, matura26) */
  kampagne?: string;
};

/** klein, nur a–z 0–9 _ -, höchstens 40 Zeichen (Leerzeichen → _) */
export function kennzeichenWort(w: string): string {
  return w
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40);
}

/**
 * Hängt utm_source/utm_medium/utm_campaign an eine http(s)-Adresse (vor dem #Anker). Schon vorhandene utm_* bleiben
 * (wer genauer gekennzeichnet hat, gewinnt). Andere Adressen (mailto:, kaputt) kommen unverändert zurück.
 */
export function mitKennzeichen(url: string, k: Kennzeichen): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return url;
  if (u.searchParams.has("utm_source")) return url;
  const quelle = kennzeichenWort(k.quelle);
  const medium = kennzeichenWort(k.medium);
  if (!quelle || !medium) return url;
  u.searchParams.set("utm_source", quelle);
  u.searchParams.set("utm_medium", medium);
  const kampagne = k.kampagne ? kennzeichenWort(k.kampagne) : "";
  if (kampagne) u.searchParams.set("utm_campaign", kampagne);
  return u.toString();
}
