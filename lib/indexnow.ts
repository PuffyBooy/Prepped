/**
 * IndexNow (https://www.indexnow.org/documentation): prepped.at meldet neue und geänderte öffentliche Seiten selbst
 * an Bing, Yandex, Seznam & Co. (Bing ist die Quelle der ChatGPT-Suche). Ein Aufruf an api.indexnow.org reicht –
 * die Suchmaschinen teilen die Meldungen untereinander.
 *
 *   - Schlüssel: fest hier im Code (er ist ohnehin öffentlich), per INDEXNOW_KEY überschreibbar.
 *   - Schlüsseldatei: /indexnow.txt (app/indexnow.txt/route.ts) – damit prüft die Suchmaschine, dass die Meldung
 *     wirklich von uns kommt (keyLocation im Request).
 *   - Melden: lib/indexnow-melden.ts, einmal pro neuer Version aus dem Zeitplan-Takt.
 *
 * Hier nur die Teile ohne Datenbank und ohne Netz (geprüft in tests/einheit/indexnow.ts).
 */
import { basisUrl, gesperrt } from "@/lib/suchmaschinen";

/** Einmal zufällig erzeugt (32 Hex-Zeichen). Ändern nur zusammen mit der Schlüsseldatei – die kommt von hier. */
const SCHLUESSEL = "afd8c349e5de8a93ab8348399c1e28ec";

/** IndexNow erlaubt 8–128 Zeichen aus a-z, A-Z, 0-9 und „-“ */
const GUELTIG = /^[a-zA-Z0-9-]{8,128}$/;

export const INDEXNOW_ENDPUNKT = "https://api.indexnow.org/indexnow";

/** Höchstens so viele Adressen in einem Request (Vorgabe von IndexNow) */
const MAX_URLS = 10_000;

/** Der Schlüssel: INDEXNOW_KEY aus der .env, wenn gültig, sonst der feste */
export function indexnowSchluessel(): string {
  const env = process.env.INDEXNOW_KEY?.trim();
  return env && GUELTIG.test(env) ? env : SCHLUESSEL;
}

/** Adresse der Schlüsseldatei, z. B. https://prepped.at/indexnow.txt */
export function schluesselAdresse(): string {
  return `${basisUrl().origin}/indexnow.txt`;
}

/**
 * Warum gerade NICHT gemeldet wird – oder null, wenn gemeldet werden darf.
 * Nur im Produktivbetrieb, auf einer öffentlichen https-Adresse, nicht auf gesperrten Installationen
 * (Schul-Installation, Testsysteme, SUCHMASCHINEN=aus) und nicht mit INDEXNOW=aus.
 */
export function grundGegenMelden(): string | null {
  if (process.env.NODE_ENV !== "production") return "nicht produktiv";
  if (process.env.INDEXNOW?.trim().toLowerCase() === "aus") return "INDEXNOW=aus";
  const u = basisUrl();
  if (u.protocol !== "https:") return "keine https-Adresse";
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.includes(":")) return "lokale Adresse";
  if (gesperrt(host)) return "gesperrte Adresse";
  return null;
}

/** Was zuletzt gemeldet wurde (gespeichert in der Einstellung „indexnow_stand“) */
export type IndexnowStand = {
  /** Version (SENTRY_RELEASE), für die zuletzt gemeldet wurde */
  release: string;
  /** Wann zuletzt ALLE Adressen gemeldet wurden (ISO) */
  voll: string;
  /** Adresse → lastModified („“ = ohne Datum) */
  urls: Record<string, string>;
};

/** Alle so viele Tage alles neu melden – Seiten ohne Datum (Startseite, Preise …) ändern sich sonst unbemerkt */
const VOLL_TAGE = 30;

/**
 * Welche Adressen jetzt zu melden sind: beim ersten Mal und alle 30 Tage alle, sonst nur neue Adressen und
 * solche mit geändertem lastModified (Ratgeber mit neuem „aktualisiert“). Dazu der neue Stand zum Speichern.
 */
export function zuMelden(
  eintraege: { url: string; lastModified?: string }[],
  alt: IndexnowStand | null,
  release: string,
  jetzt = new Date(),
): { urls: string[]; stand: IndexnowStand } {
  const urls: Record<string, string> = {};
  for (const e of eintraege) urls[e.url] = e.lastModified ?? "";
  const alleFaellig = !alt || !(jetzt.getTime() - new Date(alt.voll).getTime() < VOLL_TAGE * 24 * 60 * 60 * 1000);
  const melden = alleFaellig ? Object.keys(urls) : Object.keys(urls).filter((u) => alt.urls[u] !== urls[u]);
  return { urls: melden, stand: { release, voll: alleFaellig ? jetzt.toISOString() : alt.voll, urls } };
}

/** Body für POST https://api.indexnow.org/indexnow (nur Adressen der eigenen Domain) */
export function anfrageBauen(urls: string[]) {
  const basis = basisUrl();
  return {
    host: basis.host,
    key: indexnowSchluessel(),
    keyLocation: schluesselAdresse(),
    urlList: urls.filter((u) => new URL(u).host === basis.host).slice(0, MAX_URLS),
  };
}

/**
 * Meldung abschicken (Zeitlimit 10 s). 200 = angenommen, 202 = angenommen, Schlüssel wird noch geprüft.
 * Wirft nie – gibt zurück, ob es geklappt hat. fetch ist austauschbar (Test ohne Netz).
 */
export async function senden(
  body: ReturnType<typeof anfrageBauen>,
  holen: typeof fetch = fetch,
): Promise<{ ok: boolean; status: number; text?: string }> {
  try {
    const r = await holen(INDEXNOW_ENDPUNKT, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const ok = r.status === 200 || r.status === 202;
    return { ok, status: r.status, ...(ok ? {} : { text: (await r.text().catch(() => "")).slice(0, 300) }) };
  } catch (e) {
    return { ok: false, status: 0, text: String(e).slice(0, 300) };
  }
}
