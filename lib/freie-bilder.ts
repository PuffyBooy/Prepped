import "server-only";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, material, webbild } from "@/lib/db/schema";
import {
  enthaeltSperrwort,
  ERLAUBTE_MIME,
  htmlZuText,
  kategorienGesperrt,
  lizenzPruefen,
  nasaPruefen,
  OPENVERSE_LIZENZEN,
  openverseLizenzName,
  sichereUrl,
  suchbegriffPruefen,
  type LizenzOk,
} from "@/lib/freie-bilder-lizenz";
import { DATEN_REGEL, datenAttribut } from "@/lib/ki-sicher";
import { dateiLoeschenWennFrei, MATERIAL_ORDNER } from "@/lib/material";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { KI_MODELLE, kiApiKey } from "@/lib/tutor";

/**
 * Freie Bilder aus dem Internet (Schalter freie_bilder): Baukasten („Bild suchen“) und KI-Seitenbau (Baustein „bild“ mit
 * „suche“) holen passende Bilder aus einer festen Liste freier Quellen – nur über deren offizielle API, nur am Server:
 *   1. Wikimedia Commons (Action API, Lizenz aus extmetadata)
 *   2. NASA Image and Video Library (gemeinfrei, außer Credit/Copyright nennt Dritte)
 *   3. Openverse als zusätzlicher Suchindex, beschränkt auf freie Lizenzen und Quellen unserer Liste; Commons-Treffer werden
 *      an der Originalquelle (Commons) nachgeprüft
 * Harte Regeln im Code (lib/freie-bilder-lizenz.ts): Lizenz und Urheber liest der Server aus den Metadaten, nie die KI.
 * Das Bild wird auf UNSEREN Server kopiert (kein Hotlinking), auf höchstens 1280 px verkleinert (nur skaliert, nie
 * bearbeitet), vorher prüft die KI (Haiku, Bild) streng auf Kinderschutz. Gespeichert als Material plus Lizenz-Schnappschuss
 * (Tabelle webbild). Ohne KI-Key, ohne Budget oder bei Fehlern: kein Bild.
 *
 * Basis-Adressen per Umgebungsvariable (für den Test-Mock): FREIE_BILDER_COMMONS_API, FREIE_BILDER_NASA_API,
 * FREIE_BILDER_OPENVERSE_API.
 */

export type Quelle = "commons" | "nasa" | "openverse";

export type Treffer = {
  /** commons:File:… | nasa:<id> | openverse:<uuid> */
  schluessel: string;
  quelle: Quelle;
  quelleName: string;
  titel: string;
  lizenz: LizenzOk;
  dateiSeite: string;
  /** Adresse der Datei (~1280 px); bei NASA erst beim Übernehmen bekannt (leer) */
  bildUrl: string;
  vorschauUrl: string;
  /** NASA: id für /asset */
  nasaId?: string;
};

/** Für die Anzeige im Browser: ohne Adressen bei Dritten, Vorschau als data:-URL vom eigenen Server */
export type TrefferAnzeige = { schluessel: string; titel: string; urheber: string; lizenz: string; lizenzUrl: string; quelle: string; dateiSeite: string; vorschau: string };

/* ------------------------------ Netz ------------------------------ */

const BASIS = () => ({
  commons: process.env.FREIE_BILDER_COMMONS_API || "https://commons.wikimedia.org/w/api.php",
  nasa: (process.env.FREIE_BILDER_NASA_API || "https://images-api.nasa.gov").replace(/\/$/, ""),
  openverse: (process.env.FREIE_BILDER_OPENVERSE_API || "https://api.openverse.org").replace(/\/$/, ""),
});

/** Wikimedia verlangt einen aussagekräftigen User-Agent mit Kontakt – ohne private Daten */
const USER_AGENT = "PreppedLernplattform/1.0 (https://prepped.at; Bildsuche fuer Lernseiten)";

/** Bilder dürfen nur von diesen Rechnern kommen (dazu die Rechner der Basis-Adressen) */
const BILD_HOSTS = ["upload.wikimedia.org", "commons.wikimedia.org", "images-assets.nasa.gov", "images-api.nasa.gov", "api.openverse.org", "images.metmuseum.org", "ids.si.edu"];

/** Openverse: nur diese Quellen (source=…) */
const OPENVERSE_QUELLEN: Record<string, string> = {
  wikimedia: "Wikimedia Commons",
  nasa: "NASA",
  met: "The Metropolitan Museum of Art",
  smithsonian_national_museum_of_natural_history: "Smithsonian",
  smithsonian_national_air_and_space_museum: "Smithsonian",
  smithsonian_american_art_museum: "Smithsonian",
  smithsonian_national_museum_of_american_history: "Smithsonian",
};

function erlaubteHosts() {
  const b = BASIS();
  const extra = [b.commons, b.nasa, b.openverse].map((u) => {
    try {
      return new URL(u).host;
    } catch {
      return "";
    }
  });
  return new Set([...BILD_HOSTS, ...extra.filter(Boolean)]);
}

/** http nur für Rechner aus den Umgebungsvariablen (Test-Mock), sonst https */
function urlErlaubt(u: string): URL | null {
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    return null;
  }
  const hosts = erlaubteHosts();
  if (!hosts.has(url.host)) return null;
  if (url.protocol === "https:") return url;
  if (url.protocol === "http:" && !BILD_HOSTS.includes(url.host)) return url;
  // NASA liefert Asset-Adressen oft mit http:// – auf https heben
  if (url.protocol === "http:" && BILD_HOSTS.includes(url.host)) {
    url.protocol = "https:";
    return url;
  }
  return null;
}

/** höchstens 3 Anfragen gleichzeitig je Rechner (Commons-Regel) */
const laufend = new Map<string, number>();
const warteschlange = new Map<string, (() => void)[]>();
async function platz(host: string) {
  if ((laufend.get(host) ?? 0) < 3) {
    laufend.set(host, (laufend.get(host) ?? 0) + 1);
    return;
  }
  await new Promise<void>((r) => warteschlange.set(host, [...(warteschlange.get(host) ?? []), r]));
  laufend.set(host, (laufend.get(host) ?? 0) + 1);
}
function frei(host: string) {
  laufend.set(host, Math.max(0, (laufend.get(host) ?? 1) - 1));
  const w = warteschlange.get(host);
  const naechster = w?.shift();
  if (naechster) naechster();
}

class NetzFehler extends Error {}

/** Holt eine Adresse (nur erlaubte Rechner, Weiterleitungen geprüft, Größe begrenzt, Retry-After beachtet) */
async function holen(adresse: string, maxBytes: number, versuch = 0): Promise<{ daten: Buffer; typ: string }> {
  const start = urlErlaubt(adresse);
  if (!start) throw new NetzFehler(`Adresse nicht erlaubt: ${adresse.slice(0, 120)}`);
  let url: URL = start;
  for (let sprung = 0; sprung < 4; sprung++) {
    const host = url.host;
    await platz(host);
    let antwort: Response;
    try {
      antwort = await fetch(url, { headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT, Accept: "*/*" }, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    } finally {
      frei(host);
    }
    if (antwort.status >= 300 && antwort.status < 400) {
      const ziel = antwort.headers.get("location");
      const naechste: URL | null = ziel ? urlErlaubt(new URL(ziel, url).toString()) : null;
      if (!naechste) throw new NetzFehler("Weiterleitung nicht erlaubt");
      url = naechste;
      continue;
    }
    if ((antwort.status === 429 || antwort.status === 503) && versuch < 1) {
      const warten = Math.min(10, Math.max(1, Number(antwort.headers.get("retry-after")) || 2));
      await new Promise((r) => setTimeout(r, warten * 1000));
      return holen(adresse, maxBytes, versuch + 1);
    }
    if (!antwort.ok) throw new NetzFehler(`HTTP ${antwort.status} von ${host}`);
    const laenge = Number(antwort.headers.get("content-length") || 0);
    if (laenge > maxBytes) throw new NetzFehler("Datei zu groß");
    const teile: Buffer[] = [];
    let n = 0;
    const leser = antwort.body?.getReader();
    if (!leser) throw new NetzFehler("leere Antwort");
    for (;;) {
      const { done, value } = await leser.read();
      if (done) break;
      n += value.length;
      if (n > maxBytes) {
        await leser.cancel().catch(() => {});
        throw new NetzFehler("Datei zu groß");
      }
      teile.push(Buffer.from(value));
    }
    return { daten: Buffer.concat(teile), typ: antwort.headers.get("content-type") ?? "" };
  }
  throw new NetzFehler("zu viele Weiterleitungen");
}

async function jsonHolen(adresse: string): Promise<unknown> {
  const { daten } = await holen(adresse, 5 * 1024 * 1024);
  return JSON.parse(daten.toString("utf8"));
}

/* ------------------------------ Zwischenspeicher ------------------------------ */

const speicher = new Map<string, { bis: number; wert: unknown }>();
async function gemerkt<T>(schluessel: string, minuten: number, f: () => Promise<T>): Promise<T> {
  const s = speicher.get(schluessel);
  if (s && s.bis > Date.now()) return s.wert as T;
  const wert = await f();
  if (speicher.size > 600) for (const [k, v] of speicher) if (v.bis < Date.now() || speicher.size > 500) speicher.delete(k);
  speicher.set(schluessel, { bis: Date.now() + minuten * 60_000, wert });
  return wert;
}

/* ------------------------------ Quellen ------------------------------ */

const o = (x: unknown) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {});
const s = (x: unknown) => (typeof x === "string" ? x : typeof x === "number" ? String(x) : "");
const titelOhneDatei = (t: string) => t.replace(/^File:/i, "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/_/g, " ").trim();
/** Ein Titel mit gesperrten Wörtern (z. B. „nude“) kommt nicht in Frage */
const titelOk = (t: string) => !enthaeltSperrwort(t);

const COMMONS_META = "LicenseShortName|LicenseUrl|Artist|Credit|AttributionRequired|UsageTerms|ObjectName|Categories|NonFree|Restrictions";

function commonsParams(extra: Record<string, string>) {
  const p = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|extmetadata|size|mime",
    iiurlwidth: "1280",
    iiextmetadatafilter: COMMONS_META,
    iiextmetadatalanguage: "de",
    maxlag: "5",
    ...extra,
  });
  return `${BASIS().commons}?${p.toString()}`;
}

/** Eine Seite aus der Commons-Antwort → Treffer (oder null, wenn Regeln verletzt) */
function commonsTreffer(seite: Record<string, unknown>): Treffer | null {
  const titel = s(seite.title);
  const info = o((seite.imageinfo as unknown[] | undefined)?.[0]);
  if (!titel || !info.url) return null;
  const mime = s(info.mime);
  if (!ERLAUBTE_MIME.includes(mime)) return null;
  const meta = o(info.extmetadata);
  const w = (k: string) => s(o(meta[k]).value);
  if (kategorienGesperrt(w("Categories"))) return null;
  if (/personality|trademark|insignia/i.test(w("Restrictions")) && /logo/i.test(titel)) return null;
  const lizenz = lizenzPruefen({ kurzname: w("LicenseShortName"), url: w("LicenseUrl"), urheber: w("Artist"), nutzung: w("UsageTerms"), nichtFrei: /^true$/i.test(w("NonFree")) });
  if (!lizenz.ok) return null;
  // SVG nie selbst ausliefern: nur das PNG-Vorschaubild der Quelle
  const thumb = sichereUrl(s(info.thumburl));
  if (mime === "image/svg+xml" && !thumb) return null;
  const bildUrl = thumb || sichereUrl(s(info.url));
  if (!bildUrl) return null;
  const name = htmlZuText(w("ObjectName")) || titelOhneDatei(titel);
  if (!titelOk(name) || !titelOk(titel)) return null;
  return {
    schluessel: `commons:${titel}`,
    quelle: "commons",
    quelleName: "Wikimedia Commons",
    titel: name.slice(0, 200),
    lizenz,
    dateiSeite: sichereUrl(s(info.descriptionurl)) || `https://commons.wikimedia.org/wiki/${encodeURIComponent(titel.replace(/ /g, "_"))}`,
    bildUrl,
    vorschauUrl: bildUrl.replace(/\/\d+px-([^/]+)$/, "/330px-$1"),
  };
}

function commonsSeiten(j: unknown) {
  const seiten = (o(o(j).query).pages as unknown[] | undefined) ?? [];
  return seiten.map(o).sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0));
}

async function commonsSuchen(q: string): Promise<Treffer[]> {
  const j = await jsonHolen(commonsParams({ generator: "search", gsrsearch: `${q} filetype:bitmap|drawing`, gsrnamespace: "6", gsrlimit: "20" }));
  return commonsSeiten(j).map(commonsTreffer).filter((t): t is Treffer => t !== null);
}

async function commonsDatei(titel: string): Promise<Treffer | null> {
  if (!/^File:/i.test(titel)) return null;
  const j = await jsonHolen(commonsParams({ titles: titel }));
  const seite = commonsSeiten(j)[0];
  return seite ? commonsTreffer(seite) : null;
}

function nasaTreffer(item: Record<string, unknown>): Treffer | null {
  const d = o((item.data as unknown[] | undefined)?.[0]);
  const id = s(d.nasa_id);
  if (!id || s(d.media_type) !== "image") return null;
  const titel = htmlZuText(s(d.title));
  const lizenz = nasaPruefen({ titel, beschreibung: s(d.description), fotograf: s(d.photographer), zweiterUrheber: s(d.secondary_creator), center: s(d.center) });
  if (!lizenz.ok || !titelOk(titel)) return null;
  const vorschau = ((item.links as unknown[] | undefined) ?? []).map(o).find((l) => s(l.rel) === "preview" && s(l.render) === "image");
  return {
    schluessel: `nasa:${id}`,
    quelle: "nasa",
    quelleName: "NASA",
    titel: (titel || id).slice(0, 200),
    lizenz,
    dateiSeite: `https://images.nasa.gov/details/${encodeURIComponent(id)}`,
    bildUrl: "",
    vorschauUrl: s(vorschau?.href),
    nasaId: id,
  };
}

async function nasaSuchen(q: string): Promise<Treffer[]> {
  const j = await jsonHolen(`${BASIS().nasa}/search?${new URLSearchParams({ q, media_type: "image", page_size: "20" })}`);
  const items = ((o(o(j).collection).items as unknown[] | undefined) ?? []).map(o);
  return items.map(nasaTreffer).filter((t): t is Treffer => t !== null);
}

async function nasaDatei(id: string): Promise<Treffer | null> {
  const j = await jsonHolen(`${BASIS().nasa}/search?${new URLSearchParams({ nasa_id: id, media_type: "image" })}`);
  const item = ((o(o(j).collection).items as unknown[] | undefined) ?? []).map(o)[0];
  return item ? nasaTreffer(item) : null;
}

/** NASA: Datei in passender Größe (~large, sonst ~medium, sonst ~orig) */
async function nasaBildUrl(id: string): Promise<string> {
  const j = await jsonHolen(`${BASIS().nasa}/asset/${encodeURIComponent(id)}`);
  const hrefs = ((o(o(j).collection).items as unknown[] | undefined) ?? []).map((x) => s(o(x).href)).filter((h) => /\.(jpe?g|png)$/i.test(h));
  return hrefs.find((h) => /~large\./i.test(h)) ?? hrefs.find((h) => /~medium\./i.test(h)) ?? hrefs.find((h) => /~orig\./i.test(h)) ?? "";
}

/** Openverse-Ergebnis → Treffer; Commons-Bilder werden an der Quelle nachgeprüft */
async function openverseTreffer(r: Record<string, unknown>): Promise<Treffer | null> {
  const quelle = s(r.source);
  if (!(quelle in OPENVERSE_QUELLEN) || r.mature === true) return null;
  if (quelle === "wikimedia") {
    const m = /\/wiki\/(File:[^?#]+)/i.exec(s(r.foreign_landing_url));
    return m ? commonsDatei(decodeURIComponent(m[1]).replace(/_/g, " ")).catch(() => null) : null;
  }
  const lizenz = lizenzPruefen({ kurzname: openverseLizenzName(s(r.license), s(r.license_version)), url: s(r.license_url), urheber: s(r.creator) });
  const titel = htmlZuText(s(r.title));
  const bildUrl = sichereUrl(s(r.url));
  if (!lizenz.ok || !bildUrl || !urlErlaubt(bildUrl) || !titelOk(titel)) return null;
  if (s(r.filetype) && !["jpg", "jpeg", "png", "webp"].includes(s(r.filetype).toLowerCase())) return null;
  return {
    schluessel: `openverse:${s(r.id)}`,
    quelle: "openverse",
    quelleName: `${OPENVERSE_QUELLEN[quelle]} (über Openverse)`,
    titel: (titel || "Bild").slice(0, 200),
    lizenz,
    dateiSeite: sichereUrl(s(r.foreign_landing_url)),
    bildUrl,
    vorschauUrl: sichereUrl(s(r.thumbnail)) || bildUrl,
  };
}

async function openverseSuchen(q: string): Promise<Treffer[]> {
  const p = new URLSearchParams({ q, license: OPENVERSE_LIZENZEN, source: Object.keys(OPENVERSE_QUELLEN).join(","), mature: "false", page_size: "20" });
  const j = await jsonHolen(`${BASIS().openverse}/v1/images/?${p}`);
  const liste = ((o(j).results as unknown[] | undefined) ?? []).map(o);
  const aus = await Promise.all(liste.map((r) => openverseTreffer(r).catch(() => null)));
  return aus.filter((t): t is Treffer => t !== null);
}

async function openverseDatei(id: string): Promise<Treffer | null> {
  if (!/^[0-9a-f-]{8,64}$/i.test(id)) return null;
  return openverseTreffer(o(await jsonHolen(`${BASIS().openverse}/v1/images/${id}/`)));
}

/* ------------------------------ Suchen ------------------------------ */

/**
 * Suchen in allen Quellen (abwechselnd gemischt, Doppelte weg). Wirft NutzerFehler-artige Texte nicht – gibt bei einem
 * gesperrten Suchbegriff { fehler } zurück. Ergebnisse 30 Minuten im Speicher.
 */
export async function bilderSuchen(suche: string): Promise<{ treffer: Treffer[]; fehler?: string }> {
  const q = suche.replace(/\s+/g, " ").trim().slice(0, 120);
  const sperre = suchbegriffPruefen(q);
  if (sperre) return { treffer: [], fehler: sperre };
  const treffer = await gemerkt(`suche:${q.toLowerCase()}`, 30, async () => {
    const [a, b, c] = await Promise.all([commonsSuchen(q).catch(() => []), nasaSuchen(q).catch(() => []), openverseSuchen(q).catch(() => [])]);
    const aus: Treffer[] = [];
    const da = new Set<string>();
    for (let i = 0; i < 20; i++)
      for (const liste of [a, b, c]) {
        const t = liste[i];
        if (t && !da.has(t.schluessel)) {
          da.add(t.schluessel);
          aus.push(t);
        }
      }
    return aus.slice(0, 30);
  });
  return { treffer };
}

/** Treffer frisch an der Quelle nachsehen (der Browser schickt nur den Schlüssel – Lizenz liest immer der Server) */
export async function trefferLesen(schluessel: string): Promise<Treffer | null> {
  const [art, ...rest] = schluessel.split(":");
  const id = rest.join(":");
  if (!id || id.length > 300) return null;
  return gemerkt(`datei:${schluessel}`, 60, async () => {
    if (art === "commons") return commonsDatei(id);
    if (art === "nasa") return nasaDatei(id);
    if (art === "openverse") return openverseDatei(id);
    return null;
  }).catch(() => null);
}

/** Vorschaubilder (240 px, WebP) als data:-URL – der Browser lädt nichts von fremden Servern */
export async function mitVorschau(treffer: Treffer[], max = 12): Promise<TrefferAnzeige[]> {
  const sharp = (await import("sharp")).default;
  const aus = await Promise.all(
    treffer.slice(0, max).map(async (t) => {
      try {
        const vorschau = await gemerkt(`vorschau:${t.vorschauUrl}`, 60, async () => {
          const { daten } = await holen(t.vorschauUrl, 3 * 1024 * 1024);
          const bild = await sharp(daten, { failOn: "error", limitInputPixels: 50_000_000 }).rotate().resize({ width: 240, height: 240, fit: "inside", withoutEnlargement: true }).webp({ quality: 60 }).toBuffer();
          return `data:image/webp;base64,${bild.toString("base64")}`;
        });
        return { schluessel: t.schluessel, titel: t.titel, urheber: t.lizenz.urheber, lizenz: t.lizenz.kurz, lizenzUrl: t.lizenz.url, quelle: t.quelleName, dateiSeite: t.dateiSeite, vorschau };
      } catch {
        return null;
      }
    }),
  );
  return aus.filter((x): x is TrefferAnzeige => x !== null);
}

/* ------------------------------ Holen und prüfen ------------------------------ */

const FORMATE = { jpeg: { typ: "image/jpeg", ext: "jpg" }, png: { typ: "image/png", ext: "png" }, webp: { typ: "image/webp", ext: "webp" } } as const;

/** Datei holen, Format prüfen (nur JPEG/PNG/WebP – nie SVG), auf höchstens 1280 px verkleinern (nur skalieren) */
async function bildHolen(t: Treffer) {
  const url = t.quelle === "nasa" && t.nasaId ? await nasaBildUrl(t.nasaId) : t.bildUrl;
  if (!url) throw new NetzFehler("keine Bilddatei");
  const { daten } = await holen(url, 25 * 1024 * 1024);
  const sha256 = createHash("sha256").update(daten).digest("hex");
  const sharp = (await import("sharp")).default;
  const roh = sharp(daten, { failOn: "error", limitInputPixels: 100_000_000 });
  const meta = await roh.metadata();
  const f = meta.format === "jpeg" || meta.format === "png" || meta.format === "webp" ? FORMATE[meta.format] : null;
  if (!f) throw new NetzFehler(`Format nicht erlaubt (${meta.format ?? "?"})`);
  let b = roh.rotate().resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true });
  b = f.ext === "jpg" ? b.jpeg({ quality: 85, mozjpeg: true }) : f.ext === "png" ? b.png({ compressionLevel: 9 }) : b.webp({ quality: 85 });
  const fertig = await b.toBuffer();
  return { daten: fertig, typ: f.typ, ext: f.ext, url, sha256 };
}

/** Das günstige Modell für die Bild-Prüfung */
const PRUEF_MODELL: string = KI_MODELLE.find((m) => m.id.includes("haiku"))?.id ?? "claude-haiku-5-5";

const pruefSchema = z.object({
  /** true nur, wenn nichts davon zutrifft */
  ok: z.boolean(),
  /** was zutrifft (leer, wenn ok) */
  probleme: z.array(z.enum(["nacktheit", "gewalt_blut", "leiche", "hasssymbol", "kind_erkennbar", "privatperson", "logo", "unpassend", "passt_nicht"])),
  grund: z.string(),
});

const PRUEF_SYSTEM = `Du prüfst ein Bild aus einer freien Bildquelle (z. B. Wikimedia Commons), bevor es auf einer Lernseite für Schülerinnen und Schüler ab 10 Jahren erscheint.
Sei STRENG. Antworte mit ok = false, wenn auch nur eines davon zutrifft:
- Nacktheit oder sexuelle Darstellung (auch künstlerisch, auch teilweise; anatomische Schemazeichnungen ohne Fotos sind ok)
- Gewalt, Blut, Verletzungen, Waffen gegen Menschen
- Leichen oder tote Menschen
- Hasssymbole (z. B. Hakenkreuz, auch in historischen Fotos), extremistische Propaganda
- erkennbare Kinder oder erkennbare Privatpersonen als Motiv (Gesichter von Menschen, die keine bekannten historischen Personen sind)
- ein Logo oder eine Marke als Hauptmotiv
- sonst unpassend für Kinder und Jugendliche (Drogen, Ekelbilder, Schockbilder)
- „passt_nicht“: das Bild hat offensichtlich nichts mit dem Suchbegriff zu tun
Sonst ok = true und probleme leer. „grund“: ein kurzer Satz auf Deutsch.

${DATEN_REGEL}`;

export type PruefErgebnis = { ok: boolean; grund: string; modell: string; probleme?: string[] };

/** KI-Prüfung des Bildes (Haiku). Kosten → ki_nutzung (zweck „bild_pruefung“). Ohne KI-Key/Budget: nicht ok. */
async function bildPruefen(ich: AktuellerNutzer, daten: Buffer, t: Treffer, suche: string): Promise<PruefErgebnis> {
  const key = await kiApiKey();
  if (!key) return { ok: false, grund: "Die KI ist nicht eingerichtet – ohne Prüfung kein Bild.", modell: "" };
  // dynamisch: lib/ki-bau.ts lädt diese Datei selbst dynamisch (kein Kreis-Import)
  const { budgetStand, kostenMikro } = await import("@/lib/ki-bau");
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, grund: budget.grund || "KI-Budget aufgebraucht.", modell: "" };
  const sharp = (await import("sharp")).default;
  const klein = await sharp(daten).resize({ width: 800, height: 800, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
  const client = new Anthropic({ apiKey: key, maxRetries: 2, timeout: 60_000 });
  const antwort = await client.beta.messages.create({
    model: PRUEF_MODELL,
    max_tokens: 600,
    system: PRUEF_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: `Suchbegriff: ${datenAttribut(suche)}\nTitel bei der Quelle: ${datenAttribut(t.titel)}\nQuelle: ${t.quelleName}` },
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: klein.toString("base64") } },
          { type: "text", text: "Prüfe das Bild streng nach den Regeln. Antworte im vorgegebenen Format." },
        ],
      },
    ],
    output_config: { effort: "low", format: zodOutputFormat(pruefSchema) },
  });
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: "bild_pruefung",
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  if (antwort.stop_reason === "refusal") return { ok: false, grund: "Die KI hat die Prüfung verweigert.", modell: antwort.model };
  try {
    const roh = pruefSchema.safeParse(JSON.parse(antwort.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!roh.success) return { ok: false, grund: "Antwort der Prüfung unklar.", modell: antwort.model };
    const ok = roh.data.ok && roh.data.probleme.length === 0;
    return { ok, grund: roh.data.grund.slice(0, 300), modell: antwort.model, probleme: roh.data.probleme };
  } catch {
    return { ok: false, grund: "Antwort der Prüfung unklar.", modell: antwort.model };
  }
}

/* ------------------------------ Übernehmen ------------------------------ */

export type UebernahmeErgebnis = { ok: true; materialId: number } | { ok: false; grund: string; geprueft: boolean };

const dateiName = (titel: string, ext: string) =>
  `${
    titel
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "bild"
  }.${ext}`;

/** Holen + prüfen; liefert die fertige Datei oder den Grund */
async function holenUndPruefen(ich: AktuellerNutzer, t: Treffer, suche: string) {
  let bild: Awaited<ReturnType<typeof bildHolen>>;
  try {
    bild = await bildHolen(t);
  } catch (e) {
    return { ok: false as const, grund: `Bild ließ sich nicht holen (${e instanceof Error ? e.message : "Fehler"}).`, geprueft: false };
  }
  const pruefung = await bildPruefen(ich, bild.daten, t, suche).catch((e) => ({ ok: false, grund: `Prüfung fehlgeschlagen (${e instanceof Error ? e.message.slice(0, 80) : "Fehler"}).`, modell: "" }) as PruefErgebnis);
  if (!pruefung.ok) return { ok: false as const, grund: pruefung.grund || "Das Bild passt nicht.", geprueft: true, pruefung };
  return { ok: true as const, bild, pruefung };
}

function schnappschuss(t: Treffer, bild: { url: string; sha256: string }, suche: string, pruefung: PruefErgebnis) {
  return {
    quelle: t.quelle,
    quelleName: t.quelleName,
    schluessel: t.schluessel,
    dateiSeite: t.dateiSeite,
    titel: t.titel,
    urheber: t.lizenz.urheber.slice(0, 300),
    lizenz: t.lizenz.kurz,
    lizenzUrl: t.lizenz.url,
    lizenzArt: t.lizenz.art,
    originalUrl: bild.url.slice(0, 1000),
    sha256: bild.sha256,
    suche: suche.slice(0, 200),
    pruefung,
    abgerufenAm: new Date(),
  };
}

async function dateiSchreiben(daten: Buffer, ext: string) {
  await fs.mkdir(MATERIAL_ORDNER, { recursive: true });
  const intern = `${randomUUID()}.${ext}`;
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern), daten, { mode: 0o600 });
  return intern;
}

/** Ein Bild übernehmen: frisch nachsehen, holen, prüfen, als Material speichern (mit Lizenz-Schnappschuss) */
export async function bildUebernehmen(ich: AktuellerNutzer, schluessel: string, d: { themaId: string | null; suche: string }): Promise<UebernahmeErgebnis> {
  const t = await trefferLesen(schluessel);
  if (!t) return { ok: false, grund: "Dieses Bild ist nicht (mehr) verfügbar oder seine Lizenz passt nicht.", geprueft: false };
  return trefferUebernehmen(ich, t, d);
}

async function trefferUebernehmen(ich: AktuellerNutzer, t: Treffer, d: { themaId: string | null; suche: string }): Promise<UebernahmeErgebnis> {
  const r = await holenUndPruefen(ich, t, d.suche);
  if (!r.ok) {
    await protokollieren("info", "stoff", `Freies Bild abgelehnt (${t.schluessel.slice(0, 120)}): ${r.grund}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
    return { ok: false, grund: r.grund, geprueft: r.geprueft };
  }
  const intern = await dateiSchreiben(r.bild.daten, r.bild.ext);
  try {
    const id = await db.transaction(async (tx) => {
      const [m] = await tx
        .insert(material)
        .values({
          besitzerId: ich.id,
          themaId: d.themaId,
          art: "datei",
          titel: t.titel.slice(0, 200),
          dateiname: dateiName(t.titel, r.bild.ext),
          datei: intern,
          typ: r.bild.typ,
          groesse: r.bild.daten.length,
          urheberrechtBestaetigt: true,
          // schon verkleinert – der Hintergrund-Job muss nichts tun
          verkleinernStatus: "unnoetig",
        })
        .returning({ id: material.id });
      await tx.insert(webbild).values({ materialId: m.id, ...schnappschuss(t, r.bild, d.suche, r.pruefung) });
      return m.id;
    });
    await protokollieren("info", "stoff", `Freies Bild übernommen: Material #${id} „${t.titel.slice(0, 80)}“ (${t.lizenz.kurz}, ${t.quelleName})`, { id: ich.id, name: ich.benutzername });
    return { ok: true, materialId: id };
  } catch (e) {
    await fs.rm(path.join(/*turbopackIgnore: true*/ MATERIAL_ORDNER, intern), { force: true });
    throw e;
  }
}

/**
 * KI-Seitenbau: einen Bild-Wunsch auflösen (suchen → holen → KI-Prüfung → kopieren). Höchstens 3 Prüfungen pro Wunsch;
 * nichts Passendes → null (der Baustein fällt still weg).
 */
export async function bildWunschAufloesen(ich: AktuellerNutzer, suche: string, themaId: string, schonDa: Set<string> = new Set()): Promise<number | null> {
  const { treffer, fehler } = await bilderSuchen(suche).catch(() => ({ treffer: [] as Treffer[], fehler: "Suche fehlgeschlagen" }));
  if (fehler) return null;
  let pruefungen = 0;
  for (const t of treffer.slice(0, 8)) {
    if (schonDa.has(t.schluessel)) continue;
    if (pruefungen >= 3) break;
    const r = await trefferUebernehmen(ich, t, { themaId, suche }).catch(() => ({ ok: false, grund: "", geprueft: true }) as UebernahmeErgebnis);
    if (!r.ok && r.geprueft) pruefungen++;
    if (r.ok) {
      schonDa.add(t.schluessel);
      return r.materialId;
    }
  }
  return null;
}

/* ------------------------------ Anzeige und Admin ------------------------------ */

export type WebbildInfo = { titel: string; urheber: string; quelle: string; dateiSeite: string; lizenz: string; lizenzUrl: string; art: string };

/** Lizenz-Schnappschüsse zu Materialien (für die Bildzeile); gesperrte stehen in `gesperrt` */
export async function webbildInfos(ids: number[]): Promise<{ infos: Record<number, WebbildInfo>; gesperrt: Set<number> }> {
  const infos: Record<number, WebbildInfo> = {};
  const gesperrt = new Set<number>();
  if (!ids.length) return { infos, gesperrt };
  const z = await db.select().from(webbild).where(inArray(webbild.materialId, ids));
  for (const w of z) {
    if (w.gesperrt) gesperrt.add(w.materialId);
    else infos[w.materialId] = { titel: w.titel, urheber: w.urheber, quelle: w.quelleName, dateiSeite: w.dateiSeite, lizenz: w.lizenz, lizenzUrl: w.lizenzUrl, art: w.lizenzArt };
  }
  return { infos, gesperrt };
}

export async function webbildZuMaterial(materialId: number) {
  const [w] = await db.select().from(webbild).where(eq(webbild.materialId, materialId));
  return w ?? null;
}

/** Admin: Webbild entfernen – wird nirgends mehr gezeigt, die Datei wird gelöscht */
export async function webbildSperren(materialId: number, grund: string) {
  const w = await webbildZuMaterial(materialId);
  if (!w) return false;
  await db.update(webbild).set({ gesperrt: true, gesperrtGrund: grund.slice(0, 300) }).where(eq(webbild.id, w.id));
  const [m] = await db.select().from(material).where(eq(material.id, materialId));
  if (m?.datei) {
    await db.update(material).set({ datei: "", groesse: 0 }).where(eq(material.id, materialId));
    await dateiLoeschenWennFrei(m.datei);
  }
  return true;
}

/**
 * Admin: anderes Bild zum selben Suchbegriff (bzw. Titel) suchen und an Ort und Stelle tauschen – das Material behält
 * seine Nummer, die Seiten zeigen gleich das neue Bild. Gibt den neuen Titel zurück oder den Grund.
 */
export async function webbildErsetzen(ich: AktuellerNutzer, materialId: number): Promise<{ ok: boolean; text: string }> {
  const w = await webbildZuMaterial(materialId);
  if (!w) return { ok: false, text: "Das ist kein Bild aus dem Internet." };
  const suche = w.suche || w.titel;
  const { treffer, fehler } = await bilderSuchen(suche);
  if (fehler) return { ok: false, text: fehler };
  let pruefungen = 0;
  for (const t of treffer.slice(0, 10)) {
    if (t.schluessel === w.schluessel || pruefungen >= 3) continue;
    const r = await holenUndPruefen(ich, t, suche);
    if (!r.ok) {
      if (r.geprueft) pruefungen++;
      continue;
    }
    const intern = await dateiSchreiben(r.bild.daten, r.bild.ext);
    const [alt] = await db.select().from(material).where(eq(material.id, materialId));
    await db
      .update(material)
      .set({ datei: intern, typ: r.bild.typ, groesse: r.bild.daten.length, titel: t.titel.slice(0, 200), dateiname: dateiName(t.titel, r.bild.ext) })
      .where(eq(material.id, materialId));
    await db
      .update(webbild)
      .set({ ...schnappschuss(t, r.bild, suche, r.pruefung), gesperrt: false, gesperrtGrund: "" })
      .where(eq(webbild.id, w.id));
    if (alt?.datei && alt.datei !== intern) await dateiLoeschenWennFrei(alt.datei);
    return { ok: true, text: `Ersetzt durch „${t.titel}“ (${t.lizenz.kurz}).` };
  }
  return { ok: false, text: "Kein passendes anderes Bild gefunden." };
}

/** für die Material-Auslieferung: ist das Material ein gesperrtes Webbild? */
export async function webbildGesperrt(materialId: number) {
  const [w] = await db.select({ gesperrt: webbild.gesperrt }).from(webbild).where(eq(webbild.materialId, materialId));
  return Boolean(w?.gesperrt);
}
