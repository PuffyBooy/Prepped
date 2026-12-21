/**
 * Mehrsprachigkeit (ab 11.12.2026): EIN Prepped mit eingebautem Sprachsystem, keine Kopie pro Sprache.
 *
 * So funktioniert es:
 * - Deutsch ist die Standardsprache und bleibt ohne Vorsilbe (prepped.at/preise). Jede weitere Sprache bekommt ihre
 *   Vorsilbe (prepped.at/en/pricing).
 * - proxy.ts erkennt die Vorsilbe, schreibt die Anfrage intern auf die deutsche Seite um (dieselbe Seite, derselbe Code)
 *   und setzt den Header SPRACH_HEADER. Die Seite liest die Sprache mit spracheAktuell() (lib/sprache-server.ts) und
 *   nimmt ihre Texte aus der passenden Sprachdatei.
 * - Wer einmal eine Sprache gewählt hat (Sprach-Hinweis oder Umschalter in der Fußzeile), bekommt sie gemerkt
 *   (Cookie SPRACH_COOKIE) und wird auf öffentlichen Seiten automatisch in diese Sprache geschickt. Beim ersten Besuch
 *   schlägt der Sprach-Hinweis (components/oeffentlich/SprachHinweis.tsx) die Browser-Sprache vor – ohne automatische
 *   Umleitung, damit Google beide Fassungen sieht.
 *
 * Neue Sprache hinzufügen (z. B. Spanisch):
 *   1. In SPRACHEN eintragen und SPRACH_CODES um den Code ergänzen.
 *   2. In SEITEN pro Seite die Adresse in der neuen Sprache eintragen (fehlt sie, gibt es die Seite dort noch nicht).
 *   3. Die Texte übersetzen: in jeder Sprachdatei (texte.ts neben der Seite, lib/texte/*.ts) ein Objekt für die neue
 *      Sprache. TypeScript meldet jede fehlende Übersetzung, weil alle Sprachen dieselbe Form wie Deutsch haben müssen.
 *      Übersetzen kann Claude: die deutsche Fassung jeder Sprachdatei vorgeben, das neue Objekt zurückbekommen, durchlesen.
 *   Ratgeber-Artikel und Rechtstexte gibt es pro Sprache eigens (lib/ratgeber/<sprache>/, app/datenschutz/…).
 *
 * Ohne Node-Module, weil proxy.ts und der Browser das auch verwenden.
 */

export const SPRACH_CODES = ["de", "en"] as const;
export type Sprache = (typeof SPRACH_CODES)[number];

export const STANDARD_SPRACHE: Sprache = "de";

/**
 * Sprachdatei: dieselben Texte in jeder Sprache. Muster:
 *   const de = { titel: "Preise", hinweis: (bis: string) => `Gratis bis ${bis}` };
 *   export const TEXTE: Sprachdatei<typeof de> = { de, en: { titel: "Pricing", hinweis: (bis) => `Free until ${bis}` } };
 * Fehlt eine Sprache oder ein Text, meldet TypeScript das (npm run typecheck).
 */
export type Sprachdatei<T> = Record<Sprache, T>;

export type SprachInfo = {
  code: Sprache;
  /** Name in der Sprache selbst (für den Umschalter) */
  name: string;
  /** hreflang für Google (de-AT: Prepped richtet sich an Österreich) */
  hreflang: string;
  /** Open-Graph-Locale */
  og: string;
  /** Datumsformat (Intl) */
  intl: string;
};

export const SPRACHEN: Record<Sprache, SprachInfo> = {
  de: { code: "de", name: "Deutsch", hreflang: "de-AT", og: "de_AT", intl: "de-AT" },
  en: { code: "en", name: "English", hreflang: "en", og: "en_GB", intl: "en-GB" },
};

/** Header, den proxy.ts setzt (der Browser kann ihn nicht vorgeben, proxy.ts löscht ihn vorher) */
export const SPRACH_HEADER = "x-prepped-sprache";
/** Gemerkte Sprachwahl (nur nach ausdrücklicher Wahl; Vorliebe, kein Tracking) */
export const SPRACH_COOKIE = "prepped_sprache";

export function istSprache(wert: unknown): wert is Sprache {
  return typeof wert === "string" && (SPRACH_CODES as readonly string[]).includes(wert);
}

/**
 * Öffentliche Seiten mit Übersetzung: deutscher Pfad → Pfad in der anderen Sprache (ohne Vorsilbe).
 * Eine Seite, die hier für eine Sprache fehlt, gibt es in dieser Sprache (noch) nicht.
 */
export const SEITEN: Record<string, Partial<Record<Exclude<Sprache, "de">, string>>> = {
  "/": { en: "/" },
  "/funktionen": { en: "/features" },
  "/so-funktionierts": { en: "/how-it-works" },
  "/preise": { en: "/pricing" },
  "/fuer-schulen": { en: "/for-schools" },
  "/hilfe": { en: "/faq" },
  "/kontakt": { en: "/contact" },
  "/fuer-eltern": { en: "/for-parents" },
  "/ueber-uns": { en: "/about" },
  "/kooperationen": { en: "/partners" },
  "/ratgeber": { en: "/guides" },
  "/notenrechner": { en: "/grade-calculator" },
  "/datenschutz": { en: "/privacy" },
  "/nutzungsbedingungen": { en: "/terms" },
  "/impressum": { en: "/imprint" },
};

/** Bereiche mit Unterseiten (Ratgeber-Artikel): deutsches Präfix → Präfix pro Sprache */
export const BEREICHE: Record<string, Partial<Record<Exclude<Sprache, "de">, string>>> = {
  "/ratgeber/": { en: "/guides/" },
};

/**
 * Adresse einer Seite in einer Sprache, z. B. pfadFuer("en", "/preise") = "/en/pricing", pfadFuer("de", "/preise") =
 * "/preise". Gibt es die Seite in der Sprache nicht, kommt null.
 */
export function pfadFuer(sprache: Sprache, dePfad: string): string | null {
  if (sprache === "de") return dePfad;
  const direkt = SEITEN[dePfad]?.[sprache];
  if (direkt) return direkt === "/" ? `/${sprache}` : `/${sprache}${direkt}`;
  for (const [de, ziel] of Object.entries(BEREICHE)) {
    const z = ziel[sprache];
    if (z && dePfad.startsWith(de) && dePfad.length > de.length) return `/${sprache}${z}${dePfad.slice(de.length)}`;
  }
  return null;
}

/** Wie pfadFuer, aber nie null: Seiten ohne Übersetzung bleiben auf Deutsch (z. B. /login, /hilfe) */
export function link(sprache: Sprache, dePfad: string): string {
  const [pfad, rest] = trennen(dePfad);
  return (pfadFuer(sprache, pfad) ?? pfad) + rest;
}

function trennen(pfad: string): [string, string] {
  const i = pfad.search(/[?#]/);
  return i < 0 ? [pfad, ""] : [pfad.slice(0, i), pfad.slice(i)];
}

/**
 * Aufgerufene Adresse lesen: Hat sie eine Sprach-Vorsilbe (/en, /en/…)? Dann Sprache und deutscher Pfad der Seite.
 * dePfad = null: Vorsilbe da, aber diese Seite gibt es in der Sprache nicht.
 * null: keine Sprach-Vorsilbe (deutsche Adresse).
 */
export function ausAdresse(pathname: string): { sprache: Sprache; dePfad: string | null } | null {
  const m = /^\/([a-z]{2})(\/.*)?$/.exec(pathname);
  if (!m || !istSprache(m[1]) || m[1] === STANDARD_SPRACHE) return null;
  const sprache = m[1] as Exclude<Sprache, "de">;
  const rest = (m[2] ?? "/").replace(/\/+$/, "") || "/";
  for (const [de, ziele] of Object.entries(SEITEN)) if (ziele[sprache] === rest) return { sprache, dePfad: de };
  for (const [de, ziele] of Object.entries(BEREICHE)) {
    const z = ziele[sprache];
    if (z && rest.startsWith(z) && rest.length > z.length) return { sprache, dePfad: de + rest.slice(z.length) };
  }
  return { sprache, dePfad: null };
}

/**
 * Alle Fassungen einer Seite: Sprache → Adresse (nur Sprachen, in denen es die Seite gibt). Nur feste Seiten (SEITEN):
 * Ratgeber-Artikel sind pro Sprache eigene Texte und geben ihre Fassungen selbst an.
 */
export function fassungen(dePfad: string): Partial<Record<Sprache, string>> {
  const aus: Partial<Record<Sprache, string>> = {};
  if (!(dePfad in SEITEN)) return aus;
  for (const s of SPRACH_CODES) {
    const p = pfadFuer(s, dePfad);
    if (p) aus[s] = p;
  }
  return aus;
}

/**
 * Beste unterstützte Sprache aus der Browser-Liste (navigator.languages oder Accept-Language), z. B. ["en-US", "de"] →
 * "en". Keine passende: null.
 */
export function bevorzugteSprache(liste: readonly string[]): Sprache | null {
  for (const eintrag of liste) {
    const code = eintrag.trim().toLowerCase().split(/[-_;]/)[0];
    if (istSprache(code)) return code;
  }
  return null;
}

/** Accept-Language-Header in eine Liste (nach q sortiert) */
export function acceptLanguageListe(kopf: string | null | undefined): string[] {
  if (!kopf) return [];
  return kopf
    .split(",")
    .map((teil) => {
      const [tag, ...rest] = teil.trim().split(";");
      const q = rest.map((r) => /^q=([\d.]+)$/.exec(r.trim())?.[1]).find(Boolean);
      return { tag, q: q ? Number(q) : 1 };
    })
    .filter((x) => x.tag && x.q > 0)
    .sort((a, b) => b.q - a.q)
    .map((x) => x.tag);
}

/**
 * Etappe 2 – Sprache der App: Seiten ohne Sprach-Vorsilbe (App, Login, Hilfe …) folgen der gewählten Sprache (Cookie
 * SPRACH_COOKIE, gesetzt im Konto, im Sprach-Hinweis oder im Umschalter unten). Ausgenommen sind öffentliche Seiten,
 * die eine eigene Adresse pro Sprache haben (SEITEN, BEREICHE) oder nur Deutsch sind (Schulseiten, Presse) – die
 * bestimmt allein die Adresse.
 */
const NUR_ADRESSE = ["/schulen", "/schule/", "/presse", "/ratgeber"];

export function folgtGewaehlterSprache(dePfad: string): boolean {
  if (dePfad in SEITEN) return false;
  if (Object.keys(BEREICHE).some((b) => dePfad.startsWith(b))) return false;
  return !NUR_ADRESSE.some((p) => dePfad === p || dePfad.startsWith(p.endsWith("/") ? p : p + "/"));
}
